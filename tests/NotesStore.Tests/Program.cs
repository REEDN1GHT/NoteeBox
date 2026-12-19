using NoteeBox.Desktop.Data;

var profile = Directory.CreateTempSubdirectory("NoteeBox-test-");
try
{
    BoardRoundTrip.Run(profile.FullName);
    var store = new NotesStore(profile.FullName);
    Check(store.GetSnapshot() is { Spaces.Count: 0, Notes.Count: 0 }, "Empty new profile");
    var home = store.AddSpace("Home");
    var work = store.AddSpace("Work");
    var now = DateTimeOffset.UtcNow;
    var note = store.AddNote(home.Id, "One", now.AddDays(1), now);
    var read = store.SetNoteState(note.Id, note.UpdatedAt, true, null);
    Check(store.GetDueReminders(now).Single().IsRead, "Reading keeps the reminder active");
    var muted = store.SetNoteState(note.Id, read.UpdatedAt, null, true);
    Check(store.GetDueReminders(now).Count == 0 && muted.ReminderAt == now, "Mute keeps the reminder time");
    var edited = store.UpdateNote(note.Id, home.Id, "Edited", note.ScheduledAt, now, muted.UpdatedAt);
    Check(edited.ReminderMuted && edited.CreatedAt == note.CreatedAt, "Text edit preserves mute and creation order");
    Reject<InvalidOperationException>(() => store.DeleteNote(note.Id, note.UpdatedAt));
    var before = store.GetSnapshot();
    store.AddNote(home.Id, "Two", null, null);
    Reject<InvalidOperationException>(() => store.DeleteSpace(home.Id, before.Revision, true, null, null));
    var revision = store.GetSnapshot().Revision;
    Reject<ArgumentException>(() => store.DeleteSpace(home.Id, revision, false, home.Id, null));
    Reject<ArgumentException>(() => store.DeleteSpace(home.Id, revision, false, null, null));
    Reject<ArgumentException>(() => store.DeleteSpace(home.Id, revision, true, work.Id, null));
    Reject<KeyNotFoundException>(() => store.DeleteSpace(home.Id, revision, false, Guid.NewGuid(), null));
    store.DeleteSpace(home.Id, revision, false, work.Id, null);
    store = new NotesStore(profile.FullName);
    var moved = store.GetSnapshot();
    Check(moved.Spaces.Single() == work && moved.Notes.Count == 2 && moved.Notes.All(n => n.SpaceId == work.Id),
        "Transfer survives restart and includes all notes");
    var first = moved.Notes.Single(n => n.Id == note.Id);
    Check(first.IsRead && first.ReminderMuted && first.ScheduledAt == note.ScheduledAt, "Transfer preserves flags and schedule");
    store.SetNoteState(first.Id, first.UpdatedAt, null, false);
    Check(store.GetDueReminders(now).Single().Id == first.Id, "Resume notifications");
    Check(store.TryMarkReminderDelivered(first.Id, now, now), "Deliver once");
    var archive = store.DeleteSpace(work.Id, store.GetSnapshot().Revision, false, null, "Archive");
    Check(archive.Spaces.Single().Name == "Archive" && archive.Notes.Count == 2 && store.GetDueReminders(now).Count == 0,
        "Move the last space without duplicating notifications");
    store.DeleteSpace(archive.Spaces.Single().Id, archive.Revision, true, null, null);
    Check(new NotesStore(profile.FullName).GetSnapshot() is { Spaces.Count: 0, Notes.Count: 0 }, "Explicit purge");

    var path = Path.Combine(profile.FullName, "notes.json");
    File.WriteAllText(path, $$"""
        {"spaces":[{"id":"{{home.Id}}","name":"Old"}],
         "notes":[{"id":"{{note.Id}}","spaceId":"{{home.Id}}","text":"Legacy","completed":true,
                   "createdAt":"{{now:O}}","updatedAt":"{{now:O}}","reminderAt":"{{now:O}}"}]}
        """);
    var legacy = new NotesStore(profile.FullName);
    Check(legacy.GetSnapshot().Notes.Single() is { IsRead: true, ReminderMuted: true }
        && legacy.GetDueReminders(now).Count == 0, "Legacy completed notes stay quiet");
}
finally
{
    profile.Delete(recursive: true);
}

static void Check(bool success, string label)
{
    if (!success) throw new Exception(label);
    Console.WriteLine($"OK {label}");
}

static void Reject<T>(Action action) where T : Exception
{
    try { action(); }
    catch (T) { return; }
    throw new Exception($"Expected {typeof(T).Name}");
}
