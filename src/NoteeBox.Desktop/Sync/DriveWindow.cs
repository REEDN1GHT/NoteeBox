using System.Security.Cryptography;
using System.Text.Json;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Platform.Storage;

namespace NoteeBox.Desktop.Sync;

internal sealed class DriveWindow : Window
{
    private readonly DriveSync _drive;
    private DriveLogin _login => _drive.Login;
    private readonly TextBlock _syncState = Label("");
    private readonly Button _toggle;
    private readonly Button _now;
    private readonly WrapPanel _syncActions;
    private readonly LocalDriveClient _clients = LocalDriveClient.ForCurrentUser();
    private readonly BackupService _service;
    private readonly Texts _text;
    private readonly CancellationTokenSource _lifetime = new();
    private readonly StackPanel _form = new() { Spacing = 12 };
    private readonly TextBlock _status = Label("");
    private readonly TextBox _password = new() { PasswordChar = '●', MaxLength = 256 };
    private readonly TextBox _repeat = new() { PasswordChar = '●', MaxLength = 256 };
    private readonly TextBox _unlock = new() { PasswordChar = '●', MaxLength = 256 };
    private readonly ComboBox _entries = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
    private readonly TabControl _tabs;
    private readonly StackPanel _preview = new() { Spacing = 8 };
    private readonly Button _review;
    private IBackupStorage _storage = null!;
    private string T(string key) => _text["drive." + key];

    internal DriveWindow(Texts text, BackupService service, DriveSync drive)
    {
        _text = text;
        _service = service;
        _drive = drive;
        _toggle = ActionButton("enable", async _ =>
        {
            if (_drive.Status.Enabled) await _drive.DisableAsync();
            else await _drive.RunAsync(true, CancellationToken.None);
        }, true);
        _now = ActionButton("now", _ => _drive.RunAsync(false, CancellationToken.None));
        _toggle.Margin = new Thickness(0, 0, 8, 4);
        _syncActions = new WrapPanel { Children = { _toggle, _now } };
        _drive.Changed += SyncChanged;
        Title = $"{Product.DisplayName} · {T("title")}";
        Width = 530;
        Height = 670;
        MinWidth = 390;
        MinHeight = 340;
        WindowStartupLocation = WindowStartupLocation.CenterOwner;
        _password.PlaceholderText = T("key");
        _unlock.PlaceholderText = T("key");
        _repeat.PlaceholderText = T("repeat");
        _review = ActionButton("preview", PreviewAsync);
        _entries.SelectionChanged += (_, _) => ClearPreview();
        _unlock.TextChanged += (_, _) => ClearPreview();
        var tip = Label(T("warning"));
        tip.Classes.Add("caption");
        _review.Margin = new Thickness(0, 0, 8, 6);
        var create = new StackPanel { Spacing = 12, Children =
            { tip, _password, _repeat, ActionButton("save", BackupAsync, true) } };
        var restore = new StackPanel { Spacing = 12, Children =
        {
            _entries, _unlock,
            new WrapPanel { Children = { _review, ActionButton("refresh", RefreshAsync) } }, _preview
        } };
        _tabs = new TabControl { Items =
        {
            new TabItem { Header = T("save"), Content = create },
            new TabItem { Header = T("restore"), Content = restore }
        } };
        _tabs.SelectionChanged += (sender, args) =>
        {
            if (args.Source != sender) return;
            ClearSecrets();
            Status("");
        };
        _status.Classes.Add("caption");
        var heading = Label(T("title"));
        heading.FontSize = 23;
        heading.FontWeight = FontWeight.Bold;
        var layout = new DockPanel { Margin = new Thickness(24) };
        DockPanel.SetDock(_status, Dock.Bottom);
        _status.Margin = new Thickness(0, 12, 0, 0);
        layout.Children.Add(_status);
        layout.Children.Add(new ScrollViewer { Content = new StackPanel
            { Spacing = 14, Children = { heading, Label(T("intro")), _form } } });
        Content = layout;
        Closed += (_, _) =>
        {
            _drive.Changed -= SyncChanged;
            _lifetime.Cancel();
            ClearSecrets();
        };
        Choose();
    }

