namespace NoteeBox.Desktop.Data;

internal sealed record BoardKanban(KanbanColumn[] Columns, KanbanCard[] Cards);
internal sealed record KanbanColumn(string Id, string Name, string Color, int Wip, bool Done);
internal sealed record KanbanItem(string Id, string Text, bool Checked);
internal sealed record KanbanCard(string Id, string ColumnId, string Title, string Description, string Priority,
    string Assignee, string Author, string CreatedAt, string? Start, string? Due, string[] Tags, int? Points,
    bool Archived, KanbanItem[] Checklist, string[] Dependencies, string Lane = "");

internal sealed record BoardDiagrams(string Kind, string Direction, DiagramNode[] Nodes, DiagramEdge[] Edges);
internal sealed record DiagramNode(string Id, string Title, string Body, string Kind, double X, double Y);
internal sealed record DiagramEdge(string Id, string From, string To, string Label, string Kind);

internal sealed record BoardLayers(BoardLayer[] Items, string? ActiveId, LayerAssignment[] Assignments);
internal sealed record BoardLayer(string Id, string Name, bool Visible, bool Locked);
internal sealed record LayerAssignment(string ObjectId, string LayerId);

internal sealed record BoardCode(BoardCodeItem[] Items);
internal sealed record BoardCodeItem(string Id, string Title, string Language, string Code);
internal sealed record BoardImages(BoardImage[] Items);
internal sealed record BoardImage(string Id, string Name, string Alt, string Mime, string Data, int Width, int Height);

internal sealed record BoardDocuments(BoardDocument[] Items);
internal sealed record BoardDocument(string Id,string Title,BoardDocumentBlock[] Blocks,string? Notes=null);
internal sealed record BoardDocumentBlock(string Id,string Kind,string Text,bool Checked);
internal sealed record BoardTables(BoardTable[] Items);
internal sealed record BoardTable(string Id,string Name,BoardTableColumn[] Columns,BoardTableRow[] Rows,BoardTableMerge[]? Merges);
internal sealed record BoardTableColumn(string Id,string Name,string Type,int Width,bool Hidden,bool Pinned,string[] Options);
internal sealed record BoardTableRow(string Id,int Height,BoardTableCell[] Cells);
internal sealed record BoardTableCell(string Value,string? Color,string Align,bool Border,bool Bold);
internal sealed record BoardTableMerge(int Row,int Col,int Rows,int Cols);
internal sealed record BoardChart(string Id,string Title,string Type,string Csv,string? SourceId,string Units,string Palette,bool Labels,bool Legend,bool Axes,bool Grid,string Scale,int[] Hidden);

internal sealed record BoardShapeStyle(string Fill,string Fill2,string FillMode,int FillOpacity,string Stroke,int StrokeWidth,int StrokeOpacity,string StrokeStyle,int Corner,bool Shadow,bool FlipX,bool FlipY);
internal sealed record BoardCardFormat(string Font, int? Size, string? TextColor, string? Background, bool Bold, bool Italic, bool Underline, bool Strike, string Align, double? LineHeight, double? LetterSpacing);
internal sealed record BoardConnectorStyle(string Kind,string Color,double Width,double Opacity,string Dash,string Start,string End,double Bend,double LabelPosition,BoardCoordinate[] Points);
internal sealed record BoardCoordinate(double X,double Y);
internal sealed record BoardWidgets(BoardWidget[] Items);
internal sealed record BoardWidget(string Id,string Kind,string Title,double Value,string Text,double? Stamp);
internal sealed record BoardComments(BoardComment[] Items);
internal sealed record BoardComment(string Id,string Text,string Color,bool Resolved,string? ObjectId,double? X,double? Y,BoardCommentFile? Attachment);
internal sealed record BoardCommentFile(string Name,string Data);

internal sealed record BoardSavedTemplate(string Id,string Name,BoardTemplatePayload Payload);
internal sealed record BoardTemplatePayload(BoardCard[] Cards,BoardFrame[]? Frames,BoardConnection[]? Connections,BoardGroup[]? Groups);

