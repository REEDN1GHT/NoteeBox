using System.Diagnostics;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.Threading;
using Microsoft.Extensions.Logging;
using NoteeBox.Desktop.Dashboard;
using NoteeBox.Desktop.Data;
using NoteeBox.Desktop.Notes;
using NoteeBox.Desktop.Ring;
using NoteeBox.Desktop.Sync;
using NoteeBox.Desktop.Updates;

namespace NoteeBox.Desktop;

public partial class App : Application
{
    private readonly NotesRing _ring = new();
    private readonly GlobalShortcut _shortcut = new();
    private Texts _text = null!;
    private Preferences _preferences = null!;
    private NotesStore _store = null!;
    private BackupService _backups = null!;
    private DriveSync _drive = null!;
    private NoteWindows _noteWindows = null!;
    private NotesDashboard _dashboard = null!;
    private SettingsWindow? _settings;
    private TrayIcon? _tray;
    private NativeMenuItem? _notesItem;
    private NativeMenuItem? _updateItem;
    private UpdateWindow? _updateWindow;
    private UpdateCenter _center = null!;
    private ReleaseUpdates? _updates;
    private ILogger? _updateLog;
    private static readonly HttpClient UpdateHttp = new(new HttpClientHandler { AllowAutoRedirect = false })
        { Timeout = Timeout.InfiniteTimeSpan };

    public override void Initialize()
    {
        AvaloniaXamlLoader.Load(this);
        Resources.ThemeDictionaries[ThemeVariant.Light] = Palette(Product.Accent,
            "#F1F4FF", "#FFFFFF", "#111E45", "#536183", "#D5DEF5", "#AC253E", "#1B40CF", "#FFFFFF");
        Resources.ThemeDictionaries[ThemeVariant.Dark] = Palette(Product.DarkAccent,
            "#101831", "#16203B", "#F0F4FF", "#B1BDDE", "#314267", "#FFA1AF", "#A6BBFF", "#101831");
        Name = Product.DisplayName;
        Resources["SystemAccentColor"] = Product.Accent;
        ApplyBrand();
        ActualThemeVariantChanged += (_, _) => ApplyBrand();
        _text = new Texts(Program.Language);
        _text.AddTo(Resources);
    }

    private static ResourceDictionary Palette(Color action, string canvas, string paper,
        string ink, string muted, string divider, string error, string hover, string actionText) => new()
    {
        ["NoteAction"] = new SolidColorBrush(action),
        ["NoteCanvas"] = Brush.Parse(canvas),
        ["NotePaper"] = Brush.Parse(paper),
        ["NoteInk"] = Brush.Parse(ink),
        ["NoteMuted"] = Brush.Parse(muted),
        ["NoteDivider"] = Brush.Parse(divider),
        ["NoteError"] = Brush.Parse(error),
        ["NoteActionHover"] = Brush.Parse(hover),
        ["NoteActionText"] = Brush.Parse(actionText)
    };

    private void ApplyBrand()
    {
        var dark = ActualThemeVariant == ThemeVariant.Dark;
        Resources["WindowMark"] = Product.CreateIcon(dark);
        if (_tray is not null)
            _tray.Icon = (WindowIcon)Resources["WindowMark"]!;
    }

