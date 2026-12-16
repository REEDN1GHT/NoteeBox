using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.Styling;

namespace NoteeBox.Desktop.Notes;

public partial class NoteReminderWindow : Window
{
    private readonly Action? _open;

    public NoteReminderWindow()
    {
        InitializeComponent();
        BrandMark.Source = Product.Mark(ActualThemeVariant == ThemeVariant.Dark);
        ActualThemeVariantChanged += (_, _) => BrandMark.Source = Product.Mark(ActualThemeVariant == ThemeVariant.Dark);
        SizeChanged += (_, _) => PlaceBottomRight();
    }

    internal NoteReminderWindow(string text, Action open) : this()
    {
        _open = open;
        UpdateText(text);
    }

    internal void UpdateText(string text) => NoteText.Text = text;

    private void OnClose(object? sender, RoutedEventArgs e) => Close();

    private void OnOpen(object? sender, RoutedEventArgs e)
    {
        Close();
        _open?.Invoke();
    }

    private void PlaceBottomRight()
    {
        if (Screens.Primary is not { } screen)
            return;
        const int margin = 12;
        var area = screen.WorkingArea;
        var width = (int)Math.Ceiling(Bounds.Width * screen.Scaling);
        var height = (int)Math.Ceiling(Bounds.Height * screen.Scaling);
        Position = new PixelPoint(area.Right - width - margin, area.Bottom - height - margin);
    }
}