internal sealed partial class BoardStore
{
    private static void ValidateMedia(BoardCode? shelf, BoardImages? images, BoardCard[] cards)
    {
        if (shelf is not null)
        {
            if (shelf.Items is not { Length: <= 30 }) throw new ArgumentException("Too many code blocks.");
            var ids = new HashSet<string>(StringComparer.Ordinal);
            var budget = 0;
            foreach (var item in shelf.Items)
            {
                if (item is null || !ValidId(item.Id) || !ids.Add(item.Id) || !ValidTitle(item.Title,80)
                    || item.Language is not { Length: >0 and <=20 }
                    || item.Language.Any(c => c is not (>= 'a' and <= 'z') && !char.IsAsciiDigit(c) && c != '-')
                    || !ValidText(item.Code,10000))
                    throw new ArgumentException("Invalid code block.");
                budget += item.Code.Length;
            }
            if (budget > 150000) throw new ArgumentException("Too much code.");
        }
        var imageIds = new HashSet<string>(StringComparer.Ordinal);
        int total = 0;
        if (images is not null)
        {
            if (images.Items is not { Length: <=10 }) throw new ArgumentException("Too many images.");
            byte[] buffer = new byte[300000];
            foreach (var item in images.Items)
            {
                if (item is null || !ValidId(item.Id) || !imageIds.Add(item.Id) || !ValidTitle(item.Name,120)
                    || !ValidText(item.Alt,400) || item.Data is not { Length: >0 and <=400000 }
                    || item.Data.Any(char.IsWhiteSpace)
                    || !Convert.TryFromBase64String(item.Data,buffer,out int bytes) || bytes == 0
                    || !ImageDimensions(buffer.AsSpan(0,bytes),item.Mime,out int width,out int height)
                    || width != item.Width || height != item.Height || width is <1 or >1600 || height is <1 or >1600)
                    throw new ArgumentException("Invalid local image.");
                total += bytes;
                if (total > 1500000) throw new ArgumentException("Local image storage limit exceeded.");
            }
        }
        foreach (var card in cards)
            if (card.Shape == "image" ? card.ImageId is null || !imageIds.Contains(card.ImageId) : card.ImageId is not null)
                throw new ArgumentException("Image cards must link to an image saved on the same board.");
    }

    private static bool ImageDimensions(ReadOnlySpan<byte> b, string mime, out int w, out int h)
    {
        w = h = 0;
        if (mime == "image/png" && b.Length >= 33 && b[..8].SequenceEqual(new byte[] {137,80,78,71,13,10,26,10}) && b.Slice(12,4).SequenceEqual("IHDR"u8))
        {
            w = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(b.Slice(16,4));
            h = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(b.Slice(20,4));
            for (int i=8; i+12<=b.Length;)
            {
                var chunk = b.Slice(i+4,4);
                if (chunk.SequenceEqual("acTL"u8)) return false;
                int count = System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(b.Slice(i,4));
                if (count < 0 || count > b.Length-i-12) return false;
                if (chunk.SequenceEqual("IEND"u8)) return count==0 && i+12==b.Length;
                i += count+12;
            }
            return false;
        }
        if (mime == "image/webp" && b.Length >= 30 && b[..4].SequenceEqual("RIFF"u8) && b.Slice(8,4).SequenceEqual("WEBP"u8))
        {
            var tag = b.Slice(12,4);
            if (tag.SequenceEqual("VP8X"u8))
            {
                if ((b[20]&2)!=0) return false;
                w = 1+b[24]+(b[25]<<8)+(b[26]<<16); h=1+b[27]+(b[28]<<8)+(b[29]<<16);
            }
            else if (tag.SequenceEqual("VP8 "u8) && b[23]==157 && b[24]==1 && b[25]==42)
            {
                w=(b[26]+(b[27]<<8))&16383; h=(b[28]+(b[29]<<8))&16383;
            }
            else if (tag.SequenceEqual("VP8L"u8) && b[20]==47)
            {
                w=1+b[21]+((b[22]&63)<<8); h=1+(b[22]>>6)+(b[23]<<2)+((b[24]&15)<<10);
            }
            return w>0 && h>0;
        }
        if (mime == "image/jpeg" && b.Length >= 12 && b[0]==255 && b[1]==216 && b[^2]==255 && b[^1]==217)
        {
            for (int i=2;i+7<b.Length;)
            {
                if (b[i++]!=255) return false;
                while(i<b.Length && b[i]==255) i++;
                if(i+6>=b.Length) return false;
                int marker=b[i++], len=(b[i]<<8)+b[i+1];
                if(len<2 || len>b.Length-i) return false;
                if(marker is 0xc0 or 0xc1 or 0xc2)
                {
                    if(len<8) return false;
                    h=(b[i+3]<<8)+b[i+4]; w=(b[i+5]<<8)+b[i+6]; return w>0 && h>0;
                }
                if(marker is 0xd9 or 0xda) return false;
                i+=len;
            }
        }
        return false;
    }