    public override void OnFrameworkInitializationCompleted()
    {
        base.OnFrameworkInitializationCompleted();
        if (ApplicationLifetime is not IClassicDesktopStyleApplicationLifetime desktop)
            return;

        var logger = LoggerFactory.Create(builder => builder.AddDebug());
        _store = new NotesStore(Program.DataDirectory);
        _noteWindows = new NoteWindows(_text, _store);
        if (!Program.HasCustomDataDirectory)
        {
            try
            {
                UserProfile.InitializeDefault(Program.DataDirectory);
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                logger.CreateLogger<App>().LogWarning(ex, "Could not initialize the default profile");
                desktop.ShutdownMode = ShutdownMode.OnLastWindowClose;
                _noteWindows.ShowError(_text["notes.profile_error"]);
                logger.Dispose();
                return;
            }
        }
        _preferences = new Preferences(Program.DataDirectory);
        _shortcut.Binding = _preferences.LoadHotkey();
        var boards = new BoardStore(Program.DataDirectory);
        _backups = new BackupService(_store, boards);
        _drive = new DriveSync(_backups, Program.MacSmokeTest ? Path.Combine(Program.DataDirectory, "test-drive")
            : DriveLogin.DirectoryFor(Program.DataDirectory));
        _drive.Received += () => Dispatcher.UIThread.Post(_noteWindows.RefreshSynced);
        _drive.Start();
        _dashboard = new NotesDashboard(_store, logger.CreateLogger<NotesDashboard>(), boards,
            () => _center.Status, () => _center.CheckAsync(manual: true), () => Dispatcher.UIThread.Post(ShowUpdates));
        var reminders = new NoteReminders(_store, note => _noteWindows.ShowSpace(note.SpaceId, note.Id), logger.CreateLogger<NoteReminders>(), _text);

        var key = UpdateWindow.ReadInstalledPublicKey();
        var version = UpdateWindow.CurrentVersion;
        _updates = new ReleaseUpdates(UpdateHttp, key ?? "");
        _updateLog = logger.CreateLogger<ReleaseUpdates>();
        _center = new UpdateCenter(version, key is not null, _preferences.LoadAutomaticChecks(), async stop =>
        {
            if (OperatingSystem.IsMacOS())
                return new UpdateFinding(await _updates.DiscoverMacAsync(version, stop), null);
            if (key is null)
                return new UpdateFinding(await _updates.DiscoverAsync(version, stop), null);
            var result = await _updates.CheckAsync(version, stop);
            return new UpdateFinding(result?.Version, result);
        }, ex => _updateLog.LogDebug(ex, "Update check failed"));
        _center.Changed += () => Dispatcher.UIThread.Post(RefreshUpdateItem);
        if (!Program.MacSmokeTest) _ = _center.CheckAsync(manual: false);
        CreateTray(desktop);
        _shortcut.Pressed += point => ShowRing(point);
        _shortcut.Start();
        reminders.Start();
        Program.Instance.Start(quit => Dispatcher.UIThread.Post(() =>
        {
            if (quit)
                desktop.Shutdown();
            else
                ShowSettings();
        }));

        desktop.Exit += (_, _) =>
        {
            _drive.Dispose();
            reminders.Dispose();
            _ring.Close();
            _shortcut.Dispose();
            _tray?.Dispose();
            try { _dashboard.DisposeAsync().AsTask().WaitAsync(TimeSpan.FromSeconds(4)).GetAwaiter().GetResult(); }
            catch (Exception ex) when (ex is TimeoutException or OperationCanceledException or IOException)
            {
                logger.CreateLogger<App>().LogWarning(ex, "Could not stop the local calendar");
            }
            logger.Dispose();
        };

        if (OperatingSystem.IsMacOS() && !Program.MacSmokeTest)
        {
            // AppKit identifies a login launch during applicationDidFinishLaunching.
            Dispatcher.UIThread.Post(() =>
            {
                if (!Program.Background && !LoginStartup.LaunchedAtLogin) ShowSettings();
            }, DispatcherPriority.Background);
        }
        else if (!Program.Background) ShowSettings();
        if (Program.MacSmokeTest)
            Dispatcher.UIThread.Post(() => RunMacSmokeTest(desktop), DispatcherPriority.Background);
    }

    private void CreateTray(IClassicDesktopStyleApplicationLifetime desktop)
    {
        _notesItem = new NativeMenuItem();
        _notesItem.Click += (_, _) => Dispatcher.UIThread.Post(() => ShowRing(_shortcut.CursorPosition()), DispatcherPriority.Background);
        var calendar = new NativeMenuItem(_text["notes.calendar"]);
        calendar.Click += (_, _) => _ = OpenDashboardAsync();
        var settings = new NativeMenuItem(_text["app.settings"]);
        settings.Click += (_, _) => ShowSettings();
        var quit = new NativeMenuItem(_text["app.quit"]);
        quit.Click += (_, _) => desktop.Shutdown();
        _tray = new TrayIcon
        {
            Icon = (WindowIcon)Resources["WindowMark"]!,
            ToolTipText = Product.DisplayName,
            Menu = new NativeMenu { Items = { _notesItem, calendar, settings, new NativeMenuItemSeparator(), quit } },
            IsVisible = true,
        };
        _tray.Clicked += (_, _) => ShowSettings();
        if (_updates is not null && _tray.Menu is { } menu)
        {
            _updateItem = new NativeMenuItem(_text["update.title"]);
            _updateItem.Click += (_, _) => ShowUpdates();
            menu.Items.Insert(3, _updateItem);
        }
        TrayIcon.SetIcons(this, [_tray]);
        RefreshTray();
    }

