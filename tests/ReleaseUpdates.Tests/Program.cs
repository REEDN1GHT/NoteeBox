using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
using NoteeBox.Desktop.Updates;

using var key = RSA.Create(3072);
var payload = new byte[] { 1, 2, 3 };
var digest = Convert.ToHexString(SHA256.HashData(payload)).ToLowerInvariant();
var manifest = JsonSerializer.SerializeToUtf8Bytes(new UpdateManifest(1, "1.0.2", ReleaseUpdates.InstallerName, digest, payload.Length));
var signature = key.SignData(manifest, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
var prefix = "https://github.com/REEDN1GHT/NoteeBox/releases/download/v1.0.2/";
var assets = new[] { "update-manifest.json", "update-manifest.sig", ReleaseUpdates.InstallerName }
    .Select(name => new { name, browser_download_url = prefix + name });
var release = JsonSerializer.SerializeToUtf8Bytes(new { tag_name = "v1.0.2", draft = false, prerelease = false, assets });
var corrupt = false;
var corruptSignature = false;
var badRedirect = false;
using var http = new HttpClient(new Handler(uri =>
{
    if (uri.Host == "api.github.com")
        return Reply(release);
    if (uri.Host == "release-assets.githubusercontent.com")
        return Reply(corrupt ? [1, 9, 3] : payload);
    if (uri.AbsolutePath.EndsWith("update-manifest.json"))
        return Reply(manifest);
    if (uri.AbsolutePath.EndsWith("update-manifest.sig"))
        return Reply(corruptSignature ? [0] : signature);
    return new HttpResponseMessage(HttpStatusCode.Redirect)
        { Headers = { Location = new Uri(badRedirect ? "https://example.org/update" : "https://release-assets.githubusercontent.com/update") } };
}));
var updates = new ReleaseUpdates(http, key.ExportSubjectPublicKeyInfoPem());

Check(await updates.CheckAsync(new(1, 0, 2), default) is null, "same version ignored");
Check(await updates.CheckAsync(new(1, 0, 3), default) is null, "downgrade ignored");
var available = await updates.CheckAsync(new(1, 0, 1), default) ?? throw new Exception("update not found");
Check(available.Version == new Version(1, 0, 2), "valid manifest");
using var output = new MemoryStream();
await updates.DownloadAsync(available, output, null, default);
Check(output.ToArray().SequenceEqual(payload), "verified bytes");
corrupt = true;
await Reject(() => updates.DownloadAsync(available, new MemoryStream(), null, default), "tampered installer");
badRedirect = true;
await Reject(() => updates.DownloadAsync(available, new MemoryStream(), null, default), "unexpected redirect");
corruptSignature = true;
await Reject(() => updates.CheckAsync(new(1, 0, 1), default), "invalid signature");
await Reject(() => Task.FromResult(ReleaseUpdates.VerifyManifest(manifest, signature, key.ExportSubjectPublicKeyInfoPem(),
    new(1, 0, 3), available.Installer)), "signed version must match its tag");
Check(await updates.DiscoverAsync(new(1, 0, 1), default) == new Version(1, 0, 2),
    "informational discovery never downloads or trusts installer assets");
var checks = 0;
var fakeClock = new ManualClock();
var hold = new TaskCompletionSource<UpdateFinding>(TaskCreationOptions.RunContinuationsAsynchronously);
var center = new UpdateCenter(new(1, 0, 1), false, false, _ => { checks++; return hold.Task; }, _ => {}, fakeClock);
Check((await center.CheckAsync(manual: false)).State == "idle" && checks == 0, "automatic opt-out");
var manual = center.CheckAsync(manual: true);
var duplicate = center.CheckAsync(manual: true);
Check(checks == 1 && center.Status.State == "checking" && manual == duplicate, "one shared in-flight check");
hold.SetResult(new UpdateFinding(new(1, 0, 2), null));
var state = await manual;
Check(state is { State: "available", CurrentVersion: "1.0.1", AvailableVersion: "1.0.2",
    InstallationSupported: false, AutomaticChecks: false } && center.Verified is null, "portable reports without granting installation");
center.SetAutomatic(true);
await center.CheckAsync(manual: false);
Check(checks == 1 && center.Status.State == "available", "reopen shows cached availability");
fakeClock.Advance(TimeSpan.FromHours(7));
await center.CheckAsync(manual: false);
Check(checks == 2, "stale cache is refreshed when window reopens");
var failure = new UpdateCenter(new(1, 0, 1), true, true,
    _ => Task.FromException<UpdateFinding>(new IOException("offline")), _ => {});
Check((await failure.CheckAsync(true)).State == "error" && failure.Verified is null, "failure never means current");
Console.WriteLine("Release updater, discovery and preferences: all checks passed.");

static HttpResponseMessage Reply(byte[] bytes) => new(HttpStatusCode.OK) { Content = new ByteArrayContent(bytes) };
static void Check(bool success, string name)
{
    if (!success) throw new Exception(name);
}
static async Task Reject(Func<Task> action, string name)
{
    try { await action(); }
    catch (InvalidDataException) { return; }
    throw new Exception(name);
}

sealed class Handler(Func<Uri, HttpResponseMessage> respond) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop) =>
        Task.FromResult(respond(request.RequestUri ?? throw new InvalidOperationException()));
}


sealed class ManualClock : TimeProvider
{
    private DateTimeOffset _now = DateTimeOffset.UnixEpoch;
    public override DateTimeOffset GetUtcNow() => _now;
    public void Advance(TimeSpan by) => _now += by;
}
