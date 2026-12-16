using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace NoteeBox.Desktop.Data;

internal sealed record BoardCard(string Id, string Text, double X, double Y, string Color);
internal sealed record BoardConnection(string From, string To);
internal sealed record BoardSnapshot(long Revision, BoardCard[] Cards, BoardConnection[] Connections,
    string? Name = null, string? Day = null);
internal sealed record BoardEdit(long? Revision, BoardCard[]? Cards, BoardConnection[]? Connections);
internal sealed record BoardDetails(string? Name, string? Day, long? Revision);
internal sealed record BoardSummary(string Id, string? Name, string? Day, long Revision, int Count,
    BoardCard[] Preview, BoardConnection[] Connections);

/// <summary>Boards have stable file IDs and an optional calendar date. Old date-based IDs remain readable.</summary>
internal sealed class BoardStore(string directory)
{
    private static readonly string[] Colors = ["yellow", "rose", "mint", "lavender", "blue", "paper"];
    private readonly string _directory = Path.Combine(Path.GetFullPath(directory), "boards");
    private readonly object _gate = new();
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
        return new BoardSummary(id, board.Name, board.Day, board.Revision, board.Cards.Length, preview,
            board.Connections.Where(edge => ids.Contains(edge.From) && ids.Contains(edge.To)).ToArray());
    }

    public BoardSummary Create(BoardDetails details)
    {
        var id = Guid.NewGuid().ToString("N");
        var board = WithDetails(new BoardSnapshot(1, [], []), details);
        lock (_gate)
            Write(PathFor(id), board, overwrite: false);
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
            _cache.Remove(id);
        }
    }

    public BoardSnapshot Get(string id)
    {
        lock (_gate)
            return Read(PathFor(id));
    }

    public BoardSnapshot Save(string id, BoardEdit edit)
    {
        var path = PathFor(id);
        ValidateItems(edit.Cards, edit.Connections);
        lock (_gate)
        {
            var current = CheckRevision(path, edit.Revision);
            var next = current with { Revision = current.Revision + 1, Cards = edit.Cards!, Connections = edit.Connections! };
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
            if (snapshot is null || snapshot.Revision is < 0 or >= 9_007_199_254_740_991L)
                throw new JsonException("Invalid board revision.");

            ValidateItems(snapshot.Cards, snapshot.Connections);
            var id = Path.GetFileNameWithoutExtension(path);
            if (snapshot.Name is null && ValidDay(id))
                return snapshot with { Day = id };
            if (string.IsNullOrWhiteSpace(snapshot.Name) || snapshot.Day is not null && !ValidDay(snapshot.Day))
                throw new JsonException("Invalid board details.");
            return snapshot;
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

    private void Write(string path, BoardSnapshot snapshot, bool overwrite = true)
    {
        Directory.CreateDirectory(_directory);
        var temporary = path + ".tmp";
        try
        {
            using (var stream = File.Create(temporary))
            {
                JsonSerializer.Serialize(stream, snapshot, BoardFileJsonContext.Default.BoardSnapshot);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, path, overwrite);
            _cache.Remove(Path.GetFileNameWithoutExtension(path));
        }
        finally
        {
            File.Delete(temporary);
        }
    }

    private static void ValidateItems(BoardCard[]? cards, BoardConnection[]? connections)
    {
        if (cards is null || cards.Length > 200 || connections is null || connections.Length > 600)
            throw new ArgumentException("A board must contain at most 200 cards and 600 connections.");

        var ids = new HashSet<string>(StringComparer.Ordinal);
        foreach (var card in cards)
        {
            if (card is null || !ValidId(card.Id) || !ids.Add(card.Id) || card.Text is null || card.Text.Length > 2000
                || !ValidCoordinate(card.X) || !ValidCoordinate(card.Y) || !ValidColor(card.Color))
            {
                throw new ArgumentException("A card has an invalid ID, text, position, or color.");
            }
        }

        var links = new HashSet<BoardConnection>();
        foreach (var connection in connections)
        {
            if (connection is null || connection.From == connection.To || !ids.Contains(connection.From)
                || !ids.Contains(connection.To) || !links.Add(connection))
            {
                throw new ArgumentException("Connections must link two different cards on the board and cannot repeat.");
            }
        }
    }

    private static bool ValidId(string? id) => id is { Length: > 0 and <= 64 }
        && id.All(character => char.IsAsciiLetterOrDigit(character) || character is '-' or '_');

    private static bool ValidCoordinate(double value) => double.IsFinite(value) && Math.Abs(value) <= 100_000;

    private static bool ValidColor(string? color) => color is not null &&
        (Colors.Contains(color, StringComparer.Ordinal) || (color.Length == 7 && color[0] == '#' && color.Skip(1).All(char.IsAsciiHexDigit)));
}

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase, WriteIndented = true)]
[JsonSerializable(typeof(BoardSnapshot))]
internal sealed partial class BoardFileJsonContext : JsonSerializerContext;
