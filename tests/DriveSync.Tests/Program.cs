using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using NoteeBox.Desktop.Data;
using NoteeBox.Desktop.Sync;

static void Check(bool ok, string description)
{
    if (!ok) throw new Exception(description);
    Console.WriteLine("OK " + description);
}

static void Reject<T>(Action action) where T : Exception
{
    try { action(); }
    catch (T) { return; }
    throw new Exception($"Expected {typeof(T).Name}");
}

var temp = Directory.CreateTempSubdirectory("noteebox-drive-");
try
{
    using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
    var ct = timeout.Token;
    var a = temp.CreateSubdirectory("first").FullName;
    var b = temp.CreateSubdirectory("second").FullName;
    var folder = new FolderStorage(temp.CreateSubdirectory("folder").FullName);
    var first = new NotesStore(a);
    var boards = new BoardStore(a);
    var space = first.AddSpace("Home");
    var time = DateTimeOffset.UtcNow.AddDays(1);
    var note = first.AddNote(space.Id, "first note", time, time, true);
    var board = boards.Create(new("Roadmap", "2026-03-08", null));
    boards.Save(board.Id, new(board.Revision, [new("card", "idea", 12, 42, "yellow")], []));
    File.WriteAllText(Path.Combine(a, "settings.json"), "private settings");
    var profile = new BackupService(first, boards).Capture();
    const string password = "test passphrase";
    var bytes = BackupCodec.Encode(profile, password);
    await folder.UploadAsync(bytes, ct);
    await folder.UploadAsync(bytes, ct);
    var list = await folder.ListAsync(ct);
    Check(list.Count == 2, "immutable copies");
    var file = await folder.DownloadAsync(list[0], ct);
    Reject<AuthenticationTagMismatchException>(() => BackupCodec.Decode(file, "bad"));
    file[^1] ^= 1;
    Reject<AuthenticationTagMismatchException>(() => BackupCodec.Decode(file, password));
    file[^1] ^= 1;
    var decoded = BackupCodec.Decode(file, password);
    var second = new NotesStore(b);
    var otherBoards = new BoardStore(b);
    var target = new BackupService(second, otherBoards);
    Reject<JsonException>(() => target.Restore(decoded with { Boards = new() { ["../escape"] = decoded.Boards[board.Id] } }));
    Check(second.GetSnapshot().Notes.Count == 0, "invalid board rejected before any changes");
    Check(target.Restore(decoded) == new RestoreResult(1,1,1,0) &&
        new NotesStore(b).GetSnapshot().Notes.Single() == note &&
        new BoardStore(b).Get(board.Id).Cards.Single().Text == "idea" &&
        !File.Exists(Path.Combine(b, "settings.json")), "new PC restore with reminder, board and no settings");
    Check(target.Restore(decoded) == new RestoreResult(0,0,0,0), "idempotent restore");
    second.UpdateNote(note.Id, space.Id, "local edit", null, null, note.UpdatedAt);
    otherBoards.UpdateDetails(board.Id, new("Changed", null, otherBoards.Get(board.Id).Revision));
    Check(target.Restore(decoded) == new RestoreResult(0,0,0,2) &&
        second.GetSnapshot().Notes.Single().Text == "local edit" && otherBoards.Get(board.Id).Name == "Changed",
        "local changes retained on conflicts");
    var third = new NotesStore(Path.Combine(temp.FullName, "third"));
    var same = third.AddSpace("HOME");
    new BackupService(third, otherBoards).Restore(decoded);
    Check(third.GetSnapshot().Notes.Single().SpaceId == same.Id, "existing space mapped by name");

    var handler = new SimulatedDrive();
    using var http = new HttpClient(handler);
    if (OperatingSystem.IsWindows() || OperatingSystem.IsMacOS())
    {
        var config = temp.CreateSubdirectory("local").FullName;
        var login = new DriveLogin(config, http);
        var partial = DriveClient.Configured() ?? throw new Exception("Missing embedded client");
        partial = partial with { Secret = null };
        try
        {
            await login.ConnectAsync(partial, _ => throw new Exception("Should not launch a browser"), "Done", ct);
            throw new Exception("Missing secret was accepted");
        }
        catch (DriveError e) when (e.Key == "missingSecret") { Console.WriteLine("OK missing desktop secret detected before login"); }
        var clientDirectory = temp.CreateSubdirectory("clients").FullName;
        var clients = new LocalDriveClient(clientDirectory);
        Check(!clients.Available(partial), "unconfigured desktop client");
        clients.Save(partial with { Secret = "example-client" });
        var client = new LocalDriveClient(clientDirectory).Resolve(partial);
        if (OperatingSystem.IsMacOS()) MacKeychain.Forget(Directory.GetFiles(clientDirectory, "*.bin").Single());
        Check(partial.Id == client.Id && client.Secret == "example-client" && !client.ToString().Contains("example-client") &&
            DriveClient.FromId("https://example.org/invalid.apps.googleusercontent.com") is null &&
            !clients.Available(new("different.apps.googleusercontent.com")) &&
            !File.ReadAllText(Directory.GetFiles(clientDirectory, "*.bin").Single()).Contains("example-client"),
            "protected desktop configuration, client binding and secret redaction");
        Task? browser = null;
        async Task Browser(string url)
        {
            using var loopback = new HttpClient();
            var query = QueryHelpers.ParseQuery(new Uri(url).Query);
            Check(query["client_id"] == client.Id && !query.ContainsKey("client_secret") &&
                query["scope"] == "https://www.googleapis.com/auth/drive.appdata" &&
                query["code_challenge_method"] == "S256", "restricted scope and PKCE");
            handler.Challenge = query["code_challenge"];
            var redirect = query["redirect_uri"].ToString();
            using var wrong = await loopback.GetAsync(redirect + "?state=wrong&code=x", ct);
            Check(wrong.StatusCode == HttpStatusCode.BadRequest, "foreign callback rejected");
            using var page = await loopback.GetAsync(redirect + "?state=" + query["state"] + "&code=test", ct);
            var html = await page.Content.ReadAsStringAsync(ct);
            Check(page.Content.Headers.ContentType?.MediaType == "text/html" && html.Contains("Вход выполнен")
                && html.Contains("NoteeBox") && !html.Contains("fake-access") && !html.Contains("example-client")
                && page.Headers.Contains("Content-Security-Policy"), "local sign-in page with CSP and no credentials");
        }
        await login.ConnectAsync(client, url => browser = Browser(url), "ru", ct);
        await browser!;
        Check(await login.GetTokenAsync(ct) == "fake-access" && handler.Refreshes == 0, "reuse sign-in access token");
        var encrypted = Encoding.UTF8.GetString(File.ReadAllBytes(Path.Combine(config,"account.bin")));
        Check(login.Connected && !encrypted.Contains("fake-refresh") && !encrypted.Contains("example-client")
            && await new DriveLogin(config, http).GetTokenAsync(ct) == "fake-access", "DPAPI and refresh after restart");
        Check(handler.Refreshes == 1, "client secret sent for both grants");
        login.Forget();
        Check(!login.Connected, "forget local credentials");
    }

    foreach (var (body, grant, key) in new (string, string?, string)[]
    {
        ("""{"error":"invalid_request","error_description":"client_secret is missing."}""", "authorization_code", "missingSecret"),
        ("""{"error":"invalid_client","error_description":"example-client"}""", "authorization_code", "wrongClient"),
        ("""{"error":"invalid_grant"}""", "authorization_code", "invalidCode"),
        ("""{"error":"invalid_grant"}""", "refresh_token", "expired"),
        ("""{"error":{"details":[{"reason":"SERVICE_DISABLED"}]}}""", null, "apiDisabled"),
        ("""{"error":{"errors":[{"reason":"insufficientPermissions"}]}}""", null, "denied"),
        ("<html>example-client</html>", null, "requestFailed")
    })
    {
        using var failed = new HttpResponseMessage(HttpStatusCode.BadRequest) { Content = new StringContent(body) };
        try { await DriveError.CheckAsync(failed, ct, grant); throw new Exception("Accepted Google error"); }
        catch (DriveError e)
        {
            Check(e.Key == key && e.Status == 400 && !e.ToString().Contains("example-client"), "safe Google error " + key);
        }
    }

    await SyncScenarios.RunAsync(temp, ct);
    var drive = new DriveStorage(http, _ => Task.FromResult("fake-access"));
    Check(await drive.AccountAsync(ct) == "mock-user", "Drive account binding");
    await drive.PutAsync("nbx1-example", "existing-id", bytes, ct);
    Check(handler.Patched, "update an existing Drive partition with PATCH");
    await drive.UploadAsync(bytes, ct);
    var remote = (await drive.ListAsync(ct)).Single();
    Check((await drive.DownloadAsync(remote, ct)).SequenceEqual(bytes), "resumable upload, paginated list and download");
    handler.Untrusted = true;
    try { await drive.UploadAsync(bytes, ct); throw new Exception("Untrusted target"); }
    catch (InvalidDataException) { Console.WriteLine("OK untrusted upload rejected"); }
}
finally { temp.Delete(true); }