    private static bool CssHex(string? value)=>value is {Length:7} && value[0]=='#' && value.Skip(1).All(char.IsAsciiHexDigit);
    private static bool ValidNumber(double value,double min,double max)=>double.IsFinite(value)&&value>=min&&value<=max;
    private static void ValidateShapeStyle(BoardShapeStyle s)
    {
        if(!CssHex(s.Fill) || !CssHex(s.Fill2) || !CssHex(s.Stroke) || s.FillMode is not ("solid" or "gradient" or "none")
            || s.StrokeStyle is not ("solid" or "dash" or "dot") || s.FillOpacity is <0 or >100 || s.StrokeOpacity is <0 or >100
            || s.StrokeWidth is <0 or >20 || s.Corner is <0 or >80) throw new ArgumentException("Invalid board shape style.");
    }
    private static void ValidateFormat(BoardCardFormat style)
    {
        if(style.Font is not ("system" or "sans" or "serif" or "mono") || style.Size is <8 or >96
            || style.Align is not ("auto" or "left" or "center" or "right" or "justify")
            || style.TextColor is not null && !CssHex(style.TextColor) || style.Background is not null && !CssHex(style.Background)
            || style.LineHeight is {} line && !ValidNumber(line,.8,3) || style.LetterSpacing is {} spacing && !ValidNumber(spacing,-2,12))
            throw new ArgumentException("Invalid board text style.");
    }
    private static void ValidateConnector(BoardConnectorStyle style)
    {
        static bool End(string s)=>s is "none" or "arrow" or "solidArrow" or "triangle" or "solidTriangle" or "circle" or "square" or "diamond" or "solidDiamond" or "bar" or "uml" or "crow";
        if(style.Kind is not ("line" or "elbow" or "curve" or "bezier" or "polyline") || !CssHex(style.Color)
            || !ValidNumber(style.Width,1,20) || !ValidNumber(style.Opacity,0,1) || style.Dash is not ("solid" or "dash" or "dot")
            || !End(style.Start) || !End(style.End) || !ValidNumber(style.Bend,0,40) || !ValidNumber(style.LabelPosition,0,1)
            || style.Points is not {Length: <=32} || style.Points.Any(p=>p is null || !ValidCoordinate(p.X) || !ValidCoordinate(p.Y)))
            throw new ArgumentException("Invalid connector style.");
    }
    private static void ValidateLocalTools(BoardWidgets? widgets, BoardComments? comments)
    {
        if(widgets is not null)
        {
            if(widgets.Items is not {Length: <=30}) throw new ArgumentException("Too many widgets.");
            var ids=new HashSet<string>(StringComparer.Ordinal);
            foreach(var w in widgets.Items)
                if(w is null || !ValidId(w.Id) || !ids.Add(w.Id) || !ValidTitle(w.Title,80) || !ValidText(w.Text,1500)
                    || !ValidNumber(w.Value,-1e12,1e12) || w.Stamp is {} time && !ValidNumber(time,0,8.64e15)
                    || w.Kind is not ("timer" or "stopwatch" or "counter" or "checklist" or "calendar" or "bar" or "circle" or "wheel" or "dice" or "flip" or "stack" or "dots" or "poll" or "scale" or "slider" or "rating" or "tshirt" or "points" or "calculator" or "clock" or "countdown" or "palette" or "matrix"))
                    throw new ArgumentException("Invalid local widget.");
        }
        if(comments is not null)
        {
            if(comments.Items is not {Length: <=40}) throw new ArgumentException("Too many local comments.");
            var ids=new HashSet<string>(StringComparer.Ordinal);
            byte[] buffer=new byte[33000];int files=0;
            foreach(var c in comments.Items)
            {
                if(c is null || !ValidId(c.Id) || !ids.Add(c.Id) || !ValidText(c.Text,1000)
                    || !CssHex(c.Color) || c.ObjectId is not null && !ValidId(c.ObjectId)
                    || (c.X is null)!=(c.Y is null) || c.X is {} x && !ValidCoordinate(x) || c.Y is {} y && !ValidCoordinate(y))
                    throw new ArgumentException("Invalid local comment.");
                if(c.Attachment is {} a)
                {
                    if(!ValidTitle(a.Name,100) || a.Data is not {Length: <=44000} || a.Data.Any(char.IsWhiteSpace)
                        || !Convert.TryFromBase64String(a.Data,buffer,out int bytes)) throw new ArgumentException("Invalid attached file.");
                    files+=bytes;
                }
            }
            if(files>1_320_000) throw new ArgumentException("Too much attachment data.");
        }
    }

