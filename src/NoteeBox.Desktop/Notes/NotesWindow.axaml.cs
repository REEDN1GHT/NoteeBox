using Avalonia.Controls;
using Avalonia.Controls.Documents;
using Avalonia.Media;
using Avalonia.Input;
using Avalonia.Interactivity;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Notes;

public partial class NotesWindow : Window
{
    private readonly NotesStore? _store;
    private readonly Texts? _text;
    private NoteSpace? _space;
    private NoteItem? _selectedNote;
    private IReadOnlyList<NotesRow> _rows = [];
    private bool _updatingSelection;
    private bool _loadingEditor;

    public NotesWindow()
    {
        InitializeComponent();
        NoteText.MaxLength = NotesStore.MaxNoteTextLength;
        Opened += (_, _) => NoteText.Focus();
        Activated += (_, _) => RefreshRows(reloadCleanEditor: true);
        SearchBox.TextChanging += (_, _) => ApplySearch();
        NoteText.TextChanged += (_, _) => EditChanged();
        HasSchedule.IsCheckedChanged += (_, _) => EditChanged();
        HasReminder.IsCheckedChanged += (_, _) => EditChanged();
        ScheduleDate.SelectedDateChanged += (_, _) => EditChanged();
        ReminderDate.SelectedDateChanged += (_, _) => EditChanged();
        ScheduleTime.SelectedTimeChanged += (_, _) => EditChanged();
        ReminderTime.SelectedTimeChanged += (_, _) => EditChanged();
        AddHandler(KeyDownEvent, OnKeyDown, RoutingStrategies.Tunnel);
    }

    internal NotesWindow(NotesStore store, Texts loc, NoteSpace space) : this()
    {
        _store = store;
        _text = loc;
        BuildToolbar(loc);
        _space = space;
        LoadEditor(null);
        RefreshRows();
    }

    internal void SelectNote(Guid id)
    {
        RefreshRows(reloadCleanEditor: true);
        if (_rows.FirstOrDefault(row => row.Note.Id == id) is not { } row || !TryLeaveEditor(id))
            return;
        if (!NoteList.Items.Contains(row))
            SearchBox.Clear();
        if (_selectedNote?.Id != id)
            LoadEditor(row.Note);
        SelectCurrentRow();
    }

    internal void RefreshSynced() => RefreshRows(reloadCleanEditor: true);

    private void RefreshRows(bool reloadCleanEditor = false)
    {
        if (_store is null || _text is null || _space is null)
            return;
        try
        {
            var snapshot = _store.GetSnapshot();
            var currentSpace = snapshot.Spaces.FirstOrDefault(space => space.Id == _space.Id);
            if (currentSpace is null)
            {
                Save.IsEnabled = false;
                SetStatus("notes.missing", error: true);
                return;
            }
            _space = currentSpace;
            SpaceName.Text = currentSpace.Name;
            Title = _text.Format("notes.space_title", currentSpace.Name);
            _rows = snapshot.Notes.Where(note => note.SpaceId == currentSpace.Id)
                .OrderByDescending(note => note.CreatedAt)
                .Select(note => new NotesRow(note, _text))
                .ToArray();

            if (reloadCleanEditor && _selectedNote is { } selected && !EditorChanged())
            {
                var latest = _rows.FirstOrDefault(row => row.Note.Id == selected.Id)?.Note;
                if (latest != selected)
                {
                    var searching = SearchBox.IsFocused;
                    LoadEditor(latest);
                    if (searching) SearchBox.Focus();
                }
            }

            ApplySearch();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            SetStatus("notes.read_error", error: true);
        }
    }

    private void ApplySearch()
    {
        var search = new NoteSearch(SearchBox.Text);
        var visible = search.IsEmpty ? _rows : _rows.Where(row => search.Matches(row.Note.Text)).ToArray();
        Empty.Text = _text?[_rows.Count == 0 ? "notes.empty" : "notes.no_matches"];
        Empty.IsVisible = visible.Count == 0;
        NoteList.IsVisible = !Empty.IsVisible;
        SelectCurrentRow(visible);
    }

