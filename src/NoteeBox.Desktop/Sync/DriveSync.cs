using System.Security.Cryptography;
using System.Text;

namespace NoteeBox.Desktop.Sync;

internal sealed record DriveStatus(bool Enabled, bool Running, DateTimeOffset? LastSuccess, string? Error, int Copies);

// Owned by the desktop application, independent of the settings window.
internal sealed class DriveSync : IDisposable
{
    private static readonly HttpClient Http = new(new HttpClientHandler { AllowAutoRedirect = false })
    {
        Timeout = TimeSpan.FromMinutes(5)
    };
    private readonly BackupService _local;
    private readonly string _directory;
    private readonly string _flag;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly CancellationTokenSource _stop = new();
    private readonly ISyncStorage _remote;
    private CancellationTokenSource? _active;
    private SyncEngine? _engine;
    private string? _account;
    private string? _checkedAccount;
    private DriveStatus _status = new(false, false, null, null, 0);
    private ProfileVersion? _version;
    private DateTimeOffset _next;
    private int _failures;

    internal DriveLogin Login { get; }
    internal DriveStorage Storage { get; }
    internal DriveStatus Status => Volatile.Read(ref _status);
    internal event Action? Changed;
    internal event Action? Received;

    internal DriveSync(BackupService local, string directory, ISyncStorage? remote = null)
    {
        _local = local;
        _directory = directory;
        _flag = Path.Combine(directory, "sync.enabled");
        Login = new(directory, Http);
        Storage = new DriveStorage(Http, Login.GetTokenAsync);
        _remote = remote ?? Storage;
        if ((remote is not null || Login.Connected) && File.Exists(_flag))
        {
            try
            {
                var id = File.ReadAllText(_flag);
                if (id.Length == 64 && id.All(char.IsAsciiHexDigit))
                {
                    _account = id;
                    _status = _status with { Enabled = true };
                }
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                _status = _status with { Error = "failed" };
            }
        }
    }

    private void Publish(DriveStatus status)
    {
        Volatile.Write(ref _status, status);
        Changed?.Invoke();
    }

    internal void Start() => _ = Task.Run(async () =>
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
        try
        {
            while (await timer.WaitForNextTickAsync(_stop.Token))
            {
                if (!Status.Enabled || Status.Running) continue;
                if (DateTimeOffset.UtcNow < _next)
                {
                    if (_failures > 0) continue;
                    try { if (_local.Version == _version) continue; }
                    catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
                    {
                        // The normal sync pass will report the storage error and retry.
                    }
                }
                await RunAsync(false, _stop.Token);
            }
        }
        catch (OperationCanceledException) when (_stop.IsCancellationRequested) { }
    });

    internal async Task RunAsync(bool enable, CancellationToken ct)
    {
        using var active = CancellationTokenSource.CreateLinkedTokenSource(ct, _stop.Token);
        var token = active.Token;
        await _gate.WaitAsync(token);
        try
        {
            if (!enable && _account is null) return;
            _active = active;
            Publish(Status with { Running = true, Error = null });
            if (_checkedAccount is null)
            {
                var id = await _remote.AccountAsync(token);
                _checkedAccount = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(id)));
            }
            if (_account is null)
            {
                token.ThrowIfCancellationRequested();
                SyncEngine.Save(_flag, Encoding.UTF8.GetBytes(_checkedAccount));
                _account = _checkedAccount;
            }
            if (_account != _checkedAccount) throw new DriveError("differentAccount");
            _engine ??= new(_local, _remote, Path.Combine(_directory, "sync-" + _account + ".json"));
            var result = await Task.Run(() => _engine.RunAsync(token), token);
            _version = _engine.CleanVersion;
            _failures = 0;
            _next = DateTimeOffset.UtcNow.AddSeconds(20);
            Publish(new(true, false, DateTimeOffset.Now, null, result.Copies + Status.Copies));
            if (result.Applied) Received?.Invoke();
        }
        catch (Exception ex)
        {
            var key = ex switch
            {
                DriveError error => error.Key,
                OperationCanceledException when token.IsCancellationRequested => null,
                HttpRequestException or OperationCanceledException => "network",
                CryptographicException => "accountError",
                InvalidDataException or System.Text.Json.JsonException => "invalid",
                _ => "failed"
            };
            _failures = Math.Min(6, _failures + 1);
            _next = DateTimeOffset.UtcNow.AddSeconds(key == "busy" ? 2 : 5 * (1 << _failures));
            Publish(Status with { Enabled = _account is not null, Running = false, Error = key });
        }
        finally { _active = null; _gate.Release(); }
    }

    internal async Task DisableAsync()
    {
        try { _active?.Cancel(); } catch (ObjectDisposedException) { }
        await _gate.WaitAsync();
        try
        {
            if (File.Exists(_flag)) File.Delete(_flag);
            _engine = null;
            _checkedAccount = _account = null;
            _version = null;
            _failures = 0;
            Publish(new(false, false, null, null, 0));
        }
        finally { _gate.Release(); }
    }

    public void Dispose() => _stop.Cancel();
}