    private static void ValidateSavedTemplates(BoardSavedTemplate[]? templates)
    {
        if(templates is null) return;
        if(templates.Length>24) throw new ArgumentException("Too many saved templates.");
        var ids=new HashSet<string>(StringComparer.Ordinal);int total=0;
        foreach(var item in templates)
        {
            if(item is null || !ValidId(item.Id) || !ids.Add(item.Id) || !ValidTitle(item.Name,80) || item.Payload is not {} p
                || p.Cards is not {Length:>0 and <=64} || p.Frames?.Length>8 || p.Connections?.Length>160 || p.Groups?.Length>32)
                throw new ArgumentException("Invalid saved template.");
            ValidateItems(p.Cards,p.Connections??[],null,p.Frames,p.Groups,null);
            if(p.Cards.Any(c=>c.ImageId is not null || c.Shape=="image")) throw new ArgumentException("Image files are not included in templates.");
            total+=p.Cards.Sum(c=>c.Text.Length);
            if(total>500000) throw new ArgumentException("Template text limit exceeded.");
        }
    }

    private static void ValidateExtra(BoardDocuments? docs, BoardDocuments? slides, BoardTables? tables, BoardChart[]? charts)
    {
        foreach(var shelf in new[]{docs,slides})
        {
            if(shelf is null) continue;
            if(shelf.Items is not {Length: <=32}) throw new ArgumentException("Too many documents or slides.");
            var ids=new HashSet<string>(StringComparer.Ordinal);
            var total=0;
            foreach(var item in shelf.Items)
            {
                if(item is null || !ValidId(item.Id) || !ids.Add(item.Id) || !ValidTitle(item.Title,100) || item.Notes is not null && !ValidText(item.Notes,1000) || item.Blocks is not {Length: <=60})
                    throw new ArgumentException("Invalid document or slide.");
                var blocks = new HashSet<string>(StringComparer.Ordinal);
                foreach(var block in item.Blocks)
                {
                    if(block is null || !ValidId(block.Id) || !blocks.Add(block.Id) || !ValidText(block.Text,1000)
                        || block.Kind is not ("text" or "heading" or "bullet" or "check" or "number" or "quote" or "divider" or "code" or "toc") || block.Kind!="check" && block.Checked)
                        throw new ArgumentException("Invalid content block.");
                    total+=block.Text.Length;
                }
            }
            if(total>200000) throw new ArgumentException("Document text limit exceeded.");
        }
        var tableIds = new HashSet<string>(StringComparer.Ordinal);
        if(tables is not null)
        {
            if(tables.Items is not {Length: <=12}) throw new ArgumentException("Too many tables.");
            int cells=0, chars=0;
            foreach(var table in tables.Items)
            {
                if(table is null || !ValidId(table.Id) || !tableIds.Add(table.Id) || !ValidTitle(table.Name,80)
                    || table.Columns is not {Length: >0 and <=16} || table.Rows is not {Length: <=200})
                    throw new ArgumentException("Invalid table.");
                var ids = new HashSet<string>(StringComparer.Ordinal);
                foreach(var column in table.Columns)
                {
                    if(column is null || !ValidId(column.Id) || !ids.Add(column.Id) || !ValidTitle(column.Name,80)
                        || column.Type is not ("text" or "number" or "date" or "time" or "percent" or "currency" or "checkbox" or "select" or "multi" or "status" or "priority" or "link" or "attachment" or "progress" or "tags" or "formula")
                        || column.Width is <80 or >480 || column.Options is not {Length: <=24} || column.Options.Any(o=>!ValidTitle(o,64)))
                        throw new ArgumentException("Invalid table column.");
                    chars+=column.Name.Length+column.Options.Sum(o=>o.Length);
                }
                ids.Clear();
                foreach(var row in table.Rows)
                {
                    if(row is null || !ValidId(row.Id) || !ids.Add(row.Id) || row.Height is <32 or >240
                        || row.Cells is null || row.Cells.Length!=table.Columns.Length) throw new ArgumentException("Invalid table row.");
                    cells+=row.Cells.Length;
                    foreach(var cell in row.Cells)
                    {
                        if(cell is null || !ValidText(cell.Value,1000)
                            || cell.Align is not ("start" or "center" or "end")
                            || (cell.Color is not null && (cell.Color.Length!=7 || cell.Color[0]!='#' || !cell.Color.Skip(1).All(char.IsAsciiHexDigit))))
                            throw new ArgumentException("Invalid table cell.");
                        chars+=cell.Value.Length;
                    }
                }
                var merged=new HashSet<(int,int)>();
                if(table.Merges is {Length:>1000}) throw new ArgumentException("Too many merged ranges.");
                foreach(var m in table.Merges ?? [])
                {
                    if(m is null || m.Row<0 || m.Col<0 || m.Rows<=0 || m.Cols<=0 || m.Row>=table.Rows.Length
                        || m.Col>=table.Columns.Length || m.Rows>table.Rows.Length-m.Row || m.Cols>table.Columns.Length-m.Col)
                        throw new ArgumentException("Invalid merged table range.");
                    for(int row=m.Row;row<m.Row+m.Rows;row++)
                        for(int col=m.Col;col<m.Col+m.Cols;col++)
                            if(!merged.Add((row,col))) throw new ArgumentException("Overlapping merged table ranges.");
                }
            }
            if(cells>6000 || chars>400000) throw new ArgumentException("Table cell or text limit exceeded.");
        }
        if(charts is null) return;
        if(charts.Length>24) throw new ArgumentException("Too many charts.");
        {
            var ids=new HashSet<string>(StringComparer.Ordinal);
            var total=0;
            foreach(var chart in charts)
            {
                if(chart is null || !ValidId(chart.Id) || !ids.Add(chart.Id) || !ValidTitle(chart.Title,120)
                    || chart.Type is not ("line" or "bar" or "horizontal" or "stacked" or "pie" or "donut" or "area" or "scatter" or "histogram" or "radar" or "funnel" or "bubble" or "progress" or "combo" or "heatmap")
                    || !ValidText(chart.Csv,45000) || !ValidText(chart.Units,24)
                    || chart.SourceId is not null && !ValidId(chart.SourceId)
                    || chart.Palette is not ("blue" or "warm" or "green" or "mono")
                    || chart.Scale is not ("linear" or "log" or "percent")
                    || chart.Hidden is not {Length: <=12} || chart.Hidden.Any(i=>i<0||i>11))
                    throw new ArgumentException("Invalid chart.");
                total+=chart.Csv.Length;
            }
            if(total>400000) throw new ArgumentException("Chart text limit exceeded.");
        }
    }

