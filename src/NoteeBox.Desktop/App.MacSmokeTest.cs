using Avalonia.Controls.ApplicationLifetimes;
using NoteeBox.Desktop.Notes;
using NoteeBox.Desktop.Sync;

namespace NoteeBox.Desktop;

public partial class App
{
    // Run from the packaged app in CI, always with a new, isolated profile.
    private async void RunMacSmokeTest(IClassicDesktopStyleApplicationLifetime desktop)
    {
        static void Verify(bool success, string name)
        {
            if (!success) throw new InvalidOperationException(name);
            Console.WriteLine("OK " + name);
        }

        try
        {
            Verify(_settings?.IsVisible == true && _tray?.IsVisible == true, "Settings and menu bar");
            Verify(!_shortcut.Failed && _shortcut.CursorPosition() is not null, "Carbon shortcut and cursor");
            _shortcut.Recording = true;
            _shortcut.Recording = false;
            Verify(!_shortcut.Failed, "Re-register shortcut");
            var probe = Environment.GetCommandLineArgs().Contains("--probe-fullscreen");
            async Task WaitForProbe(string marker)
            {
                Console.WriteLine(marker);
                if (await Task.Run(Console.ReadLine).WaitAsync(TimeSpan.FromSeconds(30)) is null)
                    throw new InvalidOperationException("Probe disconnected");
            }
            if (probe) await WaitForProbe("WAIT_FULLSCREEN");
            ShowRing(_shortcut.CursorPosition());
            Verify(_ring.IsVisible, "Radial menu");
            await Task.Delay(350);
            Verify(_ring.IsVisible, "Native ring level, all Spaces and fullscreen overlay");
            if (probe) await WaitForProbe("CHECK_FULLSCREEN");
            _ring.Close();
            var space = _store.AddSpace("Smoke test");
            var item = _store.AddNote(space.Id, "# Local **test**\n- [x] [Note](https://example.org)\n\n> text", null, DateTimeOffset.UtcNow.AddDays(1));
            var editor = new NotesWindow(_store, _text, space);
            editor.Show();
            editor.SelectNote(item.Id);
            editor.SetPreview(true);
            var reminder = new NoteReminderWindow(item.Text, () => { });
            reminder.Show();
            Verify(editor.IsVisible && reminder.IsVisible, "Note editor and reminder");
            await Task.Delay(250);
            reminder.Close();
            editor.Close();
            var drive = new DriveWindow(_text, _backups, _drive);
            drive.Show();
            Verify(drive.IsVisible && DriveClient.Configured()?.IsComplete == true, "Google Drive configuration");
            await Task.Delay(250);
            drive.Close();
            var root = await _dashboard.StartAsync();
            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
            Verify((await http.GetStringAsync(root)).Contains("board.js"), "Calendar and board HTML");
            Verify((await http.GetStringAsync(new Uri(root, "board.js"))).Contains("NoteeBoxBoard"), "Board script");
            if (Environment.GetCommandLineArgs().Contains("--probe-login") &&
                Environment.GetEnvironmentVariable("GITHUB_ACTIONS") == "true")
            {
                Verify(LoginStartup.Read() != LoginState.On, "Clean login profile");
                var status = LoginStartup.TestRegistration(true);
                Verify(status is LoginState.On or LoginState.Approval, "Register login item: " + status);
                Verify(LoginStartup.TestRegistration(false) == LoginState.Off, "Unregister login item");
            }
            Console.WriteLine("NOTEEBOX_MAC_SMOKE_OK");
            desktop.Shutdown(0);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine(ex);
            desktop.Shutdown(1);
        }
    }
}
