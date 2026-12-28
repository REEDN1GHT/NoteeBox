using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Logging.Abstractions;
using NoteeBox.Desktop.Dashboard;
using NoteeBox.Desktop.Notes;
using NoteeBox.Desktop.Data;
using NoteeBox.Desktop.Updates;

// Production loopback routes and persistent store with an isolated profile.
var profile = Directory.CreateTempSubdirectory("NoteeBox-Dashboard-");
try
{
    var status = new UpdateStatus("1.0.2", "idle", null, false, false);
    await using var dashboard = new NotesDashboard(new NotesStore(profile.FullName), NullLogger<NotesDashboard>.Instance,
        new BoardStore(profile.FullName), () => status, () => Task.FromResult(status), () => { });
    var address = await dashboard.StartAsync();
    if (args.Contains("--serve"))
    {
        Console.WriteLine(address);
        await Task.Delay(TimeSpan.FromMinutes(20));
        return;
    }
    using var http = new HttpClient { BaseAddress = address };

    async Task<HttpResponseMessage> Write(HttpMethod method, string path, object payload, bool permitted = true, string? origin = null)
    {
        using var request = new HttpRequestMessage(method, path) { Content = JsonContent.Create(payload) };
        if (permitted) request.Headers.Add("X-Notes-Request", "1");
        if (origin != null) request.Headers.Add("Origin", origin);
        return await http.SendAsync(request);
    }
    static void Check(bool success, string scenario)
    {
        if (!success) throw new InvalidOperationException("Failed: " + scenario);
        Console.WriteLine("OK " + scenario);
    }

    var search = new NoteSearch("  МАЙ\tотче  ");
    Check(search.Matches("# ОТЧЁТ\n" + new string('x', 500) + " за май"), "Search the full note by unordered words");
    Check(!search.Matches("Планы на май") && new NoteSearch("отчёт").Matches("Отчет"), "Require every word and fold ё");
    Check(new NoteSearch("  \t").IsEmpty && new NoteSearch(null).Matches("One"), "Empty search keeps all notes");

    using var page = await http.GetAsync("");
    Check(page.IsSuccessStatusCode && page.Headers.Contains("Content-Security-Policy") &&
        (await page.Content.ReadAsStringAsync()).Contains("board.js"), "Production dashboard HTML and CSP");

    foreach (var asset in new[] { "notes.js", "notes.css", "graph.js" })
        Check((await http.GetAsync(asset)).IsSuccessStatusCode, "Embedded " + asset);
    var markdown = new { text = "# **Title**\n\n> *quote*\n\n- [x] task\n\n[ok](https://example.org) [bad](javascript:alert(1)) <script>\n\n~~~\ncode\n~~~" };
    using var preview = await Write(HttpMethod.Post, "api/markdown", markdown);
    preview.EnsureSuccessStatusCode();
    var lines = await preview.Content.ReadFromJsonAsync<List<NoteeBox.Desktop.Notes.NoteMarkdown.Line>>();
    Check(lines is {Count: >= 5} && lines[0].Heading == 1 && lines[0].Parts[0].Bold &&
        lines[1].Quote && lines[1].Parts[0].Italic && lines[2].Parts[0].Text == "☑" &&
        lines[^1].Parts[0].Code, "Markdown headings, quotes, tasks, emphasis and code");
    var runs = lines!.SelectMany(line => line.Parts).ToList();
    Check(runs.Single(part => part.Link != null).Link == "https://example.org/" &&
        string.Concat(runs.Select(part => part.Text)).Contains("<script>"), "Only web links, raw HTML stays text");
    Check((await Write(HttpMethod.Post, "api/markdown", new {text = new string('a', 20001)})).StatusCode ==
        HttpStatusCode.BadRequest, "Preview respects note length");
    Check((await Write(HttpMethod.Post, "api/markdown", markdown, false)).StatusCode == HttpStatusCode.Forbidden,
        "Markdown requires a local request");
    async Task<TextEdit> Format(FormatRequest selection)
    {
        using var response = await Write(HttpMethod.Post, "api/markdown/format", selection);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<TextEdit>())!;
    }

    var bold = await Format(new("Hi Note", 3, 7, "bold"));
    Check(bold == new TextEdit(3, 7, "**Note**", 5, 9), "Bold keeps selected text");
    var plain = await Format(new("Hi **Note**", bold.Anchor, bold.Caret, "bold"));
    Check(plain == new TextEdit(3, 11, "Note", 3, 7), "Second click removes markup");
    Check(await Format(new("", 0, 0, "italic")) == new TextEdit(0, 0, "**", 1, 1),
        "Empty selection inserts a typing position between marks");
    var tasks = await Format(new("А\r\nБ\r\nВ", 0, 6, "task"));
    Check(tasks.Value == "- [ ] А\r\n- [ ] Б" && tasks.End == 4, "Multiline CRLF selection excludes next line");
    Check((await Format(new(tasks.Value, tasks.Anchor, tasks.Caret, "numbered"))).Value == "1. А\r\n2. Б",
        "Replace list style without stacking prefixes");
    Check((await Format(new("a\nb", 2, 2, "heading"))) == new TextEdit(2, 3, "# b", 4, 4),
        "Heading at the start of the second line");
    Check((await Format(new("word", 0, 4, "link", "https://example.org/a(b)"))).Value ==
        "[word](https://example.org/a%28b%29)", "Link escapes closing parentheses");
    var fence = await Format(new("a\nb", 0, 3, "fence"));
    Check(fence.Value == "\x60\x60\x60\na\nb\n\x60\x60\x60" &&
        (await Format(new(fence.Value, fence.Anchor, fence.Caret, "fence"))).Value == "a\nb",
        "Code block preserves line breaks and toggles off");
    foreach (var request in new FormatRequest[]{
        new("a", 0, 1, "link", "javascript:alert(1)"), new("a", -1, 1, "bold"),
        new("a", 0, 2, "code"), new("😀", 0, 1, "bold"),
        new(new string('t', 20000), 0, 5, "bold"), new("a", 0, 1, "unknown") })
        Check((await Write(HttpMethod.Post, "api/markdown/format", request)).StatusCode == HttpStatusCode.BadRequest,
            "Reject invalid " + request.Command + " edit");
    using var create = await Write(HttpMethod.Post, "api/boards", new { name = "Test" });
    create.EnsureSuccessStatusCode();
    var board = (await create.Content.ReadFromJsonAsync<BoardSummary>())!;
    var path = "api/boards/" + board.Id;

    using var missing = await http.GetAsync(path + "/view");
    Check(missing.StatusCode == HttpStatusCode.NotFound, "No view before navigation");
    var camera = new BoardView(31.5, -63.25, 3.75, false);
    using var unauthorized = await Write(HttpMethod.Put, path + "/view", camera, permitted: false);
    using var crossOrigin = await Write(HttpMethod.Put, path + "/view", camera, origin: "https://example.invalid");
    using var invalid = await Write(HttpMethod.Put, path + "/view", camera with { Zoom = 50 });
    using var partial = await Write(HttpMethod.Put, path + "/view", new { zoom = 1 });
    Check(unauthorized.StatusCode == HttpStatusCode.Forbidden && crossOrigin.StatusCode == HttpStatusCode.Forbidden &&
          invalid.StatusCode == HttpStatusCode.BadRequest && partial.StatusCode == HttpStatusCode.BadRequest,
        "View rejects cross-origin, unauthorized, malformed and invalid writes");
    using var stored = await Write(HttpMethod.Put, path + "/view", camera);
    Check(stored.StatusCode == HttpStatusCode.NoContent && await http.GetFromJsonAsync<BoardView>(path + "/view") == camera &&
        (await http.GetFromJsonAsync<BoardSnapshot>(path))?.Revision == board.Revision,
        "Camera round trip is independent of board revision");

    var customView=camera with {GridStyle=new("lines",36,"#AABBCC",45,"#001122"),Bookmarks=[new("mark","Entrance",10,20,1.5)]};
    using var storedCustom=await Write(HttpMethod.Put,path+"/view",customView);
    var getCustom=await http.GetFromJsonAsync<BoardView>(path+"/view");
    Check(storedCustom.StatusCode==HttpStatusCode.NoContent && getCustom?.GridStyle==customView.GridStyle && getCustom.Bookmarks?.Single()==customView.Bookmarks!.Single(), "Grid preferences and bookmarks persist independently");
    using var badGrid=await Write(HttpMethod.Put,path+"/view",customView with {GridStyle=customView.GridStyle! with {Opacity=200}});
    Check(badGrid.StatusCode==HttpStatusCode.BadRequest,"Rejects invalid grid style");
    var card = new BoardCard("a", "Test", 4, 5, "blue", "star", 360, 185, 33.25);
    var edit = new BoardEdit(board.Revision, [card], [], [], [], [], [], GeometryVersion:1);
    using var edited = await Write(HttpMethod.Put, path, edit);
    edited.EnsureSuccessStatusCode();
    var persisted = (await edited.Content.ReadFromJsonAsync<BoardSnapshot>())!;
    using var stale = await Write(HttpMethod.Put, path, edit with
    {
        Revision = persisted.Revision, GeometryVersion = null, Cards = [card with { Width = null, Height = null, Rotation = null }]
    });
    Check(stale.StatusCode == HttpStatusCode.Conflict && (await http.GetFromJsonAsync<BoardSnapshot>(path))?.Cards.Single() == card,
        "Geometry persists and stale client cannot strip it");
    string today = DateTime.UtcNow.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
    KanbanCard task = new("task-a","todo","Check","Shared task","high","Dev","QA",today,today,today,["local"],3,false,[new("check","Verify",true)],[]);
    var kanban = new BoardKanban([new("todo","To do","blue",3,false),new("done","Done","green",0,true)], [task,task with { Id = "task-b", Dependencies = ["task-a"] }]);
    const string png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0c0AAAAASUVORK5CYII=";
    var style = new BoardConnectorStyle("curve","#123456",3,.8,"dash","none","solidArrow",4,.3,[]);
    var format = new BoardCardFormat("mono",21,"#203040",null,true,false,true,false,"center",1.3,1);
    var expanded = edit with {
        WorkspaceVersion = 2, Kanban = kanban,
        Images = new([new("imagefile","Pixel.png","Local pixel","image/png",png,1,1)]),
        Code = new([new("code","Kotlin-like sample","java","public void run() {}")]),
        Docs = new([new("doc","Local document",[new("b","check","Test",true)])]),
        Slides = new([new("slide","Local slide",[new("h","heading","Title",false)])]),
        Tables = new([new("table","Work",[new("metric","Metric","number",90,false,false,[])],[new("row",40,[new("10",null,"center",true,false)])],[])]),
        Charts = [new("chart","Local chart","bar","Week,Count\n1,2","table","","blue",true,true,true,true,"linear",[])],
        Widgets = new([new("widget","counter","Local count",3,"",null)]),
        Comments = new([new("comment","Pin","#AABBCC",false,"a",40,50,new("sample.txt","VGVzdA=="))]),
        Diagrams = new("erd","LR",[new("left","Item","id PK","entity",0,10),new("right","Location","itemId FK","entity",150,10)],[new("rel","left","right","contains","one-many")]),
        Layers = new([new("ui","UI",true,true)],"ui",[new("a","ui")]),
        Revision = persisted.Revision, Cards = [card with { Format=format, ShapeStyle=new("#123456","#abcdef","gradient",60,"#001122",3,80,"dot",8,true,false,true) }, new("b","Second",45,56,"mint"), new("img","Image",80,90,"paper","image",120,110,ImageId:"imagefile")],
        Connections = [new("a","b","yes",true,true,style)], Frames = [new("f","Flow",-100,-100,800,400)],
        Groups = [new("g",["a","b"])], LockedIds = ["b","f"],
        Strokes = [new("p",[new(1,2),new(3,4)],"#123456",4,true)]
    };
    using var changed = await Write(HttpMethod.Put, path, expanded); changed.EnsureSuccessStatusCode();
    var workspace = (await changed.Content.ReadFromJsonAsync<BoardSnapshot>())!;
    Check(workspace.Kanban?.Cards[1].Dependencies.Single()=="task-a" && workspace.Diagrams?.Edges.Single().Kind=="one-many" && workspace.Layers?.Items.Single().Locked==true,
        "Kanban, diagram and layers persist together on the real dashboard");
    Check(workspace.Code?.Items.Single().Language=="java" && workspace.Images?.Items.Single().Width==1 && workspace.Docs?.Items.Single().Blocks.Single().Checked==true
        && workspace.Slides?.Items.Single().Title=="Local slide" && workspace.Charts?.Single().SourceId=="table"
        && workspace.Tables?.Items.Single().Rows.Single().Cells.Single().Value=="10" && workspace.Widgets?.Items.Single().Value==3
        && workspace.Comments?.Items.Single().Attachment?.Data=="VGVzdA==" && workspace.Cards[^1].ImageId=="imagefile"
        && workspace.Cards[0].Format==format && workspace.Cards[0].ShapeStyle?.FillMode=="gradient" && workspace.Connections[0].Style?.LabelPosition==.3,
        "Additional local tools, marker, image reference and appearance round trip");
    using var invalidImage = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision, Images=new([new("imagefile","Invalid.png","","image/png",png,1600,1)]) });
    using var danglingImage = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision, Images=null });
    using var invalidConnector = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision, Connections=[new("a","b","unsafe",true,false,style with {Color="red;bad"})] });
    using var outdated = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision, WorkspaceVersion=1 });
    Check(new[]{invalidImage,danglingImage,invalidConnector}.All(r=>r.StatusCode==HttpStatusCode.BadRequest) && outdated.StatusCode==HttpStatusCode.Conflict, "Rejects invalid images, dangling references, invalid styles and cached clients");
    using var oldClient = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision,WorkspaceVersion=null,Kanban=null,Diagrams=null,Layers=null });
    using var cycle = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision,Kanban=kanban with { Cards=[task with { Dependencies=["task-b"] },kanban.Cards[1]] } });
    using var badLayer = await Write(HttpMethod.Put,path,expanded with { Revision=workspace.Revision,Layers=expanded.Layers! with { Assignments=[new("missing","ui")] } });
    Check(oldClient.StatusCode==HttpStatusCode.Conflict && cycle.StatusCode==HttpStatusCode.BadRequest && badLayer.StatusCode==HttpStatusCode.BadRequest,
        "Workspace cannot be stripped by old clients and rejects cyclic tasks and dangling memberships");
    BoardPanel grid = new("tables",-301,222,820,462,"table");
    BoardPanel lane = new("kanban",580,-40,900,520);
    var arranged = expanded with { Revision=workspace.Revision, WorkspaceVersion=3, Panels=[grid,lane] };
    foreach (var invalidPanels in new BoardPanel[][] {
        [lane], [grid,lane,lane], [grid with {TableId="missing"}], [grid,lane with {Kind="unknown"}],
        [grid,lane with {X=100001}], [grid,lane with {Width=479}], [grid,lane with {Height=2401}]
    }) {
        using var rejected = await Write(HttpMethod.Put,path,arranged with {Panels=invalidPanels});
        Check(rejected.StatusCode==HttpStatusCode.BadRequest,"Rejects invalid or incomplete canvas panel geometry");
    }
    using var positioned = await Write(HttpMethod.Put,path,arranged);
    positioned.EnsureSuccessStatusCode();
    var savedPanels = (await http.GetFromJsonAsync<BoardSnapshot>(path))!;
    Check(savedPanels.Panels?.SequenceEqual([grid,lane])==true && savedPanels.Kanban?.Cards.Length==2,
        "Panel placement upgrades the existing task and table data");
    using var oldPanelClient = await Write(HttpMethod.Put,path,expanded with {Revision=savedPanels.Revision});
    Check(oldPanelClient.StatusCode==HttpStatusCode.Conflict,"A cached client cannot strip panel positions");
    Check((await http.GetStringAsync("board-panels.css")).Contains(".board-panel"),"Serves canvas panel styles");
    foreach(var module in new[]{"document","panels","kanban","task-views","diagrams","layer-panel","export","workspaces","code-tools","image-tools","templates","docs","tables","charts","local-tools","symbols","text-style","connector-tools","shape-style","ink-recognition","camera-tools"})
        Check((await http.GetStringAsync("board-"+module+".js")).Contains("NoteeBox"),"Serves local board module "+module);
    var backup = await http.GetFromJsonAsync<BoardBackup>(path + "/backup") ?? throw new Exception("Missing backup");
    Check(backup is {Format:"NoteeBox.Board", Version:1, Board:not null}, "Export uses versioned NoteeBox JSON");
    using var imported = await Write(HttpMethod.Post,"api/boards/import",backup);imported.EnsureSuccessStatusCode();
    var copy = (await imported.Content.ReadFromJsonAsync<BoardSummary>())!;
    var copied = (await http.GetFromJsonAsync<BoardSnapshot>("api/boards/"+copy.Id))!;
    var source = (await http.GetFromJsonAsync<BoardSnapshot>(path))!;
    Check(copy.Id != board.Id && copied.Revision == 1 && source.Revision == backup.Board!.Revision &&
        System.Text.Json.JsonSerializer.Serialize(copied) == System.Text.Json.JsonSerializer.Serialize(source with { Revision = 1 }),
        "Import creates a separate board with metadata, geometry, edges, frames, ink, groups, locks and the local workspace intact");
    using var future = await Write(HttpMethod.Post,"api/boards/import",backup with { Version=2 });
    using var wrong = await Write(HttpMethod.Post,"api/boards/import",backup with { Format="Other" });
    using var invalidLink = await Write(HttpMethod.Post,"api/boards/import",backup with { Board=source with { Connections=[new("a","missing")] } });
    using var unknown = await Write(HttpMethod.Post,"api/boards/import",new { backup.Format,backup.Version,backup.Board,unknownProperty=1 });
    using var unauthorizedBackup = await Write(HttpMethod.Post,"api/boards/import",backup,permitted:false);
    Check(new[]{future,wrong,invalidLink,unknown}.All(r => r.StatusCode==HttpStatusCode.BadRequest) && unauthorizedBackup.StatusCode==HttpStatusCode.Forbidden,
        "Unknown formats, versions, fields, invalid references and unauthorized imports rejected");
    using var hugeRequest = new HttpRequestMessage(HttpMethod.Post,"api/boards/import") {
        Content = new StringContent(new string(' ',12*1024*1024+1),System.Text.Encoding.UTF8,"application/json") };
    hugeRequest.Headers.Add("X-Notes-Request","1");
    hugeRequest.Headers.ExpectContinue = true;
    hugeRequest.Headers.ConnectionClose = true;
    using var limitClient = new HttpClient { BaseAddress = address };
    using var huge = await limitClient.SendAsync(hugeRequest);
    Check(huge.StatusCode==HttpStatusCode.RequestEntityTooLarge &&
        (await http.GetFromJsonAsync<BoardSummary[]>("api/boards"))?.Length==2 &&
        (await http.GetFromJsonAsync<BoardSnapshot>(path))?.Revision==source.Revision,
        "Oversized and rejected imports leave all existing boards untouched");

}
finally { profile.Delete(recursive: true); }
