using System.Text.Json;
using System.Text.Json.Serialization;

namespace NoteeBox.Desktop.Data;

public sealed record NoteSpace(Guid Id, string Name);

public sealed record NoteItem(
    Guid Id,
    Guid SpaceId,
    string Text,
    DateTimeOffset? ScheduledAt,
    DateTimeOffset? ReminderAt,
    bool IsRead,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? ReminderDeliveredAt,
    bool ReminderMuted = false)
{
    // Only read from older profiles. A completed note also silenced its reminder.
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public bool Completed { get; init; }
}

public sealed record NotesSnapshot(IReadOnlyList<NoteSpace> Spaces, IReadOnlyList<NoteItem> Notes, Guid Revision);

internal sealed record NotesFile(NoteSpace[] Spaces, NoteItem[] Notes);

[JsonSourceGenerationOptions(
    WriteIndented = true,
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    ReadCommentHandling = JsonCommentHandling.Skip,
    AllowTrailingCommas = true)]
[JsonSerializable(typeof(NotesFile))]
internal sealed partial class NotesJsonContext : JsonSerializerContext;

/// <summary>Shared notes and spaces for one app instance, with atomic persistence in the user data directory.</summary>
public sealed class NotesStore
{
    public const int MaxSpaceNameLength = 64;
    public const int MaxNoteTextLength = 20_000;

    private readonly string _path;
    private readonly object _gate = new();
    internal object SyncRoot => _gate;
    internal bool FileExists => File.Exists(_path);
    private NotesFile? _data;
    private Guid _revision = Guid.NewGuid();

    public NotesStore(string directory)
    {
        _path = Path.Combine(Path.GetFullPath(directory), "notes.json");
    }

    private NotesFile Data => _data ??= Read();

    public NotesSnapshot GetSnapshot()
    {
        lock (_gate)
        {
            var data = Data;
            return new NotesSnapshot(Array.AsReadOnly(data.Spaces), Array.AsReadOnly(data.Notes), _revision);
        }
    }

    public NoteSpace AddSpace(string name)
    {
        name = ValidateText(name, MaxSpaceNameLength, nameof(name));
        lock (_gate)
        {
            var data = Data;
            CheckSpaceName(data, name);
            var space = new NoteSpace(Guid.NewGuid(), name);
            Save(data with { Spaces = [.. data.Spaces, space] });
            return space;
        }
    }

    public NoteSpace RenameSpace(Guid id, string name)
    {
        name = ValidateText(name, MaxSpaceNameLength, nameof(name));
        lock (_gate)
        {
            var data = Data;
            RequireSpace(data, id);
            CheckSpaceName(data, name, id);
            var space = new NoteSpace(id, name);
            var spaces = data.Spaces.Select(current => current.Id == id ? space : current).ToArray();
            Save(data with { Spaces = spaces });
            return space;
        }
    }

    public NotesSnapshot DeleteSpace(Guid id, Guid expectedRevision, bool deleteNotes,
        Guid? destinationId, string? newSpaceName)
    {
        lock (_gate)
        {
            var data = Data;
            RequireSpace(data, id);
            if (expectedRevision != _revision)
                throw new InvalidOperationException("The notes or spaces changed. Review the space again.");

            var spaces = data.Spaces.Where(space => space.Id != id).ToArray();
            var notes = data.Notes;
            var hasNotes = notes.Any(note => note.SpaceId == id);
            var choices = (deleteNotes ? 1 : 0) + (destinationId.HasValue ? 1 : 0) + (newSpaceName is null ? 0 : 1);
            if (choices != (hasNotes ? 1 : 0))
                throw new ArgumentException("Choose how to handle the notes in this space.");

            if (deleteNotes)
                notes = notes.Where(note => note.SpaceId != id).ToArray();
            else if (hasNotes)
            {
                if (newSpaceName is not null)
                {
                    var name = ValidateText(newSpaceName, MaxSpaceNameLength, nameof(newSpaceName));
                    CheckSpaceName(data, name);
                    var destination = new NoteSpace(Guid.NewGuid(), name);
                    spaces = [.. spaces, destination];
                    destinationId = destination.Id;
                }
                if (destinationId is not { } target || target == id)
                    throw new ArgumentException("Choose a different space.");
                if (newSpaceName is null) RequireSpace(data, target);
                notes = notes.Select(note => note.SpaceId == id
                    ? note with { SpaceId = target, UpdatedAt = NextEditTime(note.UpdatedAt) }
                    : note).ToArray();
            }

            // Commit the source removal, optional new space and all note changes together.
            Save(new NotesFile(spaces, notes));
            return GetSnapshot();
        }
    }

