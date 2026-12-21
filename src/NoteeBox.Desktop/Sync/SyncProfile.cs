using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Sync;

internal readonly record struct ProfileVersion(Guid Notes, long Boards);

internal sealed partial class BackupService
{
    internal ProfileVersion Version
    {
        get
        {
            lock (notes.SyncRoot)
            lock (boards.SyncRoot) return new(notes.GetSnapshot().Revision, boards.Generation);
        }
    }

    internal (ProfileVersion Version, Dictionary<string, SyncValue> Values) ReadSync(SyncCheckpoint previous)
    {
        lock (notes.SyncRoot)
        lock (boards.SyncRoot)
        {
            if ((!notes.FileExists && previous.Seen.Any(p => p.Key[0] != 'b' && p.Value.Digest is not null))
                || (!boards.DirectoryExists && previous.Seen.Any(p => p.Key[0] == 'b' && p.Value.Digest is not null)))
                throw new DriveError("incomplete");
            return (Version, SyncValue.Flatten(Capture()));
        }
    }

    internal static NotesFile CheckedNotes(SyncResult plan)
    {
        var file = new NotesFile(plan.Items.Values.Select(e => e.Value?.Space).OfType<NoteSpace>().ToArray(),
            plan.Items.Values.Select(e => e.Value?.Note).OfType<NoteItem>().ToArray());
        NotesStore.Validate(file);
        return file;
    }

    internal ProfileVersion ApplySync(ProfileVersion expected, Dictionary<string, SyncValue> local, SyncResult plan,
        NotesFile next, SyncCheckpoint checkpoint, out bool changed)
    {
        lock (notes.SyncRoot)
        lock (boards.SyncRoot)
        {
            if (Version != expected) throw new DriveError("busy");
            changed = false;
            var notesChanged = false;
            foreach (var (key, edit) in plan.Items)
            {
                if (SyncValue.Digest(local.GetValueOrDefault(key)) == checkpoint.Seen[key].Digest) continue;
                if (key[0] != 'b') { notesChanged = true; continue; }

                var id = key[1..];
                if (!local.ContainsKey(key))
                    boards.AddRestored(id, edit.Value!.Board! with { Revision = 1 });
                else
                {
                    var revision = boards.Get(id).Revision;
                    if (edit.Value is null) boards.Delete(id, revision);
                    else boards.ReplaceSynced(id, edit.Value.Board!, revision);
                }
                changed = true;
            }
            if (notesChanged)
            {
                notes.Import(next);
                changed = true;
            }
            return Version;
        }
    }
}
