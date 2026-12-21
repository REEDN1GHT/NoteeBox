using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Input;

namespace NoteeBox.Desktop;

internal sealed class MacShortcut(Action<PixelPoint?> pressed)
{
    // Physical virtual key codes from the Carbon Events header. Layout-independent like SharpHook.
    private static readonly Dictionary<string, uint> Codes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["A"]=0, ["S"]=1, ["D"]=2, ["F"]=3, ["H"]=4, ["G"]=5, ["Z"]=6, ["X"]=7, ["C"]=8, ["V"]=9,
        ["B"]=11, ["Q"]=12, ["W"]=13, ["E"]=14, ["R"]=15, ["Y"]=16, ["T"]=17, ["1"]=18, ["2"]=19,
        ["3"]=20, ["4"]=21, ["6"]=22, ["5"]=23, ["Equals"]=24, ["9"]=25, ["7"]=26, ["Minus"]=27,
        ["8"]=28, ["0"]=29, ["CloseBracket"]=30, ["O"]=31, ["U"]=32, ["OpenBracket"]=33, ["I"]=34,
        ["P"]=35, ["Enter"]=36, ["L"]=37, ["J"]=38, ["Quote"]=39, ["K"]=40, ["Semicolon"]=41,
        ["Backslash"]=42, ["Comma"]=43, ["Slash"]=44, ["N"]=45, ["M"]=46, ["Period"]=47, ["Tab"]=48,
        ["Space"]=49, ["BackQuote"]=50, ["Backspace"]=51, ["Escape"]=53, ["F17"]=64,
        ["NumPad0"]=82, ["NumPad1"]=83, ["NumPad2"]=84, ["NumPad3"]=85, ["NumPad4"]=86,
        ["NumPad5"]=87, ["NumPad6"]=88, ["NumPad7"]=89, ["F18"]=79, ["F19"]=80, ["F20"]=90,
        ["NumPad8"]=91, ["NumPad9"]=92, ["F5"]=96, ["F6"]=97, ["F7"]=98, ["F3"]=99, ["F8"]=100,
        ["F9"]=101, ["F11"]=103, ["F13"]=105, ["F16"]=106, ["F14"]=107, ["F10"]=109, ["F12"]=111,
        ["F15"]=113, ["Insert"]=114, ["Home"]=115, ["PageUp"]=116, ["Delete"]=117, ["F4"]=118,
        ["End"]=119, ["F2"]=120, ["PageDown"]=121, ["F1"]=122, ["Left"]=123, ["Right"]=124,
        ["Down"]=125, ["Up"]=126
    };

    private readonly Handler _handler = () => pressed(CursorPosition());

    internal bool Bind(HotkeyBinding? binding)
    {
        nb_unbind();
        if (binding is null) return true;
        if (!Codes.TryGetValue(binding.Key, out uint key)) return false;
        uint flags = 0;
        if (binding.Modifiers.HasFlag(KeyModifiers.Meta)) flags |= 1 << 8;
        if (binding.Modifiers.HasFlag(KeyModifiers.Shift)) flags |= 1 << 9;
        if (binding.Modifiers.HasFlag(KeyModifiers.Alt)) flags |= 1 << 11;
        if (binding.Modifiers.HasFlag(KeyModifiers.Control)) flags |= 1 << 12;
        return nb_bind(key, flags, _handler) == 0;
    }

    internal static PixelPoint? CursorPosition() => nb_cursor(out var x, out var y) != 0
        ? new PixelPoint((int)Math.Round(x), (int)Math.Round(y)) : null;

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] private delegate void Handler();
    [DllImport("NoteeBoxMac")] private static extern int nb_bind(uint key, uint modifiers, Handler callback);
    [DllImport("NoteeBoxMac")] private static extern void nb_unbind();
    [DllImport("NoteeBoxMac")] private static extern int nb_cursor(out double x, out double y);
}
