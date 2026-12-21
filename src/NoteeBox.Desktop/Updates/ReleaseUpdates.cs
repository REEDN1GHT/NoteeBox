using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace NoteeBox.Desktop.Updates;

internal sealed record UpdateManifest(
    [property: JsonPropertyName("schema")] int Schema,
    [property: JsonPropertyName("version")] string? Version,
    [property: JsonPropertyName("asset")] string? Asset,
    [property: JsonPropertyName("sha256")] string? Sha256,
    [property: JsonPropertyName("size")] long Size);

internal sealed record AvailableUpdate(Version Version, Uri Installer, byte[] Hash, long Size);

internal sealed class ReleaseUpdates(HttpClient http, string publicKey)
{
    internal const string InstallerName = "NoteeBox-Setup-win-x64.exe";
    private const string RepoReleasePath = "/REEDN1GHT/NoteeBox/releases/download/";
    private const long MaximumInstallerSize = 250 * 1024 * 1024;
    private static readonly Uri Latest = new("https://api.github.com/repos/REEDN1GHT/NoteeBox/releases/latest");

    private async Task<(JsonElement Root, Version? NewVersion)> ReadLatestAsync(Version current, CancellationToken stop)
    {
        using var release = JsonDocument.Parse(await ReadSmallAsync(Latest, 1024 * 1024, stop));
        var root = release.RootElement;
        var tag = root.GetProperty("tag_name").GetString();
        if (root.GetProperty("draft").GetBoolean() || root.GetProperty("prerelease").GetBoolean()
            || tag is null || !tag.StartsWith('v') || !TryStableVersion(tag[1..], out var version) || version <= current)
            return (default, null);
        return (root.Clone(), version);
    }

    // Informational only: portable or unconfigured builds can discover a version,
    // but no installer URI or trusted update object is produced on this path.
    public async Task<Version?> DiscoverAsync(Version current, CancellationToken stop) =>
        (await ReadLatestAsync(current, stop)).NewVersion;

    public async Task<Version?> DiscoverMacAsync(Version current, CancellationToken stop)
    {
        var (root, version) = await ReadLatestAsync(current, stop);
        if (version is null) return null;
        var arch = System.Runtime.InteropServices.RuntimeInformation.ProcessArchitecture ==
            System.Runtime.InteropServices.Architecture.Arm64 ? "arm64" : "x64";
        return FindAsset(root, "v" + version, $"NoteeBox-macos-{arch}.dmg") is null ? null : version;
    }

    public async Task<AvailableUpdate?> CheckAsync(Version current, CancellationToken stop)
    {
        var (root, version) = await ReadLatestAsync(current, stop);
        if (version is null) return null;
        var tag = "v" + version;
        var manifest = FindAsset(root, tag, "update-manifest.json");
        var signature = FindAsset(root, tag, "update-manifest.sig");
        var installer = FindAsset(root, tag, InstallerName);
        if (manifest is null || signature is null || installer is null)
            throw new InvalidDataException("Release is missing the signed update assets.");
        var payload = await ReadSmallAsync(manifest, 4096, stop);
        var signed = await ReadSmallAsync(signature, 1024, stop);
        return VerifyManifest(payload, signed, publicKey, version, installer);
    }

    internal static AvailableUpdate VerifyManifest(byte[] payload, byte[] signature, string publicKey, Version version, Uri installer)
    {
        using var rsa = RSA.Create();
        rsa.ImportFromPem(publicKey);
        if (rsa.KeySize < 3072 || !rsa.VerifyData(payload, signature, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1))
            throw new InvalidDataException("Invalid update signature.");
        var manifest = JsonSerializer.Deserialize<UpdateManifest>(payload);
        if (manifest is not { Schema: 1, Asset: InstallerName, Size: > 0 and <= MaximumInstallerSize }
            || !TryStableVersion(manifest.Version, out var signedVersion) || version != signedVersion
            || manifest.Sha256 is not { Length: 64 } hash || !hash.All(Uri.IsHexDigit))
            throw new InvalidDataException("Invalid update manifest.");
        return new AvailableUpdate(version, installer, Convert.FromHexString(hash), manifest.Size);
    }