sealed class SimulatedDrive : HttpMessageHandler
{
    private byte[]? _bytes;
    internal string? Challenge { get; set; }
    internal bool Untrusted { get; set; }
    internal int Refreshes { get; private set; }
    internal bool Patched { get; private set; }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken ct)
    {
        var url = req.RequestUri!;
        if (url.Host == "oauth2.googleapis.com")
        {
            var form = QueryHelpers.ParseQuery(await req.Content!.ReadAsStringAsync(ct));
            if (form["client_id"] != "test-123.apps.googleusercontent.com" || form["client_secret"] != "example-client")
                throw new Exception("Unexpected OAuth credentials");
            if (form["grant_type"] == "authorization_code")
            {
                var verifier = form["code_verifier"].ToString();
                if (WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))) != Challenge)
                    throw new Exception("PKCE mismatch");
            }
            else if (form["refresh_token"] != "fake-refresh") throw new Exception("Invalid token");
            else Refreshes++;
            return new() { Content = JsonContent.Create(new { access_token = "fake-access", refresh_token = "fake-refresh", expires_in = 3600 }) };
        }
        if (url.Host != "www.googleapis.com" || req.Headers.Authorization?.ToString() != "Bearer fake-access")
            throw new Exception("Unexpected host or credentials");
        if (url.AbsolutePath.EndsWith("/about"))
            return new() { Content = JsonContent.Create(new { user = new { permissionId = "mock-user" } }) };
        if (req.Method == HttpMethod.Patch)
        {
            using var doc = JsonDocument.Parse(await req.Content!.ReadAsStringAsync(ct));
            Patched = !doc.RootElement.TryGetProperty("parents", out _) && url.AbsolutePath.EndsWith("/existing-id");
            return new() { Headers = { Location = new Uri("https://www.googleapis.com/upload/test") } };
        }
        if (req.Method == HttpMethod.Post)
        {
            using var doc = JsonDocument.Parse(await req.Content!.ReadAsStringAsync(ct));
            if (doc.RootElement.GetProperty("parents")[0].GetString() != "appDataFolder")
                throw new Exception("Unexpected parent");
            return new() { Headers = { Location = new Uri(Untrusted ? "https://example.org/" : "https://www.googleapis.com/upload/test") } };
        }
        if (req.Method == HttpMethod.Put)
        {
            _bytes = await req.Content!.ReadAsByteArrayAsync(ct);
            return new();
        }
        if (url.Query == "?alt=media") return new() { Content = new ByteArrayContent(_bytes!) };
        if (!url.Query.Contains("spaces=appDataFolder")) throw new Exception("Unexpected scope");
        if (!url.Query.Contains("pageToken="))
            return new() { Content = JsonContent.Create(new { files = Array.Empty<string>(), nextPageToken = "p2" }) };
        return new() { Content = JsonContent.Create(new { files = new[] {
            new { id = "abc", name = BackupEntry.NewName(), size = _bytes!.Length.ToString(), modifiedTime = DateTimeOffset.UtcNow }
        } }) };
    }
}
