using System.Text.Json;
using Avalonia.Input;

namespace NoteeBox.Desktop;

internal sealed record HotkeyBinding(string Key, KeyModifiers Modifiers)
{
    public static HotkeyBinding Default { get; } = new("N", KeyModifiers.Control | KeyModifiers.Alt);

    public string Label => string.Join(" + ",
        new[]
        {
            Modifiers.HasFlag(KeyModifiers.Control) ? "Ctrl" : null,
            Modifiers.HasFlag(KeyModifiers.Alt) ? (OperatingSystem.IsMacOS() ? "Option" : "Alt") : null,
            Modifiers.HasFlag(KeyModifiers.Shift) ? "Shift" : null,
            Modifiers.HasFlag(KeyModifiers.Meta) ? (OperatingSystem.IsMacOS() ? "Cmd" : OperatingSystem.IsLinux() ? "Super" : "Win") : null,
            ShortcutKeys.Label(Key),
        }.OfType<string>());
}

internal sealed class Preferences(string directory)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    private readonly string _path = Path.Combine(directory, "settings.json");

    public HotkeyBinding? LoadHotkey()
    {
        try
        {
            using var stream = File.OpenRead(_path);
            return JsonSerializer.Deserialize<Settings>(stream, Json)?.Hotkey;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            return HotkeyBinding.Default;
        }
    }

    public void SaveHotkey(HotkeyBinding? hotkey)
    {
        Directory.CreateDirectory(directory);
        var temp = _path + ".tmp";
        try
        {
            using (var stream = File.Create(temp))
                JsonSerializer.Serialize(stream, new Settings { Hotkey = hotkey }, Json);
            File.Move(temp, _path, overwrite: true);
        }
        finally
        {
            File.Delete(temp);
        }
    }

    private sealed class Settings
    {
        public HotkeyBinding? Hotkey { get; set; } = HotkeyBinding.Default;
    }
}