    private static void ValidateWorkspace(BoardKanban? kanban, BoardDiagrams? diagrams, BoardLayers? layers, BoardCard[] cards)
    {
        if (kanban is not null) ValidateKanban(kanban);
        if (diagrams is not null) ValidateDiagrams(diagrams);
        if (layers is not null) ValidateLayers(layers, cards);
    }

    private static bool ValidText(string? value, int max) => value is not null && value.Length <= max;
    private static bool ValidTitle(string? value, int max) => ValidText(value,max) && !string.IsNullOrWhiteSpace(value)
        && value!.IndexOfAny(['\n','\r']) < 0;

    private static void ValidateKanban(BoardKanban model)
    {
        if (model.Columns is not { Length: <= 24 } || model.Cards is not { Length: <= 400 })
            throw new ArgumentException("Task board limits exceeded.");
        var columns = new HashSet<string>(StringComparer.Ordinal);
        foreach (var column in model.Columns)
            if (column is null || !ValidId(column.Id) || !columns.Add(column.Id) || !ValidTitle(column.Name,60)
                || column.Color is not ("slate" or "blue" or "teal" or "green" or "amber" or "rose" or "lavender")
                || column.Wip is < 0 or > 400)
                throw new ArgumentException("A task column has an invalid ID, name, color or WIP limit.");

        var ids = new HashSet<string>(StringComparer.Ordinal);
        var textBudget = 0;
        foreach (var task in model.Cards)
        {
            if (task is null || !ValidId(task.Id) || !ids.Add(task.Id) || !columns.Contains(task.ColumnId)
                || !ValidTitle(task.Title,120) || !ValidText(task.Description,4000) || !ValidText(task.Assignee,80)
                || !ValidText(task.Author,80) || !ValidText(task.Lane,80)
                || task.Priority is not ("none" or "low" or "medium" or "high" or "urgent")
                || task.CreatedAt is null || !ValidDay(task.CreatedAt)
                || task.Start is not null && !ValidDay(task.Start) || task.Due is not null && !ValidDay(task.Due)
                || (task.Start is not null && task.Due is not null && string.CompareOrdinal(task.Start,task.Due)>0)
                || task.Points is < 0 or > 999 || task.Tags is not { Length: <= 20 } || task.Tags.Any(tag => !ValidTitle(tag,40))
                || task.Checklist is not { Length: <= 30 } || task.Dependencies is not { Length: <= 30 })
                throw new ArgumentException("A task has invalid details, dates, status or limits.");
            var checklist = new HashSet<string>(StringComparer.Ordinal);
            foreach (var item in task.Checklist)
                if (item is null || !ValidId(item.Id) || !checklist.Add(item.Id) || !ValidTitle(item.Text,160))
                    throw new ArgumentException("A checklist item is invalid.");
            textBudget += task.Title.Length + task.Description.Length + task.Assignee.Length + task.Author.Length + task.Lane.Length
                + task.Tags.Sum(tag=>tag.Length) + task.Checklist.Sum(item=>item.Text.Length);
            if (textBudget > 520_000) throw new ArgumentException("The board contains too much task text.");
        }
        var byId = model.Cards.ToDictionary(task=>task.Id, task=>task.Dependencies, StringComparer.Ordinal);
        foreach (var task in model.Cards)
        {
            var dependencies = new HashSet<string>(StringComparer.Ordinal);
            if (task.Dependencies.Any(id=>id==task.Id || !ids.Contains(id) || !dependencies.Add(id)))
                throw new ArgumentException("Task dependencies must refer to other unique tasks on the board.");
        }
        var visiting = new HashSet<string>(StringComparer.Ordinal);
        var visited = new HashSet<string>(StringComparer.Ordinal);
        void Visit(string id)
        {
            if (visited.Contains(id)) return;
            if (!visiting.Add(id)) throw new ArgumentException("Task dependencies cannot contain cycles.");
            foreach (var next in byId[id]) Visit(next);
            visiting.Remove(id);
            visited.Add(id);
        }
        foreach (var id in ids) Visit(id);
    }

