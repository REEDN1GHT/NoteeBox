using System.Globalization;
using System.Text.Json;
using Avalonia.Controls;
using Avalonia.Platform;

namespace NoteeBox.Desktop;

internal sealed class Texts
{
    private readonly Dictionary<string, string> _strings;

    public Texts(string? language)
    {
        var candidate = language ?? CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        Language = candidate.Equals("ru", StringComparison.OrdinalIgnoreCase) ? "ru" : "en";
        _strings = Load("en");
        if (Language != "en")
            foreach (var (key, value) in Load(Language))
                _strings[key] = value;
        if (OperatingSystem.IsMacOS())
            foreach (var (key, value) in Load(Language + ".macos"))
                _strings[key] = value;
    }

    public string Language { get; }
    public string this[string key] => _strings.GetValueOrDefault(key, key);
    public string Format(string key, params object[] args) => string.Format(CultureInfo.CurrentCulture, this[key], args);

    public void AddTo(IResourceDictionary resources)
    {
        foreach (var (key, value) in _strings)
            resources[key] = value;
    }

    private static Dictionary<string, string> Load(string language)
    {
        using var stream = AssetLoader.Open(Product.AssetUri($"i18n/{language}.json"));
        return JsonSerializer.Deserialize<Dictionary<string, string>>(stream) ?? [];
    }
}