    private void SelectCurrentRow(IReadOnlyList<NotesRow>? visible = null)
    {
        // Filtering can hide the open note. Keep the editor and its draft intact.
        _updatingSelection = true;
        try
        {
            if (visible is not null)
                NoteList.ItemsSource = visible;
            NoteList.SelectedItem = NoteList.Items.OfType<NotesRow>().FirstOrDefault(row => row.Note.Id == _selectedNote?.Id);
        }
        finally
        {
            _updatingSelection = false;
        }
    }

    private void OnClearSearch(object? sender, RoutedEventArgs e)
    {
        SearchBox.Clear();
        SearchBox.Focus();
    }

    private void OnSelectionChanged(object? sender, SelectionChangedEventArgs e)
    {
        if (_updatingSelection || NoteList.SelectedItem is not NotesRow row)
            return;
        if (TryLeaveEditor(row.Note.Id))
            LoadEditor(row.Note);
        else
            SelectCurrentRow();
    }

    private void OnNewNote(object? sender, RoutedEventArgs e)
    {
        if (!TryLeaveEditor(null))
            return;
        SearchBox.Clear();
        if (_selectedNote is not null)
        {
            LoadEditor(null);
            SelectCurrentRow();
        }
        SetPreview(false);
        NoteText.Focus();
    }

    private bool TryLeaveEditor(Guid? next)
    {
        if (next == _selectedNote?.Id || !EditorChanged())
            return true;
        SetStatus("notes.unsaved", error: true);
        return false;
    }

    private void LoadEditor(NoteItem? note)
    {
        _loadingEditor = true;
        SetPreview(false);
        _selectedNote = note;
        NoteText.Text = note?.Text ?? "";
        var defaults = DateTimeOffset.Now.AddHours(1);
        SetMoment(HasSchedule, ScheduleDate, ScheduleTime, note?.ScheduledAt, defaults);
        SetMoment(HasReminder, ReminderDate, ReminderTime, note?.ReminderAt, defaults);
        if (note?.ReminderMuted == true)
            HasReminder.IsChecked = false;
        EditorHeading.Text = _text?[note is null ? "notes.new_note" : "notes.edit_note"];
        SetStatus(null);
        _loadingEditor = false;
        EditChanged();
    }

    private void TogglePreview(object? sender, RoutedEventArgs e) => SetPreview(!PreviewScroll.IsVisible);

    internal void SetPreview(bool preview)
    {
        LinkBar.IsVisible = false;
        FormatTools.IsVisible = !preview;
        PreviewScroll.IsVisible = preview;
        NoteText.IsVisible = !preview;
        PreviewButton.Content = _text?[preview ? "notes.write" : "notes.preview"];
        MarkdownPreview.Children.Clear();
        if (!preview)
        {
            if (IsVisible) NoteText.Focus();
            return;
        }
        PreviewScroll.Offset = default;
        foreach (var line in NoteMarkdown.Parse(NoteText.Text ?? ""))
        {
            var block = new SelectableTextBlock
            {
                TextWrapping = TextWrapping.Wrap,
                FontSize = line.Heading switch { 0 => 14, 1 => 23, 2 => 19, _ => 16 },
                FontWeight = line.Heading > 0 ? FontWeight.SemiBold : FontWeight.Normal,
                Margin = new Avalonia.Thickness(line.Indent * 15, 0, 0, 0)
            };
            var inlines = block.Inlines!;
            if (line.Quote) inlines.Add(new Run("│ "));
            if (line.Marker.Length > 0) inlines.Add(new Run(line.Marker + " "));
            foreach (var part in line.Parts)
            {
                if (part.Link != null)
                {
                    var link = new HyperlinkButton { Content = part.Text, NavigateUri = new Uri(part.Link),
                        Padding = default, MinHeight = 0, MaxWidth = 300 };
                    ToolTip.SetTip(link, part.Link);
                    inlines.Add(new InlineUIContainer { Child = link });
                    continue;
                }
                var run = new Run(part.Text);
                if (part.Bold) run.FontWeight = FontWeight.Bold;
                if (part.Italic || line.Quote) run.FontStyle = FontStyle.Italic;
                if (part.Strike) run.TextDecorations = TextDecorations.Strikethrough;
                if (part.Code)
                {
                    run.FontFamily = new FontFamily(OperatingSystem.IsMacOS() ? "Menlo" : "Consolas");
                    run.Background = new SolidColorBrush(Color.FromArgb(32, 114, 139, 221));
                }
                inlines.Add(run);
            }
            MarkdownPreview.Children.Add(block);
        }
    }