    private static void ValidateDiagrams(BoardDiagrams model)
    {
        if (model.Kind is not ("flowchart" or "activity" or "uml" or "erd" or "mindmap" or "orgchart" or "bpmn" or "uml-sequence" or "uml-state" or "uml-usecase")
            || model.Direction is not ("TB" or "BT" or "LR" or "RL")
            || model.Nodes is not { Length: <= 100 } || model.Edges is not { Length: <= 200 })
            throw new ArgumentException("Diagram type, direction or size is invalid.");
        var nodes = new HashSet<string>(StringComparer.Ordinal);
        foreach (var node in model.Nodes)
            if (node is null || !ValidId(node.Id) || !nodes.Add(node.Id) || !ValidText(node.Title,120) || !ValidText(node.Body,1400)
                || node.Kind is not ("start" or "end" or "process" or "decision" or "class" or "entity" or "topic" or "person" or "bpmn-start" or "bpmn-end" or "bpmn-intermediate" or "bpmn-task" or "bpmn-subprocess" or "bpmn-exclusive" or "bpmn-parallel" or "bpmn-timer" or "bpmn-message-event" or "bpmn-error" or "bpmn-signal" or "bpmn-user" or "bpmn-service" or "bpmn-manual" or "bpmn-script" or "bpmn-send" or "bpmn-receive" or "bpmn-rule" or "bpmn-call" or "bpmn-inclusive" or "bpmn-complex" or "bpmn-event-gateway" or "bpmn-data" or "bpmn-store" or "bpmn-annotation" or "sequence-actor" or "sequence-participant" or "state" or "state-initial" or "state-final" or "state-choice" or "state-fork" or "state-join" or "usecase-actor" or "usecase" or "usecase-system")
                || !double.IsFinite(node.X) || Math.Abs(node.X)>20_000 || !double.IsFinite(node.Y) || Math.Abs(node.Y)>20_000)
                throw new ArgumentException("A diagram node is invalid.");
        var ids = new HashSet<string>(StringComparer.Ordinal);
        var parents = new Dictionary<string,string>(StringComparer.Ordinal);
        foreach (var edge in model.Edges)
        {
            if (edge is null || !ValidId(edge.Id) || !ids.Add(edge.Id) || !nodes.Contains(edge.From) || !nodes.Contains(edge.To)
                || edge.From==edge.To && model.Kind is not ("uml-sequence" or "uml-state") || !ValidText(edge.Label,80)
                || edge.Kind is not ("flow" or "association" or "inheritance" or "composition" or "dependency" or "one-many" or "many-many" or "one-one" or "parent" or "bpmn-sequence" or "bpmn-message" or "bpmn-association" or "sequence-sync" or "sequence-async" or "sequence-return" or "state-transition" or "usecase-association" or "usecase-include" or "usecase-extend" or "usecase-generalization" or "many-one" or "zero-one" or "zero-many"))
                throw new ArgumentException("A diagram connection is invalid.");
            if (edge.Kind=="parent" && !parents.TryAdd(edge.To,edge.From))
                throw new ArgumentException("A hierarchy node may have only one parent.");
        }
        foreach (var id in parents.Keys)
        {
            var cursor = id;
            for (int i=0; parents.TryGetValue(cursor,out var parent); i++)
            {
                if (i>=nodes.Count || id==parent) throw new ArgumentException("A diagram hierarchy contains a cycle.");
                cursor=parent;
            }
        }
    }

    private static void ValidateLayers(BoardLayers model, BoardCard[] cards)
    {
        if (model.Items is not { Length: <= 32 } || model.Assignments is not { Length: <= 200 })
            throw new ArgumentException("The board exceeds its layer limits.");
        var ids = new HashSet<string>(StringComparer.Ordinal);
        foreach (var layer in model.Items)
            if (layer is null || !ValidId(layer.Id) || !ids.Add(layer.Id) || !ValidTitle(layer.Name,80))
                throw new ArgumentException("A layer has an invalid ID or name.");
        if (model.ActiveId is not null && !ids.Contains(model.ActiveId))
            throw new ArgumentException("The active layer does not exist.");
        var objects = cards.Select(card=>card.Id).ToHashSet(StringComparer.Ordinal);
        foreach (var mapping in model.Assignments)
            if (mapping is null || !objects.Remove(mapping.ObjectId) || !ids.Contains(mapping.LayerId))
                throw new ArgumentException("Layer membership must reference a unique existing object and layer.");
    }
}
