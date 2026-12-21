using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Sync;

// One vector clock per note, space or board. No server time or device clock ordering.
internal sealed record SyncValue(NoteSpace? Space = null, NoteItem? Note = null, BoardSnapshot? Board = null)
{
    internal static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    internal static string? Digest(SyncValue? value) => value is null ? null :
        Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(value, Json)));

    internal static Dictionary<string, SyncValue> Flatten(ProfileBackup profile)
    {
        var items = new Dictionary<string, SyncValue>();
        foreach (var space in profile.Data.Spaces) items.Add($"s{space.Id:N}", new(Space: space));
        foreach (var note in profile.Data.Notes) items.Add($"n{note.Id:N}", new(Note: note));
        foreach (var (id, board) in profile.Boards) items.Add("b" + id, new(Board: board with { Revision = 0 }));
        return items;
    }
}

internal sealed record SyncEdit(string Tag, Dictionary<string, long> Clock, SyncValue? Value);
internal sealed record SyncSeen(string? Digest, Dictionary<string, long> Clock);
internal sealed record SyncCheckpoint(string Actor, Dictionary<string, SyncSeen> Seen)
{
    internal static SyncCheckpoint Empty() => new(Guid.NewGuid().ToString("N"), []);
}
internal sealed record SyncResult(Dictionary<string, SyncEdit> Items, HashSet<string> Dirty, int Copies)
{
    internal SyncCheckpoint Checkpoint(string actor) => new(actor, Items.ToDictionary(
        p => p.Key, p => new SyncSeen(SyncValue.Digest(p.Value.Value), p.Value.Clock)));
}

internal static class SyncMerge
{
    internal static bool ValidId(string? id) => Guid.TryParseExact(id, "N", out var guid)
        && guid != Guid.Empty && guid.ToString("N") == id;

    internal static string Partition(string key) => key[0] == 'b' ? key : "notes";

    internal static void Validate(string key, SyncEdit edit)
    {
        if (key.Length < 2 || !ValidId(edit.Tag) || edit.Clock is not { Count: > 0 and <= 4096 } ||
            edit.Clock.Any(p => !ValidId(p.Key) || p.Value is <= 0 or >= 9_007_199_254_740_991L))
            throw new InvalidDataException();
        var value = edit.Value;
        var id = key[1..];
        switch (key[0])
        {
            case 's' when ValidId(id) && (value is null || value is { Space: { } s, Note: null, Board: null }
                && s.Id.ToString("N") == id && !string.IsNullOrWhiteSpace(s.Name)):
            case 'n' when ValidId(id) && (value is null || value is { Space: null, Note: { Completed: false } n, Board: null }
                && n.Id.ToString("N") == id && n.SpaceId != Guid.Empty && !string.IsNullOrWhiteSpace(n.Text)):
                break;
            case 'b' when BoardStore.ValidBoardId(id) && (value is null ||
                value is { Space: null, Note: null, Board: { Revision: 0 } }):
                if (value is not null) BoardStore.ValidateSnapshot(id, value.Board);
                break;
            default: throw new InvalidDataException();
        }
    }

    private static bool Covers(Dictionary<string,long> a, Dictionary<string,long> b) =>
        b.All(p => a.GetValueOrDefault(p.Key) >= p.Value);

    private static Dictionary<string,long> Join(IEnumerable<SyncEdit> edits)
    {
        var joined = new Dictionary<string,long>();
        foreach (var edit in edits)
            foreach (var (device, counter) in edit.Clock)
                joined[device] = Math.Max(counter, joined.GetValueOrDefault(device));
        return joined;
    }

