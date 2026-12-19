namespace NoteeBox.Desktop
{
    // Tests have no dependency on Avalonia or the installed application.
    internal static class Product { internal const string DisplayName = "NoteeBox"; }
}
namespace NoteeBox.Desktop.Updates
{
    internal sealed record UpdateStatus(string CurrentVersion, string State, string? AvailableVersion,
        bool AutomaticChecks, bool InstallationSupported);
    internal static class UpdateWindow { internal static Version CurrentVersion => new(1, 0, 2); }
}
