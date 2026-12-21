using Avalonia;
using Avalonia.Controls;
using Avalonia.Styling;

namespace NoteeBox.Desktop.Notes;

public sealed partial class NoteReminderWindow : Window
{
    public NoteReminderWindow()
    {
        InitializeComponent();
        ProductName.Text = Product.DisplayName;
        RefreshIcon();
        ActualThemeVariantChanged += (_, _) => RefreshIcon();
        Dismiss.Click += (_, _) => Close();
        Opened += (_, _) => AnchorToWorkArea();
        SizeChanged += (_, _) => AnchorToWorkArea();
    }

    internal NoteReminderWindow(string message, Action navigate) : this()
    {
        UpdateText(message);
        ReadNote.Click += (_, _) =>
        {
            Close();
            navigate();
        };
    }

    internal void UpdateText(string message)
    {
        Message.Text = message;
        ToolTip.SetTip(Message, message.Length > 120 ? message : null);
    }

    private void RefreshIcon() => Logo.Source = Product.Mark(ActualThemeVariant == ThemeVariant.Dark);

    private void AnchorToWorkArea()
    {
        var monitor = Screens.Primary;
        if (monitor is null || ClientSize.Height <= 0) return;
        var safe = monitor.WorkingArea;
        var scale = OperatingSystem.IsMacOS() ? 1 : monitor.Scaling;
        var extent = PixelSize.FromSize(new Size(ClientSize.Width + 18, ClientSize.Height + 18), scale);
        Position = new PixelPoint(safe.X + Math.Max(0, safe.Width - extent.Width),
                                  safe.Y + Math.Max(0, safe.Height - extent.Height));
    }
}
