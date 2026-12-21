using System.Diagnostics;
using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Layout;
using Avalonia.Media;
using Microsoft.Extensions.Logging;

namespace NoteeBox.Desktop.Updates;

internal sealed class UpdateWindow : Window
{
    private readonly Texts _text;
    private readonly ReleaseUpdates _updates;
    private readonly UpdateCenter _center;
    private readonly ILogger _log;
    private readonly TextBlock _status = new() { TextWrapping = TextWrapping.Wrap };
    private readonly Button _check = new();
    private readonly Button _install = new();
    private readonly CancellationTokenSource _stop = new();
    private bool _busy;
    private bool _closed;

    internal static Version CurrentVersion
    {
        get
        {
            var v = typeof(UpdateWindow).Assembly.GetName().Version ?? new Version(0, 0, 0);
            return new(v.Major, v.Minor, Math.Max(0, v.Build));
        }
    }

    internal static string? ReadInstalledPublicKey()
    {
        if (!OperatingSystem.IsWindows() || RuntimeInformation.ProcessArchitecture != Architecture.X64
            || !File.Exists(Path.Combine(AppContext.BaseDirectory, ".noteebox-installed")))
            return null;
        using var stream = typeof(UpdateWindow).Assembly.GetManifestResourceStream("NoteeBox.ReleasePublicKey");
        if (stream is null)
            return null;
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }

    public UpdateWindow(Texts text, ReleaseUpdates updates, UpdateCenter center, ILogger log)
    {
        _text = text;
        _updates = updates;
        _center = center;
        _log = log;
        Title = $"{Product.DisplayName} · {text["update.title"]}";
        Width = 490;
        MinWidth = 340;
        SizeToContent = SizeToContent.Height;
        CanResize = false;
        WindowStartupLocation = WindowStartupLocation.CenterScreen;

        _check.Content = text["update.check"];
        _install.Content = text[OperatingSystem.IsMacOS() ? "update.release" : "update.install"];
        var close = new Button { Content = text["common.close"] };
        close.Click += (_, _) => Close();
        _check.Click += async (_, _) => await _center.CheckAsync(manual: true);
        _install.Click += async (_, _) =>
        {
            if (OperatingSystem.IsMacOS() && _center.Status.AvailableVersion is { } release)
            {
                try
                {
                    Process.Start(new ProcessStartInfo($"https://github.com/REEDN1GHT/NoteeBox/releases/tag/v{release}")
                        { UseShellExecute = true })?.Dispose();
                }
                catch { _status.Text = _text["update.check_failed"]; }
                return;
            }
            await InstallAsync();
        };
        Content = new StackPanel
        {
            Margin = new Thickness(22),
            Spacing = 16,
            Children =
            {
                new TextBlock { Text = text.Format("update.current", CurrentVersion), FontWeight = FontWeight.SemiBold },
                _status,
                new WrapPanel { Children = { _check, _install, close } },
            },
        };
        Refresh();
        center.Changed += OnChange;
        Closed += (_, _) =>
        {
            _closed = true;
            center.Changed -= OnChange;
            _stop.Cancel();
            if (!_busy)
                _stop.Dispose();
        };
    }

    private void OnChange() => Avalonia.Threading.Dispatcher.UIThread.Post(Refresh);

    private void Refresh()
    {
        if (_closed || _busy) return;
        var state = _center.Status;
        _check.IsEnabled = state.State != "checking";
        _install.IsVisible = state.State == "available" &&
            (OperatingSystem.IsMacOS() || state.InstallationSupported && _center.Verified is not null);
        _install.IsEnabled = _install.IsVisible;
        _status.Text = state.State switch
        {
            "available" => _text.Format("update.notice", state.AvailableVersion!),
            "current" => _text["update.latest"],
            "checking" => _text["update.checking"],
            "error" => _text["update.check_failed"],
            _ => _text["update.idle"],
        };
    }

    private void SetBusy(bool busy)
    {
        _busy = busy;
        if (_closed && !busy) { _stop.Dispose(); return; }
        _check.IsEnabled = !busy && _center.Status.State != "checking";
        _install.IsEnabled = !busy && _center.Status.State == "available" && _center.Verified is not null;
    }

    private async Task InstallAsync()
    {
        if (_busy || _closed || _center.Status.State != "available" || _center.Verified is not { } update)
            return;
        SetBusy(true);
        _status.Text = _text.Format("update.downloading", 0);
        string? directory = null;
        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(_stop.Token);
            timeout.CancelAfter(TimeSpan.FromMinutes(10));
            directory = Directory.CreateTempSubdirectory("noteebox-update-").FullName;
            var path = Path.Combine(directory, ReleaseUpdates.InstallerName);
            var progress = new Progress<int>(value =>
            {
                if (!_closed && _busy && !_stop.IsCancellationRequested)
                    _status.Text = _text.Format("update.downloading", value);
            });
            await using (var file = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None,
                128 * 1024, FileOptions.Asynchronous | FileOptions.SequentialScan))
                await _updates.DownloadAsync(update, file, progress, timeout.Token);

            // Deny writes and replacement while re-verifying and launching the executable.
            await using var verified = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read,
                128 * 1024, FileOptions.Asynchronous | FileOptions.SequentialScan);
            if (verified.Length != update.Size || !System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
                await System.Security.Cryptography.SHA256.HashDataAsync(verified, timeout.Token), update.Hash))
                throw new InvalidDataException("Installer changed after download.");
            timeout.Token.ThrowIfCancellationRequested();
            using var setup = Process.Start(new ProcessStartInfo(path)
                { UseShellExecute = false, WorkingDirectory = directory })
                ?? throw new InvalidOperationException("Setup did not launch.");
            _status.Text = _text["update.setup_open"];
            await setup.WaitForExitAsync();
            _status.Text = setup.ExitCode == 0 ? _text["update.setup_done"] : _text["update.setup_failed"];
        }
        catch (OperationCanceledException) when (_closed) { }
        catch (Exception ex) when (ex is not OutOfMemoryException)
        {
            _log.LogWarning(ex, "Update download or launch failed");
            _status.Text = _text["update.install_failed"];
        }
        finally
        {
            if (directory is not null)
            {
                try { Directory.Delete(directory, recursive: true); }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { }
            }
            SetBusy(false);
        }
    }
}
