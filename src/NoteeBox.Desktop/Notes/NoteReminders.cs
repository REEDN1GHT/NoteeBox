using Avalonia.Controls;
using Avalonia.Threading;
using Microsoft.Extensions.Logging;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Notes;

/// <summary>Shows pending reminders while the application is open, including reminders missed while it was closed.</summary>
internal sealed class NoteReminders(NotesStore store, Action<NoteItem> openNote, ILogger log, Texts text) : IDisposable
{
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromSeconds(5) };
    private (NoteItem Note, NoteReminderWindow Window)? _visible;
    private bool _disposed;
    private DateTimeOffset _retryAt;

    public void Start()
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        if (_timer.IsEnabled)
            return;

        _timer.Tick += Tick;
        _timer.Start();
        Tick(this, EventArgs.Empty);
    }

    private void Tick(object? sender, EventArgs e)
    {
        var now = DateTimeOffset.UtcNow;
        if (now < _retryAt)
            return;

        try
        {
            var pending = store.GetDueReminders(now);
            if (_visible is { } current)
            {
                var matching = pending.FirstOrDefault(candidate =>
                    candidate.Id == current.Note.Id && candidate.ReminderAt == current.Note.ReminderAt);
                if (matching is not null)
                {
                    if (matching.Text != current.Note.Text)
                        current.Window.UpdateText(matching.Text);
                    _visible = (matching, current.Window);
                    return;
                }

                current.Window.Close();
            }

            if (pending.FirstOrDefault() is not { ReminderAt: { } due } note)
                return;

            var notice = new NoteReminderWindow(note.Text, () => OpenCurrentNote(note.Id));
            notice.Closing += (_, args) =>
            {
                if (!_disposed && args.CloseReason == WindowCloseReason.WindowClosing)
                    Acknowledge(note.Id, due);
            };
            notice.Closed += (_, _) => _visible = null;
            _visible = (note, notice);
            notice.Show();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidOperationException)
        {
            _visible = null;
            Retry(ex, now);
        }
    }

    private void OpenCurrentNote(Guid id)
    {
        try
        {
            if (store.GetSnapshot().Notes.FirstOrDefault(note => note.Id == id) is { } note)
                openNote(note);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            Retry(ex, DateTimeOffset.UtcNow);
        }
    }

    private void Acknowledge(Guid id, DateTimeOffset due)
    {
        var now = DateTimeOffset.UtcNow;
        try
        {
            store.TryMarkReminderDelivered(id, due, now);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            Retry(ex, now);
        }
    }

    private void Retry(Exception error, DateTimeOffset now)
    {
        _retryAt = now.AddMinutes(1);
        log.LogWarning(error, "{Message}", text["notes.write_error"]);
    }

    public void Dispose()
    {
        if (_disposed)
            return;

        _disposed = true;
        _timer.Stop();
        _timer.Tick -= Tick;
        _visible?.Window.Close();
    }
}
