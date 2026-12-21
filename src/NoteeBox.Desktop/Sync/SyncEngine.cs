using System.IO.Compression;
using System.Text.Json;

namespace NoteeBox.Desktop.Sync;

internal sealed record SyncFile(string Name, string Version, BackupEntry File);
internal interface ISyncStorage
{
    Task<string> AccountAsync(CancellationToken ct);
    Task<List<SyncFile>> ChangesAsync(CancellationToken ct);
    Task PutAsync(string name, string? id, byte[] data, CancellationToken ct);
    Task<byte[]> DownloadAsync(BackupEntry item, CancellationToken ct);
}

internal sealed record SyncDocument(int Format, string Actor, string Partition, Dictionary<string, SyncEdit> Items)
{
    internal string FileName() => $"nbx1-{Actor}-{Partition}.json.gz";

    internal byte[] Pack()
    {
        var raw = JsonSerializer.SerializeToUtf8Bytes(this, SyncValue.Json);
        if (raw.Length > BackupCodec.MaxBytes * 2) throw new InvalidDataException();
        using var buffer = new MemoryStream();
        using (var zip = new GZipStream(buffer, CompressionLevel.Fastest, true)) zip.Write(raw);
        if (buffer.Length > BackupCodec.MaxBytes) throw new InvalidDataException();
        return buffer.ToArray();
    }

    internal static SyncDocument Read(string name, byte[] data)
    {
        using var zip = new GZipStream(new MemoryStream(data), CompressionMode.Decompress);
        using var stream = new MemoryStream();
        var chunk = new byte[81920];
        int count;
        while ((count = zip.Read(chunk)) > 0)
        {
            if (stream.Length + count > BackupCodec.MaxBytes * 2) throw new InvalidDataException();
            stream.Write(chunk, 0, count);
        }
        stream.Position = 0;
        var document = JsonSerializer.Deserialize<SyncDocument>(stream, SyncValue.Json);
        if (document is not { Format: 1, Items.Count: > 0 } || !SyncMerge.ValidId(document.Actor)
            || document.FileName() != name) throw new InvalidDataException();
        foreach (var (key, edit) in document.Items)
        {
            SyncMerge.Validate(key, edit);
            if (SyncMerge.Partition(key) != document.Partition) throw new InvalidDataException();
        }
        return document;
    }
}

internal sealed record SyncPass(bool Applied, int Copies, int Uploads);

internal sealed class SyncEngine(BackupService local, ISyncStorage storage, string statePath)
{
    private readonly Dictionary<string, (string Version, SyncDocument Document)> _cache = [];
    private ProfileVersion? _clean;
    internal ProfileVersion? CleanVersion => _clean;
    private SyncCheckpoint? _state;

    private SyncCheckpoint Load()
    {
        if (!File.Exists(statePath)) return SyncCheckpoint.Empty();
        var state = JsonSerializer.Deserialize<SyncCheckpoint>(File.ReadAllBytes(statePath), SyncValue.Json);
        return state is { Seen: not null } && SyncMerge.ValidId(state.Actor) ? state : throw new InvalidDataException();
    }

    internal static void Save(string path, byte[] data)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var tmp = path + ".tmp";
        try
        {
            using (var file = File.Create(tmp)) { file.Write(data); file.Flush(true); }
            File.Move(tmp, path, true);
        }
        finally { File.Delete(tmp); }
    }

    internal async Task<SyncPass> RunAsync(CancellationToken ct)
    {
        var checkpoint = _state ??= Load();
        var files = await storage.ChangesAsync(ct);
        bool changed = files.Count != _cache.Count;
        if (changed) _clean = null;
        var active = files.Select(f => f.File.Id).ToHashSet();
        foreach (var id in _cache.Keys.Where(id => !active.Contains(id)).ToArray()) _cache.Remove(id);
        foreach (var file in files)
        {
            if (_cache.TryGetValue(file.File.Id, out var cached) && cached.Version == file.Version) continue;
            changed = true;
            _clean = null;
            var bytes = await storage.DownloadAsync(file.File, ct);
            _cache[file.File.Id] = (file.Version, SyncDocument.Read(file.Name, bytes));
        }
        if (!changed && _clean == local.Version) return new(false, 0, 0);
        _clean = null;

        var (version, values) = local.ReadSync(checkpoint);
        if (!File.Exists(statePath))
            Save(statePath, JsonSerializer.SerializeToUtf8Bytes(checkpoint, SyncValue.Json));
        var result = SyncMerge.Combine(checkpoint, values, _cache.Values.Select(f => f.Document.Items));
        var notes = BackupService.CheckedNotes(result);
        var next = result.Checkpoint(checkpoint.Actor);
        var documents = result.Items.GroupBy(p => SyncMerge.Partition(p.Key))
            .Where(g => result.Dirty.Contains(g.Key))
            .Select(g => new SyncDocument(1, checkpoint.Actor, g.Key, g.ToDictionary()))
            .OrderBy(d => files.Any(f => f.Name == d.FileName())).ToList();
        foreach (var doc in documents)
        {
            if (local.Version != version) throw new DriveError("busy");
            var name = doc.FileName();
            var existing = files.FirstOrDefault(f => f.Name == name);
            await storage.PutAsync(name, existing?.File.Id, doc.Pack(), ct);
        }

        ct.ThrowIfCancellationRequested();
        var applied = local.ApplySync(version, values, result, notes, next, out var updated);
        Save(statePath, JsonSerializer.SerializeToUtf8Bytes(next, SyncValue.Json));
        _state = next;
        _clean = applied;
        return new(updated, result.Copies, documents.Count);
    }
}