    private static TextBlock Label(string value) => new() { Text = value, TextWrapping = TextWrapping.Wrap };

    private Button ActionButton(string key, Func<CancellationToken, Task> action, bool primary = false)
    {
        var button = new Button { Content = T(key) };
        if (primary) button.Classes.Add("primary");
        button.Click += async (_, _) =>
        {
            if (!_form.IsEnabled) return;
            _form.IsEnabled = false;
            Status(T("busy"));
            try
            {
                await action(_lifetime.Token);
                if (_status.Text == T("busy")) Status("");
            }
            catch (DriveError error)
            {
                if (error.Key is "expired" or "missingSecret" or "wrongClient") Choose();
                var code = error.Status == 0 ? "" : $" (HTTP {error.Status})";
                Status(T(error.Key) + code, true);
            }
            catch (Exception ex)
            {
                Status(T(ex switch
                {
                    OperationCanceledException => "cancel",
                    HttpRequestException => "network",
                    AuthenticationTagMismatchException => "bad",
                    CryptographicException => "accountError",
                    InvalidDataException or JsonException or ArgumentException => "invalid",
                    _ => "failed"
                }), true);
            }
            finally { _form.IsEnabled = true; }
        };
        return button;
    }

    private void Status(string value, bool error = false)
    {
        _status.Text = value;
        _status.Classes.Set("danger", error);
    }

    private void ClearPreview() => _preview.Children.Clear();

    private void ClearSecrets()
    {
        _password.Text = _repeat.Text = _unlock.Text = "";
        ClearPreview();
    }

    private void SyncChanged() => Avalonia.Threading.Dispatcher.UIThread.Post(RenderSync);

    private void RenderSync()
    {
        var state = _drive.Status;
        _toggle.Content = T(state.Enabled ? "disable" : "enable");
        _toggle.Classes.Set("primary", !state.Enabled);
        _now.IsVisible = state.Enabled;
        _now.IsEnabled = !state.Running;
        _syncState.Classes.Set("danger", state.Error is not null);
        _syncState.Text = state.Error is not null ? T(state.Error)
            : state.Running ? T("syncing")
            : !state.Enabled ? T("paused")
            : state.LastSuccess is { } time ? _text.Format("drive.last", time.ToString("T")) : T("waiting");
        if (state.Copies > 0) _syncState.Text += " " + _text.Format("drive.copies", state.Copies);
    }

    private void Choose()
    {
        ClearSecrets();
        _form.Children.Clear();
        var client = DriveClient.Configured();
        var supported = OperatingSystem.IsWindows() || OperatingSystem.IsMacOS();
        var ready = supported && (_login.Connected || client is not null && _clients.Available(client));
        if (ready)
        {
            if (_login.Connected)
            {
                RenderSync();
                _syncState.Classes.Set("caption", true);
                _form.Children.Add(Label(T("syncHint")));
                _form.Children.Add(_syncState);
                _form.Children.Add(_syncActions);
                var account = new WrapPanel();
                account.Children.Add(ActionButton("reconnect", async ct =>
                {
                    var saved = await _login.SavedClientAsync(ct);
                    await _drive.DisableAsync();
                    await ConnectAsync(client is not null && client.Id == saved.Id && _clients.Available(client) ? client : saved,
                        ct, reconnect: true);
                }));
                account.Children.Add(ActionButton("forget", async _ =>
                {
                    await _drive.DisableAsync();
                    _login.Forget();
                    Choose();
                }));
                foreach (var b in account.Children.OfType<Button>()) b.Classes.Add("ghost");
                _form.Children.Add(account);
            }
            else
            {
                _form.Children.Add(Label(T("hint")));
                _form.Children.Add(ActionButton("connect", ct => ConnectAsync(client, ct), primary: true));
            }
            var rule = new Border();
            rule.Classes.Add("rule");
            _form.Children.Add(rule);
        }
        var backupTitle = Label(T("backupTitle"));
        backupTitle.Classes.Add("label");
        _form.Children.Add(backupTitle);
        if (_login.Connected) _form.Children.Add(ActionButton("use", ct => ShowStorageAsync(_drive.Storage, T("active"), ct)));
        _form.Children.Add(Label(T("folderHint")));
        _form.Children.Add(ActionButton("folder", async ct =>
        {
            var folders = await StorageProvider.OpenFolderPickerAsync(new() { Title = T("folder") });
            if (folders.FirstOrDefault()?.TryGetLocalPath() is { } path)
                await ShowStorageAsync(new FolderStorage(path), path, ct);
        }, primary: !ready));
        if (!ready && supported) _form.Children.Add(Label(T("noClient")));
    }

