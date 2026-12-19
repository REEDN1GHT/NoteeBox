namespace NoteeBox.Desktop.Updates;

// The browser receives version strings and state only, never a download URL or installer command.
internal sealed record UpdateStatus(string CurrentVersion, string State, string? AvailableVersion,
    bool AutomaticChecks, bool InstallationSupported);
internal sealed record UpdateFinding(Version? Version, AvailableUpdate? Verified);

internal sealed class UpdateCenter(Version current, bool installationSupported, bool automatic,
    Func<CancellationToken, Task<UpdateFinding>> find, Action<Exception> onError, TimeProvider? clock = null)
{
    private readonly object _gate = new();
    private readonly TimeProvider _clock = clock ?? TimeProvider.System;
    private UpdateStatus _status = new(current.ToString(), "idle", null, automatic, installationSupported);
    private AvailableUpdate? _verified;
    private DateTimeOffset? _lastAttempt;
    private Task<UpdateStatus>? _pending;
    public event Action? Changed;
    public UpdateStatus Status { get { lock (_gate) return _status; } }
    public AvailableUpdate? Verified { get { lock (_gate) return _verified; } }

    public void SetAutomatic(bool value)
    {
        lock (_gate) _status = _status with { AutomaticChecks = value };
        Changed?.Invoke();
    }

    public Task<UpdateStatus> CheckAsync(bool manual)
    {
        TaskCompletionSource<UpdateStatus> done;
        lock (_gate)
        {
            if (!manual && !_status.AutomaticChecks) return Task.FromResult(_status);
            if (_pending is not null) return _pending;
            var interval = manual ? TimeSpan.FromSeconds(4) : _status.State == "error"
                ? TimeSpan.FromMinutes(15) : TimeSpan.FromHours(6);
            var now = _clock.GetUtcNow();
            if (_lastAttempt is { } last && now - last < interval) return Task.FromResult(_status);
            _lastAttempt = now;
            _status = _status with { State = "checking" };
            done = new(TaskCreationOptions.RunContinuationsAsynchronously);
            _pending = done.Task;
        }
        Changed?.Invoke();
        _ = FinishAsync(done);
        return done.Task;
    }

    private async Task FinishAsync(TaskCompletionSource<UpdateStatus> done)
    {
        UpdateFinding? result = null;
        try
        {
            using var stop = new CancellationTokenSource(TimeSpan.FromSeconds(25));
            result = await find(stop.Token).ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OutOfMemoryException) { onError(ex); }

        UpdateStatus published;
        lock (_gate)
        {
            _verified = result?.Verified;
            _status = _status with { State = result is null ? "error" : result.Version is null ? "current" : "available",
                AvailableVersion = result?.Version?.ToString() };
            published = _status;
            _pending = null;
        }
        done.TrySetResult(published);
        Changed?.Invoke();
    }
}