    private void RefreshUpdateItem()
    {
        if (_updateItem is not null)
            _updateItem.Header = _center.Status.AvailableVersion is { } v ? _text.Format("update.tray_new", v) : _text["update.title"];
    }

    private void ShowUpdates()
    {
        if (_updates is null || _updateLog is null)
            return;
        if (_updateWindow is null)
        {
            var window = new UpdateWindow(_text, _updates, _center, _updateLog);
            _updateWindow = window;
            window.Closed += (_, _) => _updateWindow = null;
            window.Show();
        }
        if (_updateWindow.WindowState == WindowState.Minimized)
            _updateWindow.WindowState = WindowState.Normal;
        _updateWindow.Activate();
    }

    private void RefreshTray()
    {
        if (_notesItem is not null)
            _notesItem.Header = _shortcut.Binding is { } binding ? _text.Format("notes.tray", binding.Label) : _text["notes.title"];
    }

    private void SetHotkey(HotkeyBinding? binding)
    {
        _preferences.SaveHotkey(binding);
        _shortcut.Binding = binding;
        RefreshTray();
    }

    private void ShowSettings()
    {
        if (_settings is null)
        {
            var window = CreateSettings();
            _settings = window;
            window.Closed += (_, _) => _settings = null;
            window.Show();
        }
        if (_settings.WindowState == WindowState.Minimized)
            _settings.WindowState = WindowState.Normal;
        _settings.Activate();
        _ = _center.CheckAsync(manual: false);
    }

    private SettingsWindow CreateSettings() => new(_text, _shortcut, SetHotkey,
        () => ShowRing(null), () => _ = OpenDashboardAsync(), _center,
        enabled =>
        {
            _preferences.SaveAutomaticChecks(enabled);
            _center.SetAutomatic(enabled);
            if (enabled) _ = _center.CheckAsync(manual: false);
        }, ShowUpdates, _backups, _drive);

    private void ShowRing(PixelPoint? pointer, int page = 0)
    {
        try
        {
            var spaces = _store.GetSnapshot().Spaces;
            const int perPage = 4;
            var pages = Math.Max(1, (spaces.Count + perPage - 1) / perPage);
            var cursor = pointer ?? ScreenCenter();
            var options = spaces.Skip((page % pages) * perPage).Take(perPage)
                .Select(space => new RingOption(space.Name, () => _noteWindows.ShowSpace(space.Id, near: cursor)))
                .ToList();
            options.Add(new RingOption(_text["notes.add_space"], () => _noteWindows.ShowAddSpace(cursor), "plus"));
            options.Add(new RingOption(_text["notes.calendar"], () => _ = OpenDashboardAsync(), "calendar"));
            if (pages > 1)
                options.Add(new RingOption(_text["notes.more_spaces"], () => ShowRing(cursor, page + 1), "more"));
            _ring.ShowAt(cursor, Product.DisplayName, options);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            _noteWindows.ShowError(_text["notes.read_error"]);
        }
    }

    private PixelPoint ScreenCenter()
    {
        var window = _settings ?? new Window();
        var area = window.Screens.Primary?.WorkingArea;
        if (_settings is null)
            window.Close();
        return area is { } bounds ? new PixelPoint(bounds.X + bounds.Width / 2, bounds.Y + bounds.Height / 2) : default;
    }

    private async Task OpenDashboardAsync()
    {
        _ = _center.CheckAsync(manual: false);
        try { await _dashboard.OpenAsync(_text.Language); }
        catch (Exception ex) when (ex is not OutOfMemoryException)
        {
            Debug.WriteLine(ex);
            _noteWindows.ShowError(_text["notes.web_error"]);
        }
    }
}
