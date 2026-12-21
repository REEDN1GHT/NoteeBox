using Avalonia;
using Avalonia.Controls;
using Avalonia.Layout;
using Avalonia.Media;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Notes;

internal sealed class NoteWindows(Texts text, NotesStore store)
{
    private readonly Dictionary<Guid, NotesWindow> _editors = [];
    private NoteSpaceWindow? _addSpace;

    internal void RefreshSynced()
    {
        foreach (var editor in _editors.Values) editor.RefreshSynced();
    }

    public void ShowSpace(Guid id, Guid? noteId = null, PixelPoint? near = null)
    {
        try
        {
            var space = store.GetSnapshot().Spaces.FirstOrDefault(candidate => candidate.Id == id);
            if (space is null)
            {
                ShowError(text["notes.missing"]);
                return;
            }

            if (!_editors.TryGetValue(id, out var window))
            {
                window = new NotesWindow(store, text, space);
                _editors.Add(id, window);
                window.Closed += (_, _) => _editors.Remove(id);
                ShowNear(window, near);
            }

            BringForward(window);
            if (noteId is { } selected)
                window.SelectNote(selected);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            ShowError(text["notes.read_error"]);
        }
    }

    public void ShowAddSpace(PixelPoint? near = null)
    {
        if (_addSpace is { } existing)
        {
            BringForward(existing);
            return;
        }

        var window = new NoteSpaceWindow(store, text);
        _addSpace = window;
        window.Closed += (_, _) =>
        {
            _addSpace = null;
            if (window.CreatedSpace is { } created)
                ShowSpace(created.Id, near: near);
        };
        ShowNear(window, near);
        BringForward(window);
    }

    public void ShowError(string message)
    {
        var close = new Button { Content = text["common.close"], HorizontalAlignment = HorizontalAlignment.Right, IsCancel = true };
        var window = new Window
        {
            Title = Product.DisplayName,
            Width = 370,
            SizeToContent = SizeToContent.Height,
            CanResize = false,
            WindowStartupLocation = WindowStartupLocation.CenterScreen,
            Content = new StackPanel
            {
                Margin = new Thickness(20),
                Spacing = 16,
                Children =
                {
                    new TextBlock { Text = message, TextWrapping = TextWrapping.Wrap },
                    close,
                },
            },
        };
        close.Click += (_, _) => window.Close();
        window.Show();
        window.Activate();
        close.Focus();
    }

    private static void BringForward(Window window)
    {
        if (window.WindowState == WindowState.Minimized)
            window.WindowState = WindowState.Normal;
        window.Activate();
    }

    private static void ShowNear(Window window, PixelPoint? cursor)
    {
        if (cursor is { } at && (window.Screens.ScreenFromPoint(at) ?? window.Screens.Primary) is { } screen)
        {
            var scale = OperatingSystem.IsMacOS() ? 1 : screen.Scaling;
            var area = screen.WorkingArea;
            var width = (int)Math.Ceiling(window.Width * scale);
            var height = (int)Math.Ceiling(window.Height * scale);
            window.WindowStartupLocation = WindowStartupLocation.Manual;
            window.Position = new PixelPoint(
                Math.Clamp(at.X - width / 2, area.X, Math.Max(area.X, area.Right - width)),
                Math.Clamp(at.Y - height / 2, area.Y, Math.Max(area.Y, area.Bottom - height)));
        }
        window.Show();
    }
}
