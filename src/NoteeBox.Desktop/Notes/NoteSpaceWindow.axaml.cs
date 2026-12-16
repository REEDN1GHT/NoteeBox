using Avalonia.Controls;
using Avalonia.Interactivity;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Notes;

public partial class NoteSpaceWindow : Window
{
    private readonly NotesStore? _store;
    private readonly Texts? _text;

    public NoteSpaceWindow()
    {
        InitializeComponent();
        NameBox.MaxLength = NotesStore.MaxSpaceNameLength;
        Opened += (_, _) => NameBox.Focus();
    }

    internal NoteSpaceWindow(NotesStore store, Texts loc) : this()
    {
        _store = store;
        _text = loc;
    }

    public NoteSpace? CreatedSpace { get; private set; }

    private void OnSave(object? sender, RoutedEventArgs e)
    {
        if (_store is null || _text is null)
            return;
        if (string.IsNullOrWhiteSpace(NameBox.Text))
        {
            ShowError(_text["notes.space_required"]);
            return;
        }
        try
        {
            CreatedSpace = _store.AddSpace(NameBox.Text);
            Close();
        }
        catch (ArgumentException)
        {
            ShowError(_text["notes.space_duplicate"]);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            ShowError(_text["notes.write_error"]);
        }
    }

    private void ShowError(string message)
    {
        Error.Text = message;
        Error.IsVisible = true;
        NameBox.Focus();
    }

    private void OnCancel(object? sender, RoutedEventArgs e) => Close();
}