    private async Task ConnectAsync(DriveClient? client, CancellationToken ct, bool reconnect = false)
    {
        if (reconnect || !_login.Connected)
        {
            if (client is null) { Choose(); return; }
            Status(T("auth"));
            await _login.ConnectAsync(_clients.Resolve(client), DriveLogin.OpenBrowser, _text.Language, ct);
            ct.ThrowIfCancellationRequested();
            Activate();
            Status(T("busy"));
        }
        Choose();
    }

    private async Task ShowStorageAsync(IBackupStorage storage, string title, CancellationToken ct)
    {
        _storage = storage;
        _entries.ItemsSource = null;
        _review.IsEnabled = false;
        _form.Children.Clear();
        var location = Label(title);
        location.Classes.Add("label");
        _tabs.SelectedIndex = 0;
        _form.Children.AddRange([location, ActionButton("change", _ =>
        {
            Choose();
            return Task.CompletedTask;
        }), _tabs]);
        await RefreshAsync(ct);
    }

    private async Task RefreshAsync(CancellationToken ct)
    {
        ClearPreview();
        var list = await Task.Run(() => _storage.ListAsync(ct), ct);
        _entries.ItemsSource = list.OrderByDescending(e => e.Modified).ToList();
        _entries.SelectedIndex = list.Count == 0 ? -1 : 0;
        _review.IsEnabled = _entries.IsEnabled = list.Count > 0;
        _entries.PlaceholderText = T("empty");
    }

    private async Task BackupAsync(CancellationToken ct)
    {
        var password = _password.Text;
        if (string.IsNullOrWhiteSpace(password) || password.Length < 10 || password != _repeat.Text)
        {
            Status(T("weak"), true);
            return;
        }
        var snapshot = await Task.Run(_service.Capture, ct);
        if (snapshot.Data.Spaces.Length == 0 && snapshot.Boards.Count == 0)
        {
            Status(T("emptyProfile"), true);
            return;
        }
        var data = await Task.Run(() => BackupCodec.Encode(snapshot, password), ct);
        await Task.Run(() => _storage.UploadAsync(data, ct), ct);
        ClearSecrets();
        try { await RefreshAsync(ct); }
        catch (Exception) { Status(T("savedNoList"), true); return; }
        Status(T(_storage is FolderStorage ? "folderSaved" : "saved"));
    }

    private async Task PreviewAsync(CancellationToken ct)
    {
        if (_entries.SelectedItem is not BackupEntry entry) return;
        var password = _unlock.Text;
        if (string.IsNullOrWhiteSpace(password))
        {
            Status(T("bad"), true);
            return;
        }
        ClearPreview();
        var data = await Task.Run(() => _storage.DownloadAsync(entry, ct), ct);
        var profile = await Task.Run(() => BackupCodec.Decode(data, password), ct);
        ct.ThrowIfCancellationRequested();
        var apply = ActionButton("apply", async token =>
        {
            var result = await Task.Run(() => _service.Restore(profile), token);
            ClearSecrets();
            Status(_text.Format("drive.done", result.Spaces, result.Notes, result.Boards, result.Conflicts));
        }, primary: true);
        _preview.Children.Add(Label(_text.Format("drive.details", profile.Data.Spaces.Length,
            profile.Data.Notes.Length, profile.Boards.Count)));
        _preview.Children.Add(apply);
        Avalonia.Threading.Dispatcher.UIThread.Post(() => apply.BringIntoView(),
            Avalonia.Threading.DispatcherPriority.Loaded);
    }
}
