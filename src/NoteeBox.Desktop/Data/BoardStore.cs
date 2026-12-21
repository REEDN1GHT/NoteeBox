using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace NoteeBox.Desktop.Data;

internal sealed record BoardCard(string Id, string Text, double X, double Y, string Color, string? Shape = null,
    int? Width = null, int? Height = null, double? Rotation = null, string? ImageId = null, BoardCardFormat? Format = null, BoardShapeStyle? ShapeStyle = null, string? SymbolId = null, string[]? Tags = null, string? Reaction = null);
internal sealed record BoardConnection(string From, string To, string? Label = null, bool Directed = false, bool Elbow = false, BoardConnectorStyle? Style = null);
internal sealed record BoardPoint(int X, int Y);
internal sealed record BoardStroke(string Id, BoardPoint[] Points, string Color, int Width, bool Marker = false);
internal sealed record BoardFrame(string Id, string Title, int X, int Y, int Width, int Height);
internal sealed record BoardGroup(string Id, string[] Members);
internal sealed record BoardSnapshot(long Revision, BoardCard[] Cards, BoardConnection[] Connections,
    string? Name = null, string? Day = null, BoardStroke[]? Strokes = null, BoardFrame[]? Frames = null, BoardGroup[]? Groups = null, string[]? LockedIds = null,
    BoardKanban? Kanban = null, BoardDiagrams? Diagrams = null, BoardLayers? Layers = null, BoardCode? Code = null, BoardImages? Images = null, BoardDocuments? Docs = null, BoardDocuments? Slides = null, BoardTables? Tables = null, BoardChart[]? Charts = null, BoardWidgets? Widgets = null, BoardComments? Comments = null, BoardSavedTemplate[]? Templates = null, BoardPanel[]? Panels = null);
internal sealed record BoardPanel(string Kind, [property: JsonRequired] double X, [property: JsonRequired] double Y,
    int Width, int Height, string? TableId = null);
internal sealed record BoardBackup(string Format, int Version, BoardSnapshot? Board);
internal sealed record BoardEdit(long? Revision, BoardCard[]? Cards, BoardConnection[]? Connections, BoardStroke[]? Strokes = null, BoardFrame[]? Frames = null, BoardGroup[]? Groups = null, string[]? LockedIds = null, int? GeometryVersion = null,
    int? WorkspaceVersion = null, BoardKanban? Kanban = null, BoardDiagrams? Diagrams = null, BoardLayers? Layers = null, BoardCode? Code = null, BoardImages? Images = null, BoardDocuments? Docs = null, BoardDocuments? Slides = null, BoardTables? Tables = null, BoardChart[]? Charts = null, BoardWidgets? Widgets = null, BoardComments? Comments = null, BoardSavedTemplate[]? Templates = null, BoardPanel[]? Panels = null);
internal sealed record BoardView([property: JsonRequired] double Cx, [property: JsonRequired] double Cy,
    [property: JsonRequired] double Zoom, bool? Grid = null, BoardGridStyle? GridStyle = null, BoardBookmark[]? Bookmarks = null);
internal sealed record BoardGridStyle(string Mode,int Step,string Color,int Opacity,string? Background);
internal sealed record BoardBookmark(string Id,string Name,double Cx,double Cy,double Zoom);
internal sealed record BoardDetails(string? Name, string? Day, long? Revision);
internal sealed record BoardSummary(string Id, string? Name, string? Day, long Revision, int Count,
    BoardCard[] Preview, BoardConnection[] Connections, BoardStroke[] StrokePreview);

/// <summary>Boards have stable file IDs and an optional calendar date. Old date-based IDs remain readable.</summary>
internal sealed partial class BoardStore(string directory)
{
    private static readonly string[] Colors = ["yellow", "rose", "mint", "lavender", "blue", "paper"];
    private static readonly HashSet<string> Shapes = new(StringComparer.Ordinal)
    {
        "sticky", "text", "image", "symbol", "process", "decision", "terminal",
        "rectangle", "rounded", "square", "circle", "ellipse", "triangle", "right-triangle", "diamond", "trapezoid", "parallelogram",
        "pentagon", "hexagon", "octagon", "star", "cross", "arrow", "double-arrow", "cloud", "heart", "cylinder",
        "cube", "cone", "equilateral-triangle", "isosceles-triangle", "up-arrow", "down-arrow", "left-arrow", "circular-arrow", "curved-arrow", "folder", "ring", "brackets", "callout", "semicircle", "arc", "speech", "thought", "document", "documents", "database", "container", "divider",
    };
    private readonly string _views = Path.Combine(Path.GetFullPath(directory), "board-views");
    private readonly string _directory = Path.Combine(Path.GetFullPath(directory), "boards");
    private readonly object _gate = new();
    internal object SyncRoot => _gate;
    internal long Generation { get; private set; }
    internal bool DirectoryExists => Directory.Exists(_directory);

