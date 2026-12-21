using NoteeBox.Desktop.Sync;

if (!OperatingSystem.IsWindows() || args.Length != 2 || DriveClient.FromId(args[0]) is not { } client)
{
    Console.Error.WriteLine("Usage on Windows: ConfigureDrive <desktop-client-id> <path-to-secret-file>");
    return 1;
}

var secret = File.ReadAllText(args[1]).Trim();
if (string.IsNullOrEmpty(secret) || secret.Length > 512 || secret.Any(char.IsWhiteSpace) || secret.StartsWith('{'))
{
    Console.Error.WriteLine("Expected a text file containing only the Desktop app client secret.");
    return 1;
}
var config = LocalDriveClient.ForCurrentUser();
config.Save(client with { Secret = secret });
if (config.Resolve(client).Secret != secret)
    throw new InvalidOperationException("Failed to verify client configuration.");
Console.WriteLine("Google desktop client saved and verified for this Windows user.");
return 0;
