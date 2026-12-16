using System.IO.Pipes;
using System.Security.Cryptography;
using System.Text;

namespace NoteeBox.Desktop;

internal sealed class DesktopInstance : IDisposable
{
    private readonly string _name;
    private readonly Mutex _mutex;
    private readonly CancellationTokenSource _stop = new();
    private Task? _server;

    public DesktopInstance(string directory)
    {
        var canonical = Path.TrimEndingDirectorySeparator(directory);
        if (OperatingSystem.IsWindows())
            canonical = canonical.ToUpperInvariant();
        var key = Encoding.UTF8.GetBytes(Environment.UserName + "|" + canonical);
        _name = Product.InstanceId + "-" + Convert.ToHexString(SHA256.HashData(key))[..16];
        _mutex = new Mutex(initiallyOwned: true, OperatingSystem.IsWindows() ? @"Local\" + _name : _name, out var first);
        IsFirst = first;
    }

    public bool IsFirst { get; }

    public bool Forward(bool quit)
    {
        try
        {
            using var pipe = new NamedPipeClientStream(".", _name, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            pipe.Connect(3000);
            pipe.WriteByte(quit ? (byte)1 : (byte)0);
            return true;
        }
        catch (Exception ex) when (ex is IOException or TimeoutException or UnauthorizedAccessException)
        {
            return false;
        }
    }

    public void Start(Action<bool> receive) => _server = Task.Run(() => ListenAsync(receive, _stop.Token));

    private async Task ListenAsync(Action<bool> receive, CancellationToken stop)
    {
        var command = new byte[1];
        while (!stop.IsCancellationRequested)
        {
            try
            {
                using var pipe = new NamedPipeServerStream(_name, PipeDirection.In, 1, PipeTransmissionMode.Byte,
                    PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await pipe.WaitForConnectionAsync(stop).ConfigureAwait(false);
                using var requestTimeout = CancellationTokenSource.CreateLinkedTokenSource(stop);
                requestTimeout.CancelAfter(TimeSpan.FromSeconds(2));
                if (await pipe.ReadAsync(command, requestTimeout.Token).ConfigureAwait(false) == 1 && command[0] <= 1)
                    receive(command[0] == 1);
            }
            catch (OperationCanceledException) { }
            catch (IOException)
            {
                if (stop.WaitHandle.WaitOne(250))
                    break;
            }
        }
    }

    public void Dispose()
    {
        _stop.Cancel();
        _server?.Wait(TimeSpan.FromSeconds(3));
        _stop.Dispose();
        if (IsFirst)
            _mutex.ReleaseMutex();
        _mutex.Dispose();
    }
}