    public NoteItem AddNote(Guid spaceId, string text, DateTimeOffset? scheduledAt, DateTimeOffset? reminderAt,
        bool reminderMuted = false)
    {
        text = ValidateText(text, MaxNoteTextLength, nameof(text));
        lock (_gate)
        {
            var data = Data;
            RequireSpace(data, spaceId);
            var now = DateTimeOffset.UtcNow;
            var note = new NoteItem(Guid.NewGuid(), spaceId, text, scheduledAt, reminderAt, false, now, now, null,
                reminderAt.HasValue && reminderMuted);
            Save(data with { Notes = [.. data.Notes, note] });
            return note;
        }
    }

    public NoteItem UpdateNote(Guid id, Guid spaceId, string text, DateTimeOffset? scheduledAt,
        DateTimeOffset? reminderAt, DateTimeOffset? expectedUpdatedAt = null, bool? reminderMuted = null)
    {
        text = ValidateText(text, MaxNoteTextLength, nameof(text));
        lock (_gate)
        {
            var data = Data;
            RequireSpace(data, spaceId);
            var index = NoteIndex(data, id);
            var current = data.Notes[index];
            if (expectedUpdatedAt is { } expected && current.UpdatedAt != expected)
                throw new InvalidOperationException("This note changed. Reload it and try again.");

            var note = current with
            {
                SpaceId = spaceId,
                Text = text,
                ScheduledAt = scheduledAt,
                ReminderAt = reminderAt,
                ReminderMuted = reminderAt.HasValue && (reminderMuted ?? (current.ReminderAt == reminderAt && current.ReminderMuted)),
                UpdatedAt = NextEditTime(current.UpdatedAt),
                ReminderDeliveredAt = current.ReminderAt == reminderAt ? current.ReminderDeliveredAt : null
            };
            SaveNote(data, index, note);
            return note;
        }
    }

    public NoteItem SetNoteState(Guid id, DateTimeOffset expectedUpdatedAt, bool? isRead, bool? reminderMuted)
    {
        lock (_gate)
        {
            var data = Data;
            var index = NoteIndex(data, id);
            var current = data.Notes[index];
            if (current.UpdatedAt != expectedUpdatedAt)
                throw new InvalidOperationException("This note changed. Reload it and try again.");
            if (isRead is null && reminderMuted is null)
                throw new ArgumentException("Specify a read or notification state.");
            if (reminderMuted.HasValue && (current.ReminderAt is null || current.ReminderDeliveredAt.HasValue))
                throw new InvalidOperationException("Schedule a new reminder.");
            var note = current with
            {
                IsRead = isRead ?? current.IsRead,
                ReminderMuted = reminderMuted ?? current.ReminderMuted
            };
            if (current == note)
                return current;

            note = note with { UpdatedAt = NextEditTime(current.UpdatedAt) };
            SaveNote(data, index, note);
            return note;
        }
    }

    public void DeleteNote(Guid id, DateTimeOffset expectedUpdatedAt)
    {
        lock (_gate)
        {
            var data = Data;
            if (data.Notes[NoteIndex(data, id)].UpdatedAt != expectedUpdatedAt)
                throw new InvalidOperationException("This note changed. Reload it and try again.");
            Save(data with { Notes = data.Notes.Where(note => note.Id != id).ToArray() });
        }
    }

    public IReadOnlyList<NoteItem> GetDueReminders(DateTimeOffset now)
    {
        lock (_gate)
        {
            return Data.Notes.Where(note => IsDue(note, now))
                .OrderBy(note => note.ReminderAt)
                .ThenBy(note => note.CreatedAt)
                .ToArray();
        }
    }

    public bool TryMarkReminderDelivered(Guid noteId, DateTimeOffset expectedReminderAt, DateTimeOffset now)
    {
        lock (_gate)
        {
            var data = Data;
            var index = Array.FindIndex(data.Notes, note => note.Id == noteId);
            if (index < 0)
                return false;

            var note = data.Notes[index];
            if (note.ReminderAt != expectedReminderAt || !IsDue(note, now))
                return false;

            SaveNote(data, index, note with { ReminderDeliveredAt = now });
            return true;
        }
    }

