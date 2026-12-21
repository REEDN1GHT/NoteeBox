using NoteeBox.Desktop.Data;
using NoteeBox.Desktop.Sync;

static class SyncScenarios
{
    static void Check(bool ok, string description)
    {
        if (!ok) throw new Exception(description);
        Console.WriteLine("OK " + description);
    }

    sealed class Pc(DirectoryInfo temp, Cloud cloud, string name)
    {
        public readonly NotesStore Notes = new(Path.Combine(temp.FullName, name));
        public readonly BoardStore Boards = new(Path.Combine(temp.FullName, name));
        public BackupService Local => new(Notes, Boards);
        public string Config => Path.Combine(temp.FullName, name + "-config");
        public SyncEngine Engine => new(Local, cloud, Path.Combine(Config, "sync-" +
            Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(cloud.Account))) + ".json"));
        public NoteItem Find(Guid id) => Notes.GetSnapshot().Notes.Single(n => n.Id == id);
        public void Edit(Guid id, string text)
        {
            var n = Find(id);
            Notes.UpdateNote(id, n.SpaceId, text, n.ScheduledAt, n.ReminderAt, n.UpdatedAt);
        }
    }

    sealed class Cloud : ISyncStorage
    {
        internal readonly Dictionary<string,(int Version, byte[] Data)> Files = [];
        internal string Account = "our-account";
        internal bool Offline;
        internal Action? DuringPut;
        internal int Gets;
        public Task<string> AccountAsync(CancellationToken ct) => Task.FromResult(Account);
        public Task<List<SyncFile>> ChangesAsync(CancellationToken ct)
        {
            if (Offline) throw new HttpRequestException();
            return Task.FromResult(Files.Select(f => new SyncFile(f.Key, f.Value.Version.ToString(),
                new(f.Key, DateTimeOffset.UtcNow, f.Value.Data.Length))).ToList());
        }
        public Task PutAsync(string name, string? id, byte[] data, CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            if ((id != null) != Files.ContainsKey(name)) throw new Exception("Incorrect create/update");
            Files[name] = (Files.GetValueOrDefault(name).Version + 1, data);
            DuringPut?.Invoke();
            return Task.CompletedTask;
        }
        public Task<byte[]> DownloadAsync(BackupEntry item, CancellationToken ct)
        {
            Gets++;
            return Task.FromResult(Files[item.Id].Data);
        }
    }

    public static async Task RunAsync(DirectoryInfo temp, CancellationToken ct)
    {
        var cloud = new Cloud();
        var a = new Pc(temp, cloud, "pc-a");
        var b = new Pc(temp, cloud, "pc-b");
        var engine = a.Engine;
        var peer = b.Engine;
        var home = a.Notes.AddSpace("Home");
        var note = a.Notes.AddNote(home.Id, "One", null, DateTimeOffset.UtcNow.AddDays(1));
        var board = a.Boards.Create(new("Board", null, null));
        Check((await engine.RunAsync(ct)).Uploads == 2, "independent note and board partitions");
        Check((await peer.RunAsync(ct)).Applied && b.Find(note.Id) == note && b.Boards.Get(board.Id).Name == "Board",
            "pull notes, reminder and boards on a second PC");
        var count = cloud.Gets;
        Check((await peer.RunAsync(ct)).Uploads == 0 && cloud.Gets == count, "idle sync transfers no content");
        b.Edit(note.Id, "From B");
        a.Notes.RenameSpace(home.Id, "Renamed");
        Check((await peer.RunAsync(ct)).Uploads == 1, "note change skips board upload");
        await engine.RunAsync(ct);
        await peer.RunAsync(ct);
        Check(a.Find(note.Id).Text == "From B" && b.Notes.GetSnapshot().Spaces.Single().Name == "Renamed",
            "edits to separate objects merge");
        b.Boards.UpdateDetails(board.Id, new("Next", null, 1));
        await peer.RunAsync(ct);
        await engine.RunAsync(ct);
        Check(a.Boards.Get(board.Id).Name == "Next" && a.Boards.Get(board.Id).Revision == 2, "board revision bumped");
        a.Edit(note.Id, "offline A");
        b.Edit(note.Id, "offline B");
        cloud.Offline = true;
        try { await engine.RunAsync(ct); throw new Exception("offline push succeeded"); } catch (HttpRequestException) { }
        cloud.Offline = false;
        await engine.RunAsync(ct);
        Check((await peer.RunAsync(ct)).Copies == 1, "concurrent edits kept as separate versions");
        await engine.RunAsync(ct);
        var values = a.Notes.GetSnapshot().Notes;
        Check(values.Count == 2 && values.Any(n => n.Text == "offline A") && values.Any(n => n.Text == "offline B")
            && values.Count(n => n.ReminderMuted) == 1 && (await b.Engine.RunAsync(ct)).Uploads == 0,
            "conflicts converge after restart without duplicate reminders");
        b.Notes.DeleteNote(note.Id, b.Find(note.Id).UpdatedAt);
        b.Boards.Delete(board.Id, b.Boards.Get(board.Id).Revision);
        await peer.RunAsync(ct);
        await engine.RunAsync(ct);
        var c = new Pc(temp, cloud, "pc-c");
        await c.Engine.RunAsync(ct);
        Check(a.Notes.GetSnapshot().Notes.Single().Id != note.Id && c.Boards.List().Length == 0
            && c.Notes.GetSnapshot().Notes.Count == 1, "deletions propagate and are not revived on a new PC");
        var remaining = a.Notes.GetSnapshot().Notes.Single();
        a.Edit(remaining.Id, "before upload");
        cloud.DuringPut = () => a.Edit(remaining.Id, "during upload");
        try { await engine.RunAsync(ct); throw new Exception("missed concurrent local edit"); }
        catch (DriveError e) when (e.Key == "busy") { }
        cloud.DuringPut = null;
        await engine.RunAsync(ct);
        await peer.RunAsync(ct);
        Check(b.Find(remaining.Id).Text == "during upload", "edits during upload retry safely");
        var files = cloud.Files.ToArray();
        cloud.Files.Clear();
        try { await engine.RunAsync(ct); throw new Exception("accepted missing cloud state"); }
        catch (DriveError e) when (e.Key == "incomplete") { }
        Check(a.Find(remaining.Id).Text == "during upload", "missing cloud state cannot delete local data");
        foreach (var pair in files) cloud.Files.Add(pair.Key, pair.Value);
        using var sync = new DriveSync(c.Local, c.Config, cloud);
        Check(!sync.Status.Enabled, "background sync opt-in");
        await sync.RunAsync(true, ct);
        Check(sync.Status.Enabled && sync.Status.Error == null, "enable sync");
        using (var worker = new DriveSync(c.Local, c.Config, cloud))
        {
            var arrived = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            worker.Received += () => arrived.TrySetResult();
            a.Edit(remaining.Id, "after restart");
            await engine.RunAsync(ct);
            worker.Start();
            await arrived.Task.WaitAsync(TimeSpan.FromSeconds(10), ct);
            Check(c.Find(remaining.Id).Text == "after restart", "background pull after app restart");
            var outgoing = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            cloud.DuringPut = () => outgoing.TrySetResult();
            c.Edit(remaining.Id, "automatic push");
            await outgoing.Task.WaitAsync(TimeSpan.FromSeconds(10), ct);
            cloud.DuringPut = null;
            await engine.RunAsync(ct);
            Check(a.Find(remaining.Id).Text == "automatic push", "background push without manual sync");
        }
        cloud.Account = "other-account";
        using var restarted = new DriveSync(c.Local, c.Config, cloud);
        Check(restarted.Status.Enabled, "persistent enable flag");
        await restarted.RunAsync(false, ct);
        Check(restarted.Status.Error == "differentAccount", "block silent Google account switch");
        await restarted.DisableAsync();
        Check(!restarted.Status.Enabled, "pause");

        var clash = a.Boards.Create(new("Parallel", null, null));
        await engine.RunAsync(ct);
        await peer.RunAsync(ct);
        a.Boards.UpdateDetails(clash.Id, new("Branch A", null, 1));
        b.Boards.UpdateDetails(clash.Id, new("Branch B", null, 1));
        await peer.RunAsync(ct);
        await engine.RunAsync(ct);
        await peer.RunAsync(ct);
        var names = b.Boards.List().Select(x => x.Name!).ToList();
        Check(names.Count == 2 && names.Any(x => x.StartsWith("Branch A")) &&
            names.Any(x => x.StartsWith("Branch B")) && (await engine.RunAsync(ct)).Uploads == 0,
            "concurrent board changes converge to two accessible boards");
        var other = b.Notes.AddSpace("Other");
        b.Notes.DeleteSpace(home.Id, b.Notes.GetSnapshot().Revision, false, other.Id, null);
        await peer.RunAsync(ct);
        await engine.RunAsync(ct);
        Check(a.Notes.GetSnapshot().Spaces.Single().Id == other.Id && a.Find(remaining.Id).SpaceId == other.Id,
            "space deletion and note move sync together");
    }
}
