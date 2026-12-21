using System.Diagnostics;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Logging;

namespace NoteeBox.Desktop.Sync;

internal sealed record DriveClient(string Id, string? Secret = null)
{
    internal bool IsComplete => !string.IsNullOrWhiteSpace(Secret);
    public override string ToString() => Id;

    internal static DriveClient? Configured()
    {
        var metadata = typeof(DriveClient).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().ToArray();
        var id = metadata.FirstOrDefault(a => a.Key == "NoteeBox.GoogleClientId")?.Value;
        var client = FromId(id ?? Environment.GetEnvironmentVariable("NOTEEBOX_GOOGLE_CLIENT_ID"));
        if (client is null) return null;
        var secret = metadata.FirstOrDefault(a => a.Key == "NoteeBox.GoogleDesktopSecret")?.Value;
        return client with { Secret = (secret ?? Environment.GetEnvironmentVariable("NOTEEBOX_GOOGLE_DESKTOP_SECRET"))?.Trim() };
    }

    internal static DriveClient? FromId(string? value)
    {
        const string suffix = ".apps.googleusercontent.com";
        var id = value?.Trim();
        return id is { Length: <= 256 } && id.Length > suffix.Length
            && id.EndsWith(suffix, StringComparison.Ordinal)
            && id[..^suffix.Length].All(c => char.IsAsciiLetterOrDigit(c) || c == '-')
            ? new(id) : null;
    }

}

// Desktop-app configuration is per OS user. Google account tokens remain per profile.
internal sealed class LocalDriveClient(string directory)
{
    internal static LocalDriveClient ForCurrentUser() => new(Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NoteeBox", "GoogleDrive", "clients"));

    private string PathFor(DriveClient client) =>
        Path.Combine(directory, Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(client.Id))) + ".bin");

    internal bool Available(DriveClient client) => client.IsComplete || File.Exists(PathFor(client));

    internal DriveClient Resolve(DriveClient client)
    {
        if (client.IsComplete || !Available(client)) return client;
        if (OperatingSystem.IsMacOS())
            return client with { Secret = Encoding.UTF8.GetString(MacKeychain.Load(PathFor(client))) };
        var protector = CreateProtector(directory, "NoteeBox.GoogleClient.v1." + client.Id);
        return client with { Secret = protector.Unprotect(File.ReadAllText(PathFor(client))) };
    }

    internal void Save(DriveClient client)
    {
        if (!client.IsComplete) throw new DriveError("missingSecret");
        Directory.CreateDirectory(directory);
        if (OperatingSystem.IsMacOS())
        {
            MacKeychain.Save(PathFor(client), Encoding.UTF8.GetBytes(client.Secret!));
            return;
        }
        var protector = CreateProtector(directory, "NoteeBox.GoogleClient.v1." + client.Id);
        var path = PathFor(client);
        var temp = path + ".tmp";
        try
        {
            File.WriteAllText(temp, protector.Protect(client.Secret!));
            File.Move(temp, path, overwrite: true);
        }
        finally { File.Delete(temp); }
    }

    internal static IDataProtector CreateProtector(string directory, string purpose) =>
        DataProtectionProvider.Create(new DirectoryInfo(Path.Combine(directory, "keys")),
            config =>
            {
                if (!OperatingSystem.IsWindows()) throw new PlatformNotSupportedException();
                config.ProtectKeysWithDpapi();
            }).CreateProtector(purpose);
}

internal sealed record DriveCredentials(DriveClient Client, string RefreshToken)
{
    public override string ToString() => Client.Id;
}

internal sealed class DriveLogin(string directory, HttpClient http)
{
    private const string Scope = "https://www.googleapis.com/auth/drive.appdata";
    private const string TokenUrl = "https://oauth2.googleapis.com/token";
    private string AccountPath => Path.Combine(directory, "account.bin");
    internal bool Connected => File.Exists(AccountPath);
    private string? _accessToken;
    private DateTimeOffset _validUntil;
    private readonly SemaphoreSlim _tokenLock = new(1, 1);