    private static void SetMoment(CheckBox enabled, DatePicker date, TimePicker time, DateTimeOffset? existing,
        DateTimeOffset defaults)
    {
        var value = (existing ?? defaults).ToLocalTime();
        if (value < date.MinYear)
            date.MinYear = value;
        if (value > date.MaxYear)
            date.MaxYear = value;
        date.SelectedDate = value;
        time.SelectedTime = existing is null ? new TimeSpan(value.Hour, value.Minute, 0) : value.TimeOfDay;
        enabled.IsChecked = existing is not null;
    }

    private static bool TryMoment(CheckBox enabled, DatePicker date, TimePicker time, DateTimeOffset? previous,
        out DateTimeOffset? moment)
    {
        moment = null;
        if (enabled.IsChecked != true)
            return true;
        if (date.SelectedDate is not { } day || time.SelectedTime is not { } clock)
            return false;
        var wallTime = day.Date + clock;
        if (TimeZoneInfo.Local.IsInvalidTime(wallTime))
            return false;
        if (previous is { } existing && existing.LocalDateTime == wallTime)
        {
            moment = existing;
            return true;
        }
        try
        {
            moment = new DateTimeOffset(wallTime, TimeZoneInfo.Local.GetUtcOffset(wallTime)).ToUniversalTime();
            return true;
        }
        catch (ArgumentException)
        {
            return false;
        }
    }

    private bool EditorChanged() =>
        !string.Equals(NoteText.Text?.Trim() ?? "", _selectedNote?.Text ?? "", StringComparison.Ordinal) ||
        !TryMoment(HasSchedule, ScheduleDate, ScheduleTime, _selectedNote?.ScheduledAt, out var schedule) ||
        schedule != _selectedNote?.ScheduledAt ||
        !TryMoment(HasReminder, ReminderDate, ReminderTime, _selectedNote?.ReminderAt, out var reminder) ||
        reminder != (_selectedNote?.ReminderMuted == true ? null : _selectedNote?.ReminderAt);

    private void EditChanged()
    {
        if (_loadingEditor)
            return;
        ScheduleFields.IsVisible = HasSchedule.IsChecked == true;
        ReminderFields.IsVisible = HasReminder.IsChecked == true;
        Discard.IsVisible = EditorChanged();
    }

    private void OnDiscard(object? sender, RoutedEventArgs e)
    {
        RefreshRows();
        LoadEditor(_rows.FirstOrDefault(row => row.Note.Id == _selectedNote?.Id)?.Note);
        SelectCurrentRow();
    }

    private void OnSave(object? sender, RoutedEventArgs e) => SaveNote();

