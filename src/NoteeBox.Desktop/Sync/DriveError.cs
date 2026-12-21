using System.Net;
using System.Text.Json;

namespace NoteeBox.Desktop.Sync;

// Keep provider response bodies, authorization codes and tokens out of messages and logs.
internal sealed class DriveError(string key, int status = 0) : Exception(key)
{
    internal string Key => Message;
    internal int Status => status;

    internal static async Task CheckAsync(HttpResponseMessage response, CancellationToken ct, string? grant = null)
    {
        if (response.IsSuccessStatusCode) return;

        var key = grant switch
        {
            "authorization_code" => "exchangeFailed",
            "refresh_token" => "refreshFailed",
            _ => "requestFailed"
        };
        var status = response.StatusCode;
        if (status == HttpStatusCode.TooManyRequests) key = "rate";
        else if (status == HttpStatusCode.Unauthorized && grant is null) key = "expired";

        try
        {
            using var json = JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
            var root = json.RootElement;
            if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty("error", out var error))
            {
                if (error.ValueKind == JsonValueKind.String)
                {
                    key = error.GetString() switch
                    {
                        "invalid_request" when root.TryGetProperty("error_description", out var message)
                            && message.ValueKind == JsonValueKind.String
                            && message.GetString()!.Contains("client_secret", StringComparison.OrdinalIgnoreCase) => "missingSecret",
                        "invalid_client" or "unauthorized_client" => "wrongClient",
                        "invalid_grant" => grant == "refresh_token" ? "expired" : "invalidCode",
                        "access_denied" or "invalid_scope" => "denied",
                        _ => key
                    };
                }
                else if (error.ValueKind == JsonValueKind.Object)
                {
                    foreach (var list in new[] { "errors", "details" })
                    {
                        if (!error.TryGetProperty(list, out var reasons) || reasons.ValueKind != JsonValueKind.Array)
                            continue;
                        foreach (var item in reasons.EnumerateArray())
                        {
                            if (item.ValueKind != JsonValueKind.Object || !item.TryGetProperty("reason", out var reason)
                                || reason.ValueKind != JsonValueKind.String) continue;
                            key = reason.GetString() switch
                            {
                                "accessNotConfigured" or "SERVICE_DISABLED" => "apiDisabled",
                                "ACCESS_TOKEN_SCOPE_INSUFFICIENT" or "insufficientPermissions" => "denied",
                                "storageQuotaExceeded" => "quota",
                                "userRateLimitExceeded" or "rateLimitExceeded" => "rate",
                                _ => key
                            };
                        }
                    }
                }
            }
        }
        catch (JsonException) { /* A proxy may have returned a non-JSON response. */ }
        throw new DriveError(key, (int)status);
    }
}