    internal static SyncResult Combine(SyncCheckpoint previous, Dictionary<string, SyncValue> local,
        IEnumerable<Dictionary<string, SyncEdit>> peers)
    {
        var groups = new Dictionary<string, List<SyncEdit>>();
        foreach (var peer in peers)
            foreach (var (key, edit) in peer)
            {
                if (!groups.TryGetValue(key, out var changes)) groups[key] = changes = [];
                changes.Add(edit);
            }
        var result = new Dictionary<string, SyncEdit>();
        var dirty = new HashSet<string>();
        var copies = new Dictionary<string, SyncEdit>();
        var actor = previous.Actor;

        SyncEdit Change(string key, Dictionary<string,long> basis, SyncValue? value)
        {
            var clock = new Dictionary<string,long>(basis);
            clock[actor] = checked(clock.GetValueOrDefault(actor) + 1);
            dirty.Add(Partition(key));
            return new(Guid.NewGuid().ToString("N"), clock, value);
        }

        foreach (var key in local.Keys.Union(groups.Keys).Union(previous.Seen.Keys))
        {
            var remote = groups.GetValueOrDefault(key) ?? [];
            var seen = previous.Seen.GetValueOrDefault(key);
            var current = local.GetValueOrDefault(key);
            var digest = SyncValue.Digest(current);
            var known = Join(remote);
            // Never interpret a missing page, a stale listing or remote data loss as a deletion.
            if (seen is not null && !Covers(known, seen.Clock)) throw new DriveError("incomplete");
            var heads = remote.Where(a => !remote.Any(b => Covers(b.Clock, a.Clock) &&
                !Covers(a.Clock, b.Clock))).ToList();
            if (digest != seen?.Digest && !heads.Any(e => SyncValue.Digest(e.Value) == digest))
            {
                var basis = seen is null ? new Dictionary<string,long>() : new(seen.Clock);
                // A previous upload may have succeeded before we saved the local checkpoint.
                if (known.TryGetValue(actor, out var mine)) basis[actor] = mine;
                var edit = Change(key, basis, current);
                heads.RemoveAll(head => Covers(edit.Clock, head.Clock));
                heads.Add(edit);
            }
            if (heads.Count == 0) continue;

            var distinct = heads.OrderByDescending(e => e.Value?.Note?.ReminderDeliveredAt is not null)
                .ThenBy(e => e.Tag, StringComparer.Ordinal)
                .DistinctBy(e => SyncValue.Digest(e.Value)).ToList();
            var winner = distinct.FirstOrDefault(e => e.Value != null) ?? distinct[0];
            var joined = Join(heads);
            if (heads.Any(h => !Covers(h.Clock, joined)) || distinct.Count > 1)
                dirty.Add(Partition(key));
            result.Add(key, winner with { Clock = joined });

            foreach (var alt in distinct.Where(e => e.Value != null && e != winner))
            {
                // Both peers generate the same conflict copy ID. Never double-fire a reminder.
                var id = Guid.ParseExact(alt.Tag, "N");
                var newKey = key[0] + alt.Tag;
                if (groups.ContainsKey(newKey) || local.ContainsKey(newKey)) continue;
                if (alt.Value!.Note is { } note)
                {
                    if (winner.Value!.Note is { } other &&
                        (note with { UpdatedAt = other.UpdatedAt, ReminderDeliveredAt = other.ReminderDeliveredAt }) == other)
                        continue;
                    copies[newKey] = new(alt.Tag, joined, new(Note: note with { Id = id, ReminderMuted = true }));
                }
                else if (alt.Value.Board is { } board)
                {
                    var name = board.Name ?? board.Day ?? key[1..];
                    copies[newKey] = new(alt.Tag, joined, new(Board: board with { Name = name[..Math.Min(name.Length, 90)] + " (copy)" }));
                }
                else if (alt.Value.Space is { } space)
                    copies[newKey] = new(alt.Tag, joined, new(Space: space with { Id = id }));
                dirty.Add(Partition(newKey));
            }
        }
        foreach (var (key, edit) in copies) result.TryAdd(key, edit);

        // A newly created note may race with deletion of its space on another device.
        foreach (var note in result.Values.Select(e => e.Value?.Note).OfType<NoteItem>().ToArray())
        {
            var key = $"s{note.SpaceId:N}";
            if (!result.TryGetValue(key, out var space)) throw new InvalidDataException();
            if (space.Value is null)
                result[key] = Change(key, space.Clock, new(Space: new(note.SpaceId, "Recovered " + key[1..9])));
        }
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var key in result.Keys.Order(StringComparer.Ordinal).ToArray())
        {
            var edit = result[key];
            if (edit.Value?.Space is not { } space || names.Add(space.Name)) continue;
            var prefix = space.Name[..Math.Min(space.Name.Length, 50)];
            var i = 2;
            while (!names.Add($"{prefix} ({i})")) i++;
            result[key] = Change(key, edit.Clock, new(Space: space with { Name = $"{prefix} ({i})" }));
        }
        return new(result, dirty, copies.Count);
    }
}