    private void SaveNote()
    {
        if (_store is null || _space is null || !Save.IsEnabled)
            return;
        if (string.IsNullOrWhiteSpace(NoteText.Text))
        {
            SetPreview(false);
            SetStatus("notes.text_required", error: true);
            NoteText.Focus();
            return;
        }
        if (!TryMoment(HasSchedule, ScheduleDate, ScheduleTime, _selectedNote?.ScheduledAt, out var schedule) ||
            !TryMoment(HasReminder, ReminderDate, ReminderTime, _selectedNote?.ReminderAt, out var reminder))
        {
            SetStatus("notes.time_invalid", error: true);
            return;
        }
        try
        {
            // Editing text while a reminder is muted must keep the original time.
            var keepMuted = _selectedNote?.ReminderMuted == true && reminder is null;
            var saved = _selectedNote is { } editing
                ? _store.UpdateNote(editing.Id, _space.Id, NoteText.Text, schedule,
                    keepMuted ? editing.ReminderAt : reminder, editing.UpdatedAt, keepMuted)
                : _store.AddNote(_space.Id, NoteText.Text, schedule, reminder);
            LoadEditor(saved);
            RefreshRows();
            SetStatus("notes.saved");
        }
        catch (KeyNotFoundException)
        {
            SetStatus("notes.missing", error: true);
        }
        catch (InvalidOperationException)
        {
            Discard.IsVisible = true;
            SetStatus("notes.conflict", error: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException)
        {
            SetStatus("notes.write_error", error: true);
        }
    }

    private void OnKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.Key == Key.F && e.KeyModifiers is KeyModifiers.Control or KeyModifiers.Meta)
        {
            e.Handled = true;
            SearchBox.Focus();
            SearchBox.SelectAll();
            return;
        }
        if (SearchBox.IsFocused && e.Key == Key.Escape)
        {
            e.Handled = true;
            SearchBox.Clear();
            return;
        }
        if (SearchBox.IsFocused && e.Key == Key.Enter && e.KeyModifiers == KeyModifiers.None)
        {
            e.Handled = true;
            if (NoteList.ItemCount > 0 && NoteList.Items[0] is NotesRow first && TryLeaveEditor(first.Note.Id))
            {
                NoteList.SelectedIndex = 0;
                SetPreview(false);
            }
            return;
        }
        if (LinkBar.IsVisible && e.Key is Key.Escape or Key.Enter && !SearchBox.IsFocused)
        {
            e.Handled = true;
            if (e.Key == Key.Enter) ApplyFormat("link", LinkAddress.Text ?? "");
            else DismissLink();
            return;
        }
        if (NoteText.IsFocused && e.Key is Key.B or Key.I or Key.K &&
            (e.KeyModifiers == KeyModifiers.Control || e.KeyModifiers == KeyModifiers.Meta))
        {
            e.Handled = true;
            ApplyFormat(e.Key switch { Key.B => "bold", Key.I => "italic", _ => "link" });
            return;
        }
        if (e.Key == Key.P && e.KeyModifiers.HasFlag(KeyModifiers.Shift) &&
            (e.KeyModifiers.HasFlag(KeyModifiers.Control) || e.KeyModifiers.HasFlag(KeyModifiers.Meta)))
        {
            e.Handled = true;
            SetPreview(!PreviewScroll.IsVisible);
            return;
        }
        if (e.Key == Key.Enter && (e.KeyModifiers.HasFlag(KeyModifiers.Control)
            || OperatingSystem.IsMacOS() && e.KeyModifiers.HasFlag(KeyModifiers.Meta)))
        {
            e.Handled = true;
            SaveNote();
        }
    }

    private void SetStatus(string? key, bool error = false)
    {
        Status.Text = key is null ? null : _text?[key];
        Status.Classes.Set("danger", error);
    }

    private void OnClose(object? sender, RoutedEventArgs e) => Close();
}

public sealed class NotesRow
{
    private readonly Texts _text;

    internal NotesRow(NoteItem note, Texts text)
    {
        Note = note;
        _text = text;
    }

    public NoteItem Note { get; }
    public string Preview => string.Join(" ", NoteMarkdown.Parse(Note.Text[..Math.Min(256, Note.Text.Length)])
        .Select(line => string.Concat(line.Parts.Select(part => part.Text))));

    public string Details => string.Join(" · ", new[]
    {
        Note.IsRead ? _text["notes.read"] : null,
        Note.ScheduledAt is { } date && date != Note.ReminderAt ? _text.Format("notes.scheduled_on", date.ToLocalTime().ToString("g")) : null,
        Note.ReminderAt is { } time ? _text.Format(Note.ReminderMuted ? "notes.reminder_muted" : "notes.reminder_on", time.ToLocalTime().ToString("g")) : null,
    }.OfType<string>());
}
