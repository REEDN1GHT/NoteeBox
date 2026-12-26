using System.Runtime.InteropServices;
using Microsoft.Win32;

namespace NoteeBox.Desktop;

internal enum LoginState { Unavailable = -1, Off, On, Approval }

internal static class LoginStartup
{
    internal const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string ValueName = "NoteeBox";

    internal static bool Supported => !Program.HasCustomDataDirectory &&
        (OperatingSystem.IsWindows() && File.Exists(Path.Combine(AppContext.BaseDirectory, ".noteebox-installed"))
        || OperatingSystem.IsMacOS() && Environment.ProcessPath?.EndsWith(".app/Contents/MacOS/NoteeBox", StringComparison.Ordinal) == true);

    internal static void WatchLaunch() => nb_watch_login();
    internal static bool LaunchedAtLogin => nb_login_launch() != 0;

    // Always use the actual OS registration. This preference is local to the
    // device and must not be copied to another PC during Drive sync.
    internal static LoginState Read()
    {
        if (OperatingSystem.IsMacOS()) return nb_login_status();
        if (!OperatingSystem.IsWindows()) return LoginState.Unavailable;
        using var key = Registry.CurrentUser.OpenSubKey(RunKey);
        return (key?.GetValue(ValueName) as string)?.Equals(Command, StringComparison.OrdinalIgnoreCase) == true
            ? LoginState.On : LoginState.Off;
    }

    private static string Command => $"\"{Environment.ProcessPath}\" --background";

    internal static LoginState Set(bool enabled)
    {
        if (!Supported) return LoginState.Unavailable;
        if (OperatingSystem.IsMacOS()) return nb_login_set(enabled ? 1 : 0);
        if (!OperatingSystem.IsWindows()) return LoginState.Unavailable;
        using var key = Registry.CurrentUser.CreateSubKey(RunKey);
        if (enabled) key.SetValue(ValueName, Command, RegistryValueKind.String);
        else if (Read() == LoginState.On) key.DeleteValue(ValueName, false);
        return Read();
    }

    internal static LoginState TestRegistration(bool enabled) =>
        Program.MacSmokeTest ? nb_login_set(enabled ? 1 : 0) : throw new InvalidOperationException();

    internal static void OpenLoginSettings() => nb_login_settings();

    [DllImport("NoteeBoxMac")] private static extern void nb_watch_login();
    [DllImport("NoteeBoxMac")] private static extern int nb_login_launch();
    [DllImport("NoteeBoxMac")] private static extern LoginState nb_login_status();
    [DllImport("NoteeBoxMac")] private static extern LoginState nb_login_set(int enabled);
    [DllImport("NoteeBoxMac")] private static extern void nb_login_settings();
}
