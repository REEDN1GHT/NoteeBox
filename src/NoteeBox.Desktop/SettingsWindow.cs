using System.Diagnostics;
using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Styling;
using NoteeBox.Desktop.Updates;
using NoteeBox.Desktop.Sync;

namespace NoteeBox.Desktop;

internal sealed class SettingsWindow : Window
{
    private readonly Texts _text;
    private readonly GlobalShortcut _shortcut;
    private readonly Action<HotkeyBinding?> _save;
    private readonly Button _record;
    private readonly Button _reset;
    private readonly Button _clear;
    private readonly TextBlock _binding;
    private readonly TextBlock _status;
    private readonly TextBlock _hookStatus;
    private readonly TextBlock _updateNotice = new() { TextWrapping = TextWrapping.Wrap };
    private bool _recording;
    private Key? _recorded;

    public SettingsWindow(Texts text, GlobalShortcut shortcut, Action<HotkeyBinding?> save, Action openMenu, Action openCalendar,
        UpdateCenter updates, Action<bool> saveAutomatic, Action showUpdates, BackupService backups, DriveSync drive)
    {
        _text = text;
        _shortcut = shortcut;
        _save = save;
        Title = $"{Product.DisplayName} · {text["app.settings"]}";
        Width = 528;
        MinWidth = 350;
        SizeToContent = SizeToContent.Height;
        WindowStartupLocation = WindowStartupLocation.CenterScreen;

        _binding = new TextBlock { FontWeight = FontWeight.SemiBold, VerticalAlignment = VerticalAlignment.Center };
        _status = new TextBlock { TextWrapping = TextWrapping.Wrap, IsVisible = false };
        _status.Classes.Add("caption");
        _hookStatus = new TextBlock { Text = text["app.hook_failed"], TextWrapping = TextWrapping.Wrap, IsVisible = shortcut.Failed };
        _hookStatus.Classes.Add("caption");
        _record = MakeButton(text["app.record"], () => SetRecording(!_recording));
        _record.LostFocus += (_, _) => SetRecording(false);

        var bindingValue = new Border { Child = _binding, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 8, 6) };
        bindingValue.Classes.Add("shortcut-value");
        _reset = MakeButton(text["app.default"], () => SaveBinding(HotkeyBinding.Default));
        _clear = MakeButton(text["app.clear"], () => SaveBinding(null));
        var shortcutActions = new WrapPanel { Children = { bindingValue, _record, _reset, _clear } };
        foreach (var button in shortcutActions.Children.OfType<Button>())
            button.Margin = new Thickness(0, 0, 6, 6);

        var mark = new Image { Width = 32, Height = 32, Source = Product.Mark(ActualThemeVariant == ThemeVariant.Dark) };
        ActualThemeVariantChanged += (_, _) => mark.Source = Product.Mark(ActualThemeVariant == ThemeVariant.Dark);
        var heading = new StackPanel
        {
            Orientation = Orientation.Horizontal, Spacing = 10,
            Children = { mark, new TextBlock { Text = Product.DisplayName, VerticalAlignment = VerticalAlignment.Center,
                FontSize = 25, FontWeight = FontWeight.Bold, LetterSpacing = -0.75 } }
        };
        var shortcutHeading = new TextBlock { Text = text["notes.shortcut_title"] };
        shortcutHeading.Classes.Add("label");
        var shortcutSection = new StackPanel { Spacing = 8, Children = { shortcutHeading, shortcutActions, _status, _hookStatus } };
        if (LoginStartup.Supported)
        {
            var login = new CheckBox { Content = text["login.start"] };
            var approval = MakeButton(text["login.approval"], LoginStartup.OpenLoginSettings);
            var error = new TextBlock { Text = text["login.error"], TextWrapping = TextWrapping.Wrap };
            error.Classes.Add("caption");
            void RefreshLogin(bool? requested = null)
            {
                var state = LoginState.Unavailable;
                try
                {
                    state = requested is bool enable ? LoginStartup.Set(enable) : LoginStartup.Read();
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Security.SecurityException)
                {
                    // Explain the failed change and let the next activation refresh the OS state.
                }
                login.IsChecked = state == LoginState.On;
                approval.IsVisible = state == LoginState.Approval;
                error.IsVisible = state == LoginState.Unavailable;
            }
            login.Click += (_, _) => RefreshLogin(login.IsChecked == true);
            Activated += (_, _) => RefreshLogin();
            RefreshLogin();
            shortcutSection.Children.Add(login);
            shortcutSection.Children.Add(approval);
            shortcutSection.Children.Add(error);
        }
        var separator = new Border();
        separator.Classes.Add("rule");
        var menu = MakeButton(text["app.open_menu"], openMenu);
        menu.Classes.Add("primary");
        var actions = new WrapPanel { Children = { menu, MakeButton(text["app.open_calendar"], openCalendar) } };
        if (Product.SupportUrl is { } url)
            actions.Children.Add(MakeButton(text["app.support"], () => Process.Start(new ProcessStartInfo(url.AbsoluteUri) { UseShellExecute = true })?.Dispose()));
        foreach (var button in actions.Children.OfType<Button>())
            button.Margin = new Thickness(0, 0, 8, 6);
        // The notice is first in the main window, not below the shortcut settings.
        var notice = MakeButton("", showUpdates);
        notice.Classes.Add("primary");
        notice.HorizontalAlignment = HorizontalAlignment.Stretch;
        var top = new StackPanel { Spacing = 18, Children = { notice, heading, actions } };
        var auto = new CheckBox { Content = text["update.automatic"], IsChecked = updates.Status.AutomaticChecks };
        auto.Click += (_, _) =>
        {
            try { saveAutomatic(auto.IsChecked == true); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                auto.IsChecked = updates.Status.AutomaticChecks;
                SetStatus(text["app.save_failed"], true);
            }
        };
        var check = MakeButton(text["update.check_full"], () => _ = updates.CheckAsync(manual: true));
        var details = MakeButton(text["update.details"], showUpdates);
        check.Margin = new Thickness(0, 0, 8, 4);
        var updateHeading = new TextBlock { Text = text["update.title"] };
        updateHeading.Classes.Add("label");
        var updateSection = new StackPanel { Spacing = 6, Children = { updateHeading,
            new TextBlock { Text = text.Format("update.current", updates.Status.CurrentVersion) }, auto,
            _updateNotice, new WrapPanel { Children = { check, details } } } };
        var separator2 = new Border();
        separator2.Classes.Add("rule");
        var backup = MakeButton(text["drive.open"], () => _ = new DriveWindow(text, backups, drive).ShowDialog(this));
        var separator3 = new Border();
        separator3.Classes.Add("rule");
        Content = new ScrollViewer { Content = new StackPanel { Spacing = 16, Margin = new Thickness(24),
            Children = { top, separator, shortcutSection, separator2, backup, separator3, updateSection } } };
        void RenderUpdate()
        {
            var state = updates.Status;
            notice.IsVisible = state.State == "available";
            if (notice.IsVisible)
                notice.Content = text.Format("update.notice", state.AvailableVersion!) + "  ›";
            check.IsEnabled = state.State != "checking";
            _updateNotice.Text = state.State switch
            {
                "available" => text.Format("update.notice", state.AvailableVersion!),
                "current" => text["update.latest"], "checking" => text["update.checking"],
                "error" => text["update.check_failed"], _ => ""
            };
            _updateNotice.IsVisible = _updateNotice.Text.Length > 0;
            _updateNotice.FontWeight = state.State == "available" ? FontWeight.Bold : FontWeight.Normal;
            _updateNotice.Classes.Set("danger", state.State == "error");
        }
        void Changed() => Avalonia.Threading.Dispatcher.UIThread.Post(RenderUpdate);
        updates.Changed += Changed;
        Closed += (_, _) => updates.Changed -= Changed;
        RenderUpdate();

