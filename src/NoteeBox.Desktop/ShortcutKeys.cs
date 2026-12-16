using Avalonia.Input;

namespace NoteeBox.Desktop;

/// <summary>Capture and present the stable key identifiers stored in settings.json.</summary>
internal static class ShortcutKeys
{
    private static readonly (Key Input, string Id, string Caption)[] Symbols =
    [
        (Key.OemComma, "Comma", ","), (Key.OemPeriod, "Period", "."),
        (Key.OemMinus, "Minus", "-"), (Key.OemPlus, "Equals", "="),
        (Key.OemSemicolon, "Semicolon", ";"), (Key.OemQuotes, "Quote", "'"),
        (Key.OemQuestion, "Slash", "/"), (Key.OemPipe, "Backslash", "\\"),
        (Key.OemOpenBrackets, "OpenBracket", "["), (Key.OemCloseBrackets, "CloseBracket", "]"),
        (Key.OemTilde, "BackQuote", "`")
    ];

    private static readonly Dictionary<Key, string> Identifiers = BuildIdentifiers();
    private static readonly Dictionary<string, string> Captions = Symbols.ToDictionary(x => x.Id, x => x.Caption);

    public static string? Capture(Key input) => Identifiers.GetValueOrDefault(input);
    public static string Label(string id) => Captions.GetValueOrDefault(id, id);

    private static Dictionary<Key, string> BuildIdentifiers()
    {
        var result = Symbols.ToDictionary(x => x.Input, x => x.Id);
        result.Add(Key.Back, "Backspace");
        // Explicit names avoid platform-dependent aliases such as Return, Prior and Snapshot.
        foreach (var name in "Enter Tab Space Escape Insert Delete Home End PageUp PageDown Left Right Up Down PrintScreen Pause".Split(' '))
            result.Add(Enum.Parse<Key>(name), name);
        foreach (var letter in "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
            result.Add(Enum.Parse<Key>(letter.ToString()), letter.ToString());
        for (var n = 0; n < 10; n++)
        {
            result.Add(Key.D0 + n, $"{n}");
            result.Add(Key.NumPad0 + n, $"NumPad{n}");
        }
        for (var n = 1; n <= 24; n++)
            result.Add(Key.F1 + (n - 1), $"F{n}");
        return result;
    }
}