    internal Dictionary<string, BoardSnapshot> ExportAll()
    {
        lock (_gate)
        {
            if (!Directory.Exists(_directory)) return [];
            return Directory.EnumerateFiles(_directory, "*.json")
                .Select(path => Path.GetFileNameWithoutExtension(path))
                .Where(ValidBoardId).ToDictionary(id => id, Get);
        }
    }

    internal void AddRestored(string id, BoardSnapshot board)
    {
        lock (_gate) Write(PathFor(id), ValidateSnapshot(id, board), overwrite: false);
    }

    internal void ReplaceSynced(string id, BoardSnapshot board, long revision)
    {
        lock (_gate)
        {
            var path = PathFor(id);
            CheckRevision(path, revision);
            Write(path, ValidateSnapshot(id, board with { Revision = checked(revision + 1) }));
        }
    }
    private readonly Dictionary<string, (DateTime Written, BoardSummary Summary)> _cache = new(StringComparer.Ordinal);

    public BoardSummary[] List()
    {
        lock (_gate)
        {
            if (!Directory.Exists(_directory))
                return [];
            var boards = new List<BoardSummary>();
            foreach (var file in new DirectoryInfo(_directory).EnumerateFiles("*.json").OrderByDescending(f => f.LastWriteTimeUtc))
            {
                var id = Path.GetFileNameWithoutExtension(file.Name);
                if (!ValidBoardId(id))
                    continue;
                if (!_cache.TryGetValue(id, out var entry) || entry.Written != file.LastWriteTimeUtc)
                {
                    // A damaged board shouldn't prevent navigation to the others.
                    try { _cache[id] = entry = (file.LastWriteTimeUtc, Describe(id, Read(file.FullName))); }
                    catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or KeyNotFoundException) { continue; }
                }
                // Older versions kept an empty file after removing the last sticky note.
                if (entry.Summary.Name is not null || entry.Summary.Count > 0)
                    boards.Add(entry.Summary);
            }
            return boards.ToArray();
        }
    }

    private static BoardSummary Describe(string id, BoardSnapshot board)
    {
        var preview = board.Cards.Take(20).Select(card => card with
        {
            Text = card.Text.Length > 64 ? card.Text[..64] : card.Text
        }).ToArray();
        var ids = preview.Select(card => card.Id).ToHashSet();
        var ink = (board.Strokes ?? []).Take(8).Select(stroke => stroke with {
            Points = stroke.Points.Length <= 48 ? stroke.Points :
                Enumerable.Range(0, 48).Select(i => stroke.Points[(stroke.Points.Length - 1) * i / 47]).ToArray()
        }).ToArray();
        return new BoardSummary(id, board.Name, board.Day, board.Revision, board.Cards.Length + (board.Strokes?.Length ?? 0) + (board.Frames?.Length ?? 0) + (board.Panels?.Length ?? 0), preview,
            board.Connections.Where(edge => ids.Contains(edge.From) && ids.Contains(edge.To)).ToArray(), ink);
    }

    public BoardSummary Create(BoardDetails details)
    {
        var id = Guid.NewGuid().ToString("N");
        var board = WithDetails(new BoardSnapshot(1, [], []), details);
        lock (_gate)
            Write(PathFor(id), board, overwrite: false);
        return Describe(id, board);
    }

    public BoardBackup Export(string id) => new("NoteeBox.Board", 1, Get(id));

    public BoardSummary Import(BoardBackup backup)
    {
        if (backup is not { Format: "NoteeBox.Board", Version: 1, Board: { } source })
            throw new ArgumentException("Unsupported NoteeBox board backup.");
        ValidateItems(source.Cards, source.Connections, source.Strokes, source.Frames, source.Groups, source.LockedIds);
        ValidateWorkspace(source.Kanban, source.Diagrams, source.Layers, source.Cards);
        ValidateMedia(source.Code, source.Images, source.Cards);
        ValidateExtra(source.Docs, source.Slides, source.Tables, source.Charts);
        ValidateLocalTools(source.Widgets, source.Comments);
        ValidateSavedTemplates(source.Templates);
        ValidatePanels(source.Panels, source.Tables, source.Kanban);
        var name = source.Name ?? (source.Day is { } day && ValidDay(day) ? day : null);
        var board = WithDetails(source with { Revision = 1 }, new(name, source.Day, null));
        var id = Guid.NewGuid().ToString("N");
        lock (_gate) Write(PathFor(id), board, overwrite: false);
        return Describe(id, board);
    }

    public BoardSummary UpdateDetails(string id, BoardDetails details)
    {
        var path = PathFor(id);
        lock (_gate)
        {
            var current = CheckRevision(path, details.Revision);
            var next = WithDetails(current with { Revision = current.Revision + 1 }, details);
            Write(path, next);
            return Describe(id, next);
        }
    }

    private static BoardSnapshot WithDetails(BoardSnapshot board, BoardDetails details)
    {
        var name = details.Name?.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > 100)
            throw new ArgumentException("Enter a board name of up to 100 characters.");
        if (details.Day is not null && !ValidDay(details.Day))
            throw new ArgumentException("Use a calendar date in yyyy-MM-dd format.");
        return board with { Name = name, Day = details.Day };
    }

    public void Delete(string id, long revision)
    {
        var path = PathFor(id);
        lock (_gate)
        {
            CheckRevision(path, revision);
            File.Delete(path);
            Generation++;
            _cache.Remove(id);
            try { File.Delete(ViewPath(id)); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { /* View metadata is not board content. */ }
        }
    }

    public BoardSnapshot Get(string id)
    {
        lock (_gate)
            return Read(PathFor(id));
    }

    private string ViewPath(string id) => Path.Combine(_views, id + ".json");

    public BoardView GetView(string id)
    {
        var boardPath = PathFor(id);
        lock (_gate)
        {
            if (!File.Exists(boardPath)) throw new KeyNotFoundException("This board was deleted.");
            try
            {
                using var stream = File.OpenRead(ViewPath(id));
                if (JsonSerializer.Deserialize(stream, BoardFileJsonContext.Default.BoardView) is { } view && ValidView(view))
                    return view;
            }
            catch (Exception ex) when (ex is FileNotFoundException or DirectoryNotFoundException or JsonException) { }
            throw new KeyNotFoundException("A view has not been saved for this board.");
        }
    }

    public void SaveView(string id, BoardView view)
    {
        var boardPath = PathFor(id);
        if (!ValidView(view)) throw new ArgumentException("The board view has an invalid center or zoom.");
        lock (_gate)
        {
            if (!File.Exists(boardPath)) throw new KeyNotFoundException("This board was deleted.");
            WriteFile(ViewPath(id), view, BoardFileJsonContext.Default.BoardView, overwrite: true);
        }
    }

    private static bool ValidView(BoardView view) => double.IsFinite(view.Zoom) && view.Zoom is >= .01 and <= 40
        && double.IsFinite(view.Cx) && double.IsFinite(view.Cy) && Math.Abs(view.Cx) <= 1e9 && Math.Abs(view.Cy) <= 1e9
        && (view.GridStyle is not {} g || (g.Mode is "none" or "dots" or "lines") && g.Step is >=8 and <=256
            && CssHex(g.Color) && g.Opacity is >=0 and <=100 && (g.Background is null || CssHex(g.Background)))
        && (view.Bookmarks is not {} marks || marks.Length<=16 && marks.All(b=>b is not null && ValidId(b.Id) && ValidTitle(b.Name,64)
            && ValidNumber(b.Cx,-1e9,1e9) && ValidNumber(b.Cy,-1e9,1e9) && ValidNumber(b.Zoom,.01,40)) && marks.Select(b=>b.Id).Distinct().Count()==marks.Length);

    public BoardSnapshot Save(string id, BoardEdit edit)
    {
        var path = PathFor(id);
        ValidateItems(edit.Cards, edit.Connections, edit.Strokes, edit.Frames, edit.Groups, edit.LockedIds);
        ValidateWorkspace(edit.Kanban, edit.Diagrams, edit.Layers, edit.Cards!);
        ValidateMedia(edit.Code, edit.Images, edit.Cards!);
        ValidateExtra(edit.Docs, edit.Slides, edit.Tables, edit.Charts);
        ValidateLocalTools(edit.Widgets, edit.Comments);
        ValidateSavedTemplates(edit.Templates);
        ValidatePanels(edit.Panels, edit.Tables, edit.Kanban);
        lock (_gate)
        {
            var current = CheckRevision(path, edit.Revision);
            if ((current.Panels is not null || edit.Panels is not null) && (edit.WorkspaceVersion != 3 || edit.Panels is null))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            if (edit.WorkspaceVersion is not (2 or 3) && (current.Code is not null || current.Images is not null || edit.Code is not null || edit.Images is not null
                || current.Docs is not null || current.Slides is not null || current.Tables is not null || current.Charts is not null
                || edit.Docs is not null || edit.Slides is not null || edit.Tables is not null || edit.Charts is not null
                || current.Widgets is not null || current.Comments is not null || edit.Widgets is not null || edit.Comments is not null
                || current.Templates is not null || edit.Templates is not null
                || current.Cards.Any(c=>c.Format is not null || c.ShapeStyle is not null || c.SymbolId is not null || c.Tags is not null || c.Reaction is not null) || current.Connections.Any(c=>c.Style is not null)))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            if (edit.WorkspaceVersion is not (1 or 2 or 3) && (current.Kanban is not null || current.Diagrams is not null || current.Layers is not null
                || edit.Kanban is not null || edit.Diagrams is not null || edit.Layers is not null))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            // Cached clients that do not understand geometry must not overwrite edits that use it.
            if (edit.GeometryVersion != 1 && current.Cards.Any(c => c.Width is not null || c.Height is not null || c.Rotation is not null))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            // A cached client lacking these tools cannot accidentally remove all frames or groups.
            if ((edit.LockedIds is null && current.LockedIds?.Length > 0) || (edit.Frames is null && current.Frames?.Length > 0) || (edit.Groups is null && current.Groups?.Length > 0))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            // Do not let a cached pre-drawing client silently strip shapes or strokes.
            if (edit.Strokes is null && (current.Strokes?.Length > 0 || current.Cards.Any(c => c.Shape is not null)
                || current.Connections.Any(c => c.Directed || c.Label is not null)))
                throw new InvalidOperationException("Refresh the application before saving this board.");
            var next = current with { Revision = current.Revision + 1, Cards = edit.Cards!, Connections = edit.Connections!,
                Strokes = edit.Strokes ?? current.Strokes, Frames = edit.Frames ?? current.Frames, Groups = edit.Groups ?? current.Groups,
                LockedIds = edit.LockedIds ?? current.LockedIds, Kanban = edit.Kanban, Diagrams = edit.Diagrams, Layers = edit.Layers, Code = edit.Code, Images = edit.Images, Docs = edit.Docs, Slides = edit.Slides, Tables = edit.Tables, Charts = edit.Charts, Widgets = edit.Widgets, Comments = edit.Comments, Templates = edit.Templates, Panels = edit.Panels };
            Write(path, next);
            return next;
        }
    }

    private static BoardSnapshot CheckRevision(string path, long? revision)
    {
        var current = Read(path);
        if (revision != current.Revision)
            throw new InvalidOperationException("This board changed. Reload it before saving again.");
        return current;
    }

    private static bool ValidDay(string day) =>
        DateOnly.TryParseExact(day, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
        && date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) == day;

    internal static bool ValidBoardId(string id) =>
        ValidDay(id) || (Guid.TryParseExact(id, "N", out var guid) && guid.ToString("N") == id);

    private string PathFor(string id)
    {
        if (!ValidBoardId(id))
            throw new ArgumentException("Invalid board ID.", nameof(id));
        return Path.Combine(_directory, id + ".json");
    }

    private static BoardSnapshot Read(string path)
    {
        try
        {
            using var stream = File.OpenRead(path);
            var snapshot = JsonSerializer.Deserialize(stream, BoardFileJsonContext.Default.BoardSnapshot);
            return ValidateSnapshot(Path.GetFileNameWithoutExtension(path), snapshot);
        }
        catch (Exception ex) when (ex is FileNotFoundException or DirectoryNotFoundException)
        {
            throw new KeyNotFoundException("This board was deleted.", ex);
        }
        catch (Exception ex) when (ex is JsonException or ArgumentException)
        {
            throw new IOException("Could not read the board file.", ex);
        }
    }

    internal static BoardSnapshot ValidateSnapshot(string id, BoardSnapshot? snapshot)
    {
        if (!ValidBoardId(id) || snapshot is null || snapshot.Revision is < 0 or >= 9_007_199_254_740_991L)
            throw new JsonException("Invalid board revision.");

        ValidateItems(snapshot.Cards, snapshot.Connections, snapshot.Strokes, snapshot.Frames, snapshot.Groups, snapshot.LockedIds);
        ValidateWorkspace(snapshot.Kanban, snapshot.Diagrams, snapshot.Layers, snapshot.Cards);
        ValidateMedia(snapshot.Code, snapshot.Images, snapshot.Cards);
        ValidateExtra(snapshot.Docs, snapshot.Slides, snapshot.Tables, snapshot.Charts);
        ValidateLocalTools(snapshot.Widgets, snapshot.Comments);
        ValidateSavedTemplates(snapshot.Templates);
        ValidatePanels(snapshot.Panels, snapshot.Tables, snapshot.Kanban);
        if (snapshot.Name is null && ValidDay(id))
            return snapshot with { Day = id };
        if (string.IsNullOrWhiteSpace(snapshot.Name) || snapshot.Day is not null && !ValidDay(snapshot.Day))
            throw new JsonException("Invalid board details.");
        return snapshot;
    }

    private void Write(string path, BoardSnapshot snapshot, bool overwrite = true)
    {
        WriteFile(path, snapshot, BoardFileJsonContext.Default.BoardSnapshot, overwrite);
        Generation++;
        _cache.Remove(Path.GetFileNameWithoutExtension(path));
    }

    private static void WriteFile<T>(string path, T value, JsonTypeInfo<T> type, bool overwrite)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temporary = path + ".tmp";
        try
        {
            using (var stream = File.Create(temporary))
            {
                JsonSerializer.Serialize(stream, value, type);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, path, overwrite);
        }
        finally
        {
            File.Delete(temporary);
        }
    }

    private static void ValidateItems(BoardCard[]? cards, BoardConnection[]? connections, BoardStroke[]? strokes, BoardFrame[]? frames, BoardGroup[]? groups, string[]? lockedIds)
    {
        if (cards is null || cards.Length > 200 || connections is null || connections.Length > 600)
            throw new ArgumentException("A board must contain at most 200 cards and 600 connections.");

        var ids = new HashSet<string>(StringComparer.Ordinal);
        foreach (var card in cards)
        {
            if (card is null || !ValidId(card.Id) || !ids.Add(card.Id) || card.Text is null || card.Text.Length > 2000
                || (card.Shape is not null && !Shapes.Contains(card.Shape))
                || !ValidCoordinate(card.X) || !ValidCoordinate(card.Y) || !ValidColor(card.Color)
                || (card.Shape=="symbol" ? !ValidId(card.SymbolId) || !card.SymbolId!.StartsWith("icon-",StringComparison.Ordinal) && !card.SymbolId.StartsWith("emoji-",StringComparison.Ordinal) && !card.SymbolId.StartsWith("sticker-",StringComparison.Ordinal) : card.SymbolId is not null)
                || (card.Tags is not null && (card.Tags.Length>12 || card.Tags.Any(t=>!ValidTitle(t,36))))
                || (card.Reaction is not null && !new[]{"👍","✅","❤️","⭐","❓","💡"}.Contains(card.Reaction))
                || card.Width is < 64 or > 4000 || card.Height is < 44 or > 4000
                || (card.Rotation is { } angle && (!double.IsFinite(angle) || angle is < -180 or > 180)))
            {
                throw new ArgumentException("A card has an invalid ID, text, position, appearance, or size.");
            }
        }

        foreach(var card in cards) {
            if(card.Format is not null) ValidateFormat(card.Format);
            if(card.ShapeStyle is not null) ValidateShapeStyle(card.ShapeStyle);
        }
        var links = new HashSet<(string From, string To)>();
        foreach (var connection in connections)
        {
            if (connection is null || connection.From == connection.To || !ids.Contains(connection.From)
                || !ids.Contains(connection.To) || connection.Label is { Length: > 80 } || (connection.Elbow && !connection.Directed) || !links.Add((connection.From, connection.To)))
            {
                throw new ArgumentException("Connections must link two different cards on the board and cannot repeat.");
            }
        }
        foreach(var connection in connections) if(connection.Style is not null) ValidateConnector(connection.Style);
        if (groups is not null)
        {
            if (groups.Length > 100) throw new ArgumentException("A board must contain at most 100 groups.");
            var cardIds = new HashSet<string>(ids, StringComparer.Ordinal);
            var grouped = new HashSet<string>(StringComparer.Ordinal);
            foreach (var group in groups)
            {
                if (group is null || !ValidId(group.Id) || !ids.Add(group.Id)
                    || group.Members is not { Length: >= 2 and <= 200 }
                    || group.Members.Any(id => !cardIds.Contains(id) || !grouped.Add(id)))
                    throw new ArgumentException("Groups must contain at least two unique, existing board cards.");
            }
        }
        if (frames is not null)
        {
            if (frames.Length > 40) throw new ArgumentException("A board must contain at most 40 frames.");
            foreach (var frame in frames)
            {
                if (frame is null || !ValidId(frame.Id) || !ids.Add(frame.Id) || frame.Title is not { Length: <= 120 }
                    || frame.Title.IndexOfAny(['\r', '\n']) >= 0
                    || frame.Width is < 160 or > 4000 || frame.Height is < 120 or > 4000
                    || !ValidCoordinate(frame.X) || !ValidCoordinate(frame.Y)
                    || !ValidCoordinate((double)frame.X + frame.Width) || !ValidCoordinate((double)frame.Y + frame.Height))
                    throw new ArgumentException("A frame has an invalid ID, title, size or position.");
            }
        }
        if (lockedIds is not null)
        {
            var lockable = cards.Select(c => c.Id).Concat((frames ?? []).Select(f => f.Id)).ToHashSet(StringComparer.Ordinal);
            if (lockedIds.Length > lockable.Count || lockedIds.Any(id => !lockable.Remove(id)))
                throw new ArgumentException("Locks must refer to unique cards or frames on this board.");
        }
        if (strokes is null) return;
        if (strokes.Length > 256) throw new ArgumentException("Too many pencil strokes.");
        var total = 0;
        foreach (var stroke in strokes)
        {
            if (stroke is null || !ValidId(stroke.Id) || !ids.Add(stroke.Id)
                || stroke.Points is not { Length: >= 1 and <= 4096 } || (total += stroke.Points.Length) > 40000
                || stroke.Width is < 1 or > 16 || !ValidColor(stroke.Color) || stroke.Color[0] != '#'
                || stroke.Points.Any(p => p is null || !ValidCoordinate(p.X) || !ValidCoordinate(p.Y)))
                throw new ArgumentException("Invalid pencil stroke or board drawing limit exceeded.");
        }
    }

    private static bool ValidId(string? id) => id is { Length: > 0 and <= 64 }
        && id.All(character => char.IsAsciiLetterOrDigit(character) || character is '-' or '_');

    // Missing geometry denotes a legacy board. An empty array means all task views are hidden.
    private static void ValidatePanels(BoardPanel[]? panels, BoardTables? tables, BoardKanban? kanban)
    {
        if (panels is null) return;
        if (panels.Length > 15) throw new ArgumentException("Too many panels.");
        var unplaced = (tables?.Items ?? []).Select(table => table.Id).ToHashSet(StringComparer.Ordinal);
        var taskViews = new HashSet<string>(StringComparer.Ordinal);
        foreach (var panel in panels)
        {
            if (panel is null || !ValidCoordinate(panel.X) || !ValidCoordinate(panel.Y)
                || panel.Width is < 480 or > 3200 || panel.Height is < 300 or > 2400)
                throw new ArgumentException("Invalid panel geometry.");
            if (panel.Kind == "tables")
            {
                if (panel.TableId is null || !unplaced.Remove(panel.TableId))
                    throw new ArgumentException("Unknown or duplicate panel table.");
            }
            else if (panel.Kind is not ("kanban" or "table" or "timeline") || panel.TableId is not null
                || kanban is null || !taskViews.Add(panel.Kind))
                throw new ArgumentException("Invalid task panel.");
        }
        if (unplaced.Count > 0) throw new ArgumentException("Missing table geometry.");
    }

    private static bool ValidCoordinate(double value) => double.IsFinite(value) && Math.Abs(value) <= 100_000;

    private static bool ValidColor(string? color) => color is not null &&
        (Colors.Contains(color, StringComparer.Ordinal) || (color.Length == 7 && color[0] == '#' && color.Skip(1).All(char.IsAsciiHexDigit)));
}

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase, WriteIndented = true)]
[JsonSerializable(typeof(BoardSnapshot))]
[JsonSerializable(typeof(BoardView))]
internal sealed partial class BoardFileJsonContext : JsonSerializerContext;
