using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace NoteeBox.Desktop.Sync;

internal sealed record BackupEntry(string Id, DateTimeOffset Modified, long Size)
{
    internal static string NewName() => $"NoteeBox-{DateTime.UtcNow:yyyyMMdd-HHmmss}-{Guid.NewGuid():N}.nbox";
    internal static bool Matches(string name) =>
        name.StartsWith("NoteeBox-", StringComparison.Ordinal) && name.EndsWith(".nbox", StringComparison.Ordinal);
    public override string ToString() => $"{Modified.LocalDateTime:g}   ·   {Math.Max(1, (Size + 1023) / 1024):N0} KB";
}

internal interface IBackupStorage
{
    Task<List<BackupEntry>> ListAsync(CancellationToken ct);
    Task UploadAsync(byte[] data, CancellationToken ct);
    Task<byte[]> DownloadAsync(BackupEntry item, CancellationToken ct);
}

internal sealed class FolderStorage(string folder) : IBackupStorage
{
    public Task<List<BackupEntry>> ListAsync(CancellationToken ct)
    {
        var entries = new List<BackupEntry>();
        foreach (var file in new DirectoryInfo(folder).EnumerateFiles("NoteeBox-*.nbox"))
        {
            ct.ThrowIfCancellationRequested();
            entries.Add(new(file.Name, file.LastWriteTimeUtc, file.Length));
        }
        return Task.FromResult(entries);
    }

    public async Task UploadAsync(byte[] data, CancellationToken ct)
    {
        var target = Path.Combine(folder, BackupEntry.NewName());
        var temp = target + ".partial";
        try
        {
            await File.WriteAllBytesAsync(temp, data, ct);
            File.Move(temp, target);
        }
        finally { File.Delete(temp); }
    }

    public async Task<byte[]> DownloadAsync(BackupEntry item, CancellationToken ct)
    {
        if (!BackupEntry.Matches(item.Id) || item.Id != Path.GetFileName(item.Id))
            throw new InvalidDataException();
        await using var stream = File.OpenRead(Path.Combine(folder, item.Id));
        if (stream.Length is <= 0 or > BackupCodec.MaxBytes || stream.Length != item.Size)
            throw new InvalidDataException();
        var bytes = new byte[item.Size];
        await stream.ReadExactlyAsync(bytes, ct);
        return bytes;
    }
}

internal sealed class DriveStorage(HttpClient http, Func<CancellationToken, Task<string>> getToken) : IBackupStorage, ISyncStorage
{
    private const string Files = "https://www.googleapis.com/drive/v3/files";
    private const string Upload = "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable";
    private static HttpRequestMessage Request(HttpMethod method, string uri, string token) =>
        new(method, uri) { Headers = { Authorization = new AuthenticationHeaderValue("Bearer", token) } };

    public async Task<string> AccountAsync(CancellationToken ct)
    {
        using var request = Request(HttpMethod.Get, "https://www.googleapis.com/drive/v3/about?fields=user(permissionId)",
            await getToken(ct));
        using var response = await http.SendAsync(request, ct);
        await DriveError.CheckAsync(response, ct);
        using var json = JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
        var id = json.RootElement.GetProperty("user").GetProperty("permissionId").GetString();
        return !string.IsNullOrWhiteSpace(id) ? id : throw new InvalidDataException();
    }

    public async Task<List<BackupEntry>> ListAsync(CancellationToken ct) =>
        (await FilesAsync("NoteeBox-", ct)).Where(f => BackupEntry.Matches(f.Name)).Select(f => f.File).ToList();

    public Task<List<SyncFile>> ChangesAsync(CancellationToken ct) => FilesAsync("nbx1-", ct);

    private async Task<List<SyncFile>> FilesAsync(string prefix, CancellationToken ct)
    {
        var query = $"trashed = false and name contains '{prefix}'";
        var url = Files + "?spaces=appDataFolder&fields=nextPageToken,incompleteSearch,files(id,name,version,modifiedTime,size)&q=" +
            Uri.EscapeDataString(query) + "&pageSize=1000";
        var token = await getToken(ct);
        var entries = new List<SyncFile>();
        string? page = null;
        do
        {
            using var request = Request(HttpMethod.Get, url +
                (page is null ? "" : "&pageToken=" + Uri.EscapeDataString(page)), token);
            using var response = await http.SendAsync(request, ct);
            await DriveError.CheckAsync(response, ct);
            using var json = JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
            var root = json.RootElement;
            if (root.TryGetProperty("incompleteSearch", out var incomplete) && incomplete.GetBoolean())
                throw new DriveError("incomplete");
            foreach (var file in root.GetProperty("files").EnumerateArray())
            {
                var name = file.GetProperty("name").GetString()!;
                if (!name.StartsWith(prefix, StringComparison.Ordinal)) continue;
                if (!file.TryGetProperty("size", out var size) || !long.TryParse(size.GetString(), out var length))
                    throw new InvalidDataException();
                var modified = file.GetProperty("modifiedTime").GetDateTimeOffset();
                var version = file.TryGetProperty("version", out var v) ? v.GetString()! : modified.UtcTicks.ToString();
                entries.Add(new(name, version, new(file.GetProperty("id").GetString()!, modified, length)));
            }
            page = root.TryGetProperty("nextPageToken", out var next) ? next.GetString() : null;
        } while (!string.IsNullOrEmpty(page));
        return entries;
    }

    public Task UploadAsync(byte[] data, CancellationToken ct) => PutAsync(BackupEntry.NewName(), null, data, ct);

    public async Task PutAsync(string name, string? id, byte[] data, CancellationToken ct)
    {
        var token = await getToken(ct);
        var upload = id is null ? Upload : Upload.Replace("/files?", "/files/" + Uri.EscapeDataString(id) + "?");
        using var request = Request(id is null ? HttpMethod.Post : HttpMethod.Patch, upload, token);
        request.Content = id is null ? JsonContent.Create(new { name, parents = new[] { "appDataFolder" } })
            : JsonContent.Create(new { name });
        request.Headers.Add("X-Upload-Content-Type", "application/octet-stream");
        request.Headers.Add("X-Upload-Content-Length", data.Length.ToString(System.Globalization.CultureInfo.InvariantCulture));
        using var session = await http.SendAsync(request, ct);
        await DriveError.CheckAsync(session, ct);
        var uri = session.Headers.Location;
        if (uri is not { IsAbsoluteUri: true, Scheme: "https", Host: "www.googleapis.com", IsDefaultPort: true })
            throw new InvalidDataException();
        using var put = Request(HttpMethod.Put, uri.AbsoluteUri, token);
        put.Content = new ByteArrayContent(data);
        put.Content.Headers.ContentType = new("application/octet-stream");
        using var response = await http.SendAsync(put, ct);
        await DriveError.CheckAsync(response, ct);
    }

    public async Task<byte[]> DownloadAsync(BackupEntry item, CancellationToken ct)
    {
        if (item.Size is <= 0 or > BackupCodec.MaxBytes) throw new InvalidDataException();
        using var request = Request(HttpMethod.Get, Files + "/" + Uri.EscapeDataString(item.Id) + "?alt=media", await getToken(ct));
        using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        await DriveError.CheckAsync(response, ct);
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        var bytes = new byte[item.Size];
        await stream.ReadExactlyAsync(bytes, ct);
        if (await stream.ReadAsync(new byte[1], ct) != 0) throw new InvalidDataException();
        return bytes;
    }
}