        AddHandler(KeyDownEvent, OnCapture, RoutingStrategies.Tunnel);
        AddHandler(KeyUpEvent, OnRelease, RoutingStrategies.Tunnel);
        Deactivated += (_, _) => SetRecording(false);
        Closed += (_, _) => { SetRecording(false); shortcut.Unavailable -= OnHookUnavailable; };
        shortcut.Unavailable += OnHookUnavailable;
        RefreshBinding();
    }

    private static Button MakeButton(string label, Action click)
    {
        var button = new Button { Content = label };
        button.Click += (_, _) => click();
        return button;
    }

    private void OnHookUnavailable() => _hookStatus.IsVisible = true;

    private void SetRecording(bool active)
    {
        _recording = active;
        _recorded = null;
        _shortcut.Recording = active;
        if (active)
        {
            _record.Focus();
            SetStatus(null);
        }
        RefreshBinding();
    }

    private void RefreshBinding()
    {
        _hookStatus.IsVisible = _shortcut.Failed;
        _binding.Text = _recording ? _text["app.capturing"] : _shortcut.Binding?.Label ?? _text["app.disabled"];
        _record.Content = _text[_recording ? "common.cancel" : "app.record"];
        AutomationProperties.SetName(_record, _text[_recording ? "common.cancel" : "notes.shortcut_record"]);
        _reset.IsVisible = _clear.IsVisible = !_recording;
    }

    private void OnCapture(object? sender, KeyEventArgs e)
    {
        if (!_recording)
            return;
        if (e.Key == Key.Escape && e.KeyModifiers == KeyModifiers.None)
        {
            e.Handled = true;
            SetRecording(false);
            return;
        }
        if (ShortcutKeys.Capture(e.Key) is not { } name)
            return;
        e.Handled = true;
        if (e.Key is < Key.F1 or > Key.F24 && (e.KeyModifiers & (KeyModifiers.Alt | KeyModifiers.Control | KeyModifiers.Meta)) == 0)
        {
            SetStatus(_text[OperatingSystem.IsMacOS() ? "notes.shortcut_modifiers_macos" : "notes.shortcut_modifiers"], true);
            return;
        }
        _recording = false;
        _recorded = e.Key;
        SaveBinding(new HotkeyBinding(name, e.KeyModifiers));
    }

    private void OnRelease(object? sender, KeyEventArgs e)
    {
        if (e.Key == _recorded)
        {
            e.Handled = true;
            SetRecording(false);
        }
    }

    private void SaveBinding(HotkeyBinding? binding)
    {
        try
        {
            _save(binding);
            SetStatus(_text["app.saved"]);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            SetStatus(_text["app.save_failed"], true);
        }
        RefreshBinding();
    }

    private void SetStatus(string? text, bool error = false)
    {
        _status.Text = text;
        _status.IsVisible = text is not null;
        _status.Classes.Set("danger", error);
    }
}
