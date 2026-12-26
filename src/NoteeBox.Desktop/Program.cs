using System.Globalization;
using Avalonia;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop;

internal static class Program
{
    public static string DataDirectory { get; private set; } = null!;
    public static string? Language { get; private set; }
    public static bool Background { get; private set; }
    public static DesktopInstance Instance { get; private set; } = null!;
    public static bool HasCustomDataDirectory { get; private set; }
    internal static bool MacSmokeTest { get; private set; }

    [STAThread]
    public static int Main(string[] args)
    {
        MacSmokeTest = OperatingSystem.IsMacOS() && args.Contains("--mac-smoke-test");
        if (!MacSmokeTest) return Run(args);
        var temp = Directory.CreateTempSubdirectory("noteebox-test-");
        try { return Run(args, temp.FullName); }
        finally { temp.Delete(true); }
    }

    private static int Run(string[] args, string? isolated = null)
    {
        var dataOverride = isolated ?? Environment.GetEnvironmentVariable(Product.DataDirectoryVariable);
        if (string.IsNullOrWhiteSpace(dataOverride))
            dataOverride = Environment.GetEnvironmentVariable(Product.LegacyDirectoryVariable);
        HasCustomDataDirectory = !string.IsNullOrWhiteSpace(dataOverride);
        DataDirectory = HasCustomDataDirectory ? Path.GetFullPath(dataOverride!)
            : UserProfile.DefaultDirectory();
        Language = args.FirstOrDefault(arg => arg.StartsWith("--language=", StringComparison.Ordinal))?[11..];
        if (Language is "ru" or "en")
        {
            var culture = CultureInfo.GetCultureInfo(Language);
            CultureInfo.CurrentCulture = culture;
            CultureInfo.CurrentUICulture = culture;
            CultureInfo.DefaultThreadCurrentCulture = culture;
            CultureInfo.DefaultThreadCurrentUICulture = culture;
        }
        Background = args.Contains("--background");
        if (OperatingSystem.IsMacOS()) LoginStartup.WatchLaunch();
        var quit = args.Contains("--quit");

        using var instance = new DesktopInstance(DataDirectory);
        Instance = instance;
        if (!instance.IsFirst)
        {
            if (Background && !quit) return 0;
            return instance.Forward(quit) ? 0 : 1;
        }
        return quit ? 0 : BuildAvaloniaApp().StartWithClassicDesktopLifetime(args, Avalonia.Controls.ShutdownMode.OnExplicitShutdown);
    }

    public static AppBuilder BuildAvaloniaApp() => AppBuilder.Configure<App>().UsePlatformDetect().LogToTrace();
}