    internal static string DirectoryFor(string profile)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(Path.GetFullPath(profile).ToUpperInvariant()));
        return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "NoteeBox", "GoogleDrive", Convert.ToHexString(hash)[..24]);
    }

    private IDataProtector Protector() => LocalDriveClient.CreateProtector(directory, "NoteeBox.Drive.v1");

    private void Save(DriveCredentials account)
    {
        Directory.CreateDirectory(directory);
        if (OperatingSystem.IsMacOS())
        {
            MacKeychain.Save(AccountPath, JsonSerializer.SerializeToUtf8Bytes(account));
            return;
        }
        var bytes = Protector().Protect(JsonSerializer.SerializeToUtf8Bytes(account));
        var temp = AccountPath + ".tmp";
        try
        {
            File.WriteAllBytes(temp, bytes);
            File.Move(temp, AccountPath, true);
        }
        finally { File.Delete(temp); }
    }

    internal void Forget()
    {
        _accessToken = null;
        if (OperatingSystem.IsMacOS()) MacKeychain.Forget(AccountPath);
        if (Connected) File.Delete(AccountPath);
    }

    private async Task<DriveCredentials> LoadAsync(CancellationToken ct)
    {
        var bytes = OperatingSystem.IsMacOS() ? MacKeychain.Load(AccountPath)
            : Protector().Unprotect(await File.ReadAllBytesAsync(AccountPath, ct));
        try { return JsonSerializer.Deserialize<DriveCredentials>(bytes) ?? throw new InvalidDataException(); }
        finally { CryptographicOperations.ZeroMemory(bytes); }
    }

    internal async Task<DriveClient> SavedClientAsync(CancellationToken ct) => (await LoadAsync(ct)).Client;

    private string CacheToken(JsonElement response)
    {
        if (!response.TryGetProperty("access_token", out var value) || string.IsNullOrWhiteSpace(value.GetString()))
            throw new DriveError("exchangeFailed");
        var seconds = response.TryGetProperty("expires_in", out var lifetime) && lifetime.TryGetInt32(out var ttl)
            ? Math.Clamp(ttl - 60, 0, 3600) : 0;
        _validUntil = DateTimeOffset.UtcNow.AddSeconds(seconds);
        return _accessToken = value.GetString()!;
    }

    internal async Task<string> GetTokenAsync(CancellationToken ct)
    {
        await _tokenLock.WaitAsync(ct);
        try { return await RefreshAsync(ct); }
        finally { _tokenLock.Release(); }
    }

    private async Task<string> RefreshAsync(CancellationToken ct)
    {
        if (_accessToken is not null && DateTimeOffset.UtcNow < _validUntil) return _accessToken;
        var account = await LoadAsync(ct);
        using var response = await ExchangeAsync(account.Client, new()
        {
            ["grant_type"] = "refresh_token", ["refresh_token"] = account.RefreshToken
        }, ct);
        var token = CacheToken(response.RootElement);
        if (response.RootElement.TryGetProperty("refresh_token", out var replacement)
            && !string.IsNullOrWhiteSpace(replacement.GetString()))
            Save(account with { RefreshToken = replacement.GetString()! });
        return token;
    }

    private async Task<JsonDocument> ExchangeAsync(DriveClient client, Dictionary<string,string> body, CancellationToken ct)
    {
        if (!client.IsComplete) throw new DriveError("missingSecret");
        body.Add("client_id", client.Id);
        body.Add("client_secret", client.Secret!);
        using var form = new FormUrlEncodedContent(body);
        using var response = await http.PostAsync(TokenUrl, form, ct);
        await DriveError.CheckAsync(response, ct, body["grant_type"]);
        return JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
    }

    internal static void OpenBrowser(string url) =>
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })?.Dispose();

    internal async Task ConnectAsync(DriveClient client, Action<string> open, string language, CancellationToken ct)
    {
        if (!client.IsComplete) throw new DriveError("missingSecret");
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromMinutes(3));
        var state = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var verifier = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(48));
        var challenge = WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.ASCII.GetBytes(verifier)));
        var result = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var claimed = 0;
        var redirect = "";
        var builder = WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(server => server.Listen(IPAddress.Loopback, 0));
        await using var callback = builder.Build();
        callback.MapGet("/", async (HttpContext context) =>
        {
            var query = context.Request.Query;
            if (context.Request.Host.Host != "127.0.0.1" || query["state"].ToString() != state
                || Interlocked.Exchange(ref claimed, 1) != 0)
            {
                context.Response.StatusCode = 400;
                return;
            }
            Exception? failure = null;
            try
            {
                if (query.ContainsKey("error") || string.IsNullOrEmpty(query["code"]))
                    throw new DriveError("denied");
                using var response = await ExchangeAsync(client, new()
                {
                    ["grant_type"] = "authorization_code", ["code"] = query["code"].ToString(),
                    ["redirect_uri"] = redirect, ["code_verifier"] = verifier
                }, timeout.Token);
                if (!response.RootElement.TryGetProperty("refresh_token", out var token) || string.IsNullOrEmpty(token.GetString()))
                    throw new DriveError("noRefresh");
                timeout.Token.ThrowIfCancellationRequested();
                CacheToken(response.RootElement);
                Save(new(client, token.GetString()!));
            }
            catch (Exception ex) { failure = ex; }
            try
            {
                var nonce = Convert.ToBase64String(RandomNumberGenerator.GetBytes(18));
                context.Response.Headers.CacheControl = "no-store";
                context.Response.Headers["Referrer-Policy"] = "no-referrer";
                context.Response.Headers.ContentSecurityPolicy =
                    $"default-src 'none'; script-src 'nonce-{nonce}'; style-src 'nonce-{nonce}'; frame-ancestors 'none'; base-uri 'none'";
                context.Response.ContentType = "text/html; charset=utf-8";
                await context.Response.WriteAsync(DrivePage.Render(failure is null, language, nonce));
                await context.Response.CompleteAsync();
            }
            finally
            {
                if (failure is null) result.TrySetResult();
                else result.TrySetException(failure);
            }
        });
        await callback.StartAsync(timeout.Token);
        redirect = callback.Urls.Single().TrimEnd('/') + "/";
        var url = QueryHelpers.AddQueryString("https://accounts.google.com/o/oauth2/v2/auth",
            new Dictionary<string, string?>
            {
                ["client_id"] = client.Id, ["redirect_uri"] = redirect, ["response_type"] = "code",
                ["scope"] = Scope, ["state"] = state, ["access_type"] = "offline",
                ["prompt"] = "select_account consent", ["code_challenge"] = challenge, ["code_challenge_method"] = "S256"
            });
        open(url);
        await result.Task.WaitAsync(timeout.Token);
        await callback.StopAsync(timeout.Token);
    }
}