    private static bool IsDue(NoteItem note, DateTimeOffset now) =>
        !note.ReminderMuted && note.ReminderDeliveredAt is null && note.ReminderAt <= now;

    private static DateTimeOffset NextEditTime(DateTimeOffset previous)
    {
        // Editors compare this value as a revision even when two edits land on the same clock tick.
        var now = DateTimeOffset.UtcNow;
        return now > previous ? now : previous.AddTicks(1);
    }

    private static int NoteIndex(NotesFile data, Guid id)
    {
        var index = Array.FindIndex(data.Notes, note => note.Id == id);
        if (index < 0)
            throw new KeyNotFoundException("This note was deleted.");
        return index;
    }

    private static void RequireSpace(NotesFile data, Guid id)
    {
        if (!data.Spaces.Any(space => space.Id == id))
            throw new KeyNotFoundException("This space was deleted.");
    }

    private static void CheckSpaceName(NotesFile data, string name, Guid? except = null)
    {
        if (data.Spaces.Any(space => space.Id != except && string.Equals(space.Name, name, StringComparison.OrdinalIgnoreCase)))
            throw new ArgumentException("A space already uses that name.", nameof(name));
    }

    private static string ValidateText(string input, int maxLength, string parameter)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(input, parameter);
        var value = input.Trim();
        if (value.Length > maxLength)
            throw new ArgumentException($"Use at most {maxLength} characters.", parameter);
        return value;
    }

    private NotesFile Read()
    {
        try
        {
            using var stream = File.OpenRead(_path);
            var data = JsonSerializer.Deserialize(stream, NotesJsonContext.Default.NotesFile);
            Validate(data);
            for (var i = 0; i < data.Notes.Length; i++)
            {
                if (data.Notes[i] is { Completed: true } old)
                    data.Notes[i] = old with { Completed = false, IsRead = true, ReminderMuted = old.ReminderAt.HasValue };
            }
            return data;
        }
        catch (Exception ex) when (ex is FileNotFoundException or DirectoryNotFoundException)
        {
            return new NotesFile([], []);
        }
        catch (JsonException ex)
        {
            // Keep the original file in place when it cannot be read.
            throw new IOException("Could not read the notes file.", ex);
        }
    }

    internal static void Validate([System.Diagnostics.CodeAnalysis.NotNull] NotesFile? data)
    {
        if (data is null || data.Spaces is null || data.Notes is null
            || !HasValidSpaces(data.Spaces, out var spaceIds) || !HasValidNotes(data.Notes, spaceIds))
            throw new JsonException("Invalid notes data.");
    }

    internal void Import(NotesFile data)
    {
        Validate(data);
        lock (_gate) Save(data);
    }

    private static bool HasValidSpaces(NoteSpace[] spaces, out HashSet<Guid> spaceIds)
    {
        spaceIds = [];
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var space in spaces)
        {
            if (space is null || string.IsNullOrWhiteSpace(space.Name) || space.Id == Guid.Empty
                || !spaceIds.Add(space.Id) || !names.Add(space.Name))
            {
                return false;
            }
        }

        return true;
    }

    private static bool HasValidNotes(NoteItem[] notes, HashSet<Guid> spaceIds)
    {
        var ids = new HashSet<Guid>();
        foreach (var note in notes)
        {
            if (note is null || string.IsNullOrWhiteSpace(note.Text) || note.Id == Guid.Empty
                || !ids.Add(note.Id) || !spaceIds.Contains(note.SpaceId))
            {
                return false;
            }
        }

        return true;
    }

    private void SaveNote(NotesFile data, int index, NoteItem note)
    {
        var notes = (NoteItem[])data.Notes.Clone();
        notes[index] = note;
        Save(data with { Notes = notes });
    }

    private void Save(NotesFile data)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        var temporary = _path + ".tmp";
        using (var stream = File.Create(temporary))
        {
            JsonSerializer.Serialize(stream, data, NotesJsonContext.Default.NotesFile);
            stream.Flush(flushToDisk: true);
        }
        File.Move(temporary, _path, overwrite: true);
        _data = data;
        _revision = Guid.NewGuid();
    }
}
