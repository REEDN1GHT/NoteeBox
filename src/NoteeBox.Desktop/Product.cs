using Avalonia.Controls;
using Avalonia.Media;
using Avalonia.Media.Imaging;
using Avalonia.Platform;

namespace NoteeBox.Desktop;

/// <summary>The visible identity and persistent identifiers for NoteeBox.</summary>
internal static class Product
{
    public const string DisplayName = "NoteeBox";
    public const string DataDirectoryName = "NoteeBox";
    public const string LegacyDirectoryName = "Notee";
    public const string InstanceId = "NoteeBox.Desktop";
    public const string DataDirectoryVariable = "NOTEEBOX_DATA_DIR";
    public const string LegacyDirectoryVariable = "NOTEE_DATA_DIR";
    public static Color Accent { get; } = Color.Parse("#244EEB");
    public static Color DarkAccent { get; } = Color.Parse("#91A9FF");
    public static Uri? SupportUrl { get; } = null;
    public static Uri AssetUri(string path) => new($"avares://{typeof(Product).Assembly.GetName().Name}/Assets/{path}");

    private static readonly Lazy<Bitmap> LightMark = new(() => LoadMark("light"));
    private static readonly Lazy<Bitmap> DarkMark = new(() => LoadMark("dark"));
    public static Bitmap Mark(bool dark) => (dark ? DarkMark : LightMark).Value;

    private static Bitmap LoadMark(string theme)
    {
        using var stream = AssetLoader.Open(AssetUri($"Brand/mark-{theme}.png"));
        return Bitmap.DecodeToWidth(stream, 96, BitmapInterpolationMode.HighQuality);
    }

    public static WindowIcon CreateIcon(bool dark)
    {
        if (OperatingSystem.IsMacOS()) return new WindowIcon(Mark(dark));
        using var stream = AssetLoader.Open(AssetUri(dark ? "Brand/mark-dark.ico" : "Brand/mark.ico"));
        return new WindowIcon(stream);
    }
}