    public async Task DownloadAsync(AvailableUpdate update, Stream destination, IProgress<int>? progress, CancellationToken stop)
    {
        using var response = await OpenAsync(update.Installer, signedDownload: true, stop);
        if (response.Content.Headers.ContentLength is long length && length != update.Size)
            throw new InvalidDataException("Unexpected installer size.");
        await using var source = await response.Content.ReadAsStreamAsync(stop);
        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        var buffer = new byte[128 * 1024];
        long received = 0;
        var lastPercent = -1;
        int n;
        while ((n = await source.ReadAsync(buffer, stop)) != 0)
        {
            received += n;
            if (received > update.Size)
                throw new InvalidDataException("Installer exceeds manifest size.");
            hash.AppendData(buffer, 0, n);
            await destination.WriteAsync(buffer.AsMemory(0, n), stop);
            var percent = (int)(received * 100 / update.Size);
            if (percent != lastPercent)
                progress?.Report(lastPercent = percent);
        }
        if (received != update.Size || !CryptographicOperations.FixedTimeEquals(hash.GetHashAndReset(), update.Hash))
            throw new InvalidDataException("Installer integrity check failed.");
        await destination.FlushAsync(stop);
    }

    private async Task<byte[]> ReadSmallAsync(Uri url, int limit, CancellationToken stop)
    {
        using var response = await OpenAsync(url, signedDownload: url != Latest, stop);
        if (response.Content.Headers.ContentLength > limit)
            throw new InvalidDataException("Oversized update metadata.");
        await using var body = await response.Content.ReadAsStreamAsync(stop);
        using var result = new MemoryStream();
        var buffer = new byte[4096];
        int n;
        while ((n = await body.ReadAsync(buffer, stop)) != 0)
        {
            if (result.Length + n > limit)
                throw new InvalidDataException("Oversized update metadata.");
            result.Write(buffer, 0, n);
        }
        return result.ToArray();
    }

    private async Task<HttpResponseMessage> OpenAsync(Uri url, bool signedDownload, CancellationToken stop)
    {
        for (var hop = 0; hop < 4; hop++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.UserAgent.Add(new ProductInfoHeaderValue("NoteeBox", "1"));
            if (url == Latest)
                request.Headers.Accept.ParseAdd("application/vnd.github+json");
            var result = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, stop);
            if ((int)result.StatusCode is >= 300 and < 400)
            {
                var location = result.Headers.Location;
                result.Dispose();
                if (signedDownload && location is not null && Uri.TryCreate(url, location, out var redirect)
                    && IsHttps(redirect) && redirect.Host is "release-assets.githubusercontent.com" or "objects.githubusercontent.com")
                {
                    url = redirect;
                    continue;
                }
                throw new InvalidDataException("Unexpected update redirect.");
            }
            if (!result.IsSuccessStatusCode)
            {
                var status = result.StatusCode;
                result.Dispose();
                throw new HttpRequestException("GitHub update request failed.", null, status);
            }
            return result;
        }
        throw new InvalidDataException("Too many update redirects.");
    }

    private static Uri? FindAsset(JsonElement release, string tag, string file)
    {
        var path = RepoReleasePath + tag + "/" + file;
        foreach (var asset in release.GetProperty("assets").EnumerateArray())
            if (asset.GetProperty("name").GetString() == file
                && Uri.TryCreate(asset.GetProperty("browser_download_url").GetString(), UriKind.Absolute, out var url)
                && IsHttps(url) && url.Host == "github.com" && url.AbsolutePath == path
                && url.Query.Length == 0 && url.Fragment.Length == 0)
                return url;
        return null;
    }

    private static bool IsHttps(Uri uri) => uri.Scheme == "https" && uri.IsDefaultPort && uri.UserInfo.Length == 0;

    private static bool TryStableVersion(string? text, out Version version)
    {
        version = new Version(0, 0, 0);
        if (!Version.TryParse(text, out var parsed) || parsed.Build < 0 || parsed.Revision != -1 || parsed.ToString() != text)
            return false;
        version = parsed;
        return true;
    }
}
