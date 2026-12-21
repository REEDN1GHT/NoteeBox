using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Input;
using Avalonia.Threading;
using SharpHook;
using SharpHook.Data;

namespace NoteeBox.Desktop;

internal sealed class GlobalShortcut : IDisposable
{
    // Keep callbacks short. Only a matching shortcut is posted to the UI thread.
    private SimpleGlobalHook? _hook;
    private MacShortcut? _mac;
    private volatile HotkeyBinding? _binding;
    private volatile bool _recording;
    private volatile bool _disposed;
    private volatile bool _failed;
    private Thread? _thread;
    private PixelPoint? _lastPointer;
    private readonly object _pointerLock = new();

    public event Action? Unavailable;
    public bool Failed => _failed;
    public event Action<PixelPoint?>? Pressed;

    public HotkeyBinding? Binding { get => _binding; set { _binding = value; UpdateMacBinding(); } }
    public bool Recording { get => _recording; set { _recording = value; UpdateMacBinding(); } }

    private void UpdateMacBinding()
    {
        if (_disposed || _mac is null) return;
        _failed = !_mac.Bind(_recording ? null : _binding);
        if (_failed) Unavailable?.Invoke();
    }

    public void Start()
    {
        if (OperatingSystem.IsMacOS())
        {
            _mac = new MacShortcut(point => Dispatcher.UIThread.Post(() =>
            {
                if (!_disposed && !_recording && _binding is not null) Pressed?.Invoke(point);
            }));
            UpdateMacBinding();
            return;
        }
        _hook = new SimpleGlobalHook();
        var held = new HashSet<KeyCode>();
        if (!OperatingSystem.IsWindows())
            _hook.MouseMoved += (_, e) => { lock (_pointerLock) _lastPointer = new PixelPoint(e.Data.X, e.Data.Y); };
        _hook.KeyPressed += (_, e) =>
        {
            var key = e.Data.KeyCode;
            if (_disposed || !held.Add(key) || _recording || _binding is not { } binding)
                return;
            var name = key.ToString();
            if (!name.StartsWith("Vc", StringComparison.Ordinal) || !name.AsSpan(2).Equals(binding.Key, StringComparison.OrdinalIgnoreCase))
                return;
            var mask = e.RawEvent.Mask;
            if (GetModifiers(mask) != binding.Modifiers)
                return;
            if (OperatingSystem.IsWindows() && binding.Modifiers.HasFlag(KeyModifiers.Control) &&
                mask.HasFlag(EventMask.RightAlt) && !mask.HasFlag(EventMask.LeftAlt))
                return; // Windows reports AltGr as Ctrl + right Alt.

            var pointer = CursorPosition();
            Dispatcher.UIThread.Post(() =>
            {
                if (!_disposed && !_recording && _binding == binding)
                    Pressed?.Invoke(pointer);
            });
        };
        _hook.KeyReleased += (_, e) => held.Remove(e.Data.KeyCode);
        _thread = new Thread(() =>
        {
            try { _hook.Run(); }
            catch (Exception ex) when (ex is HookException or DllNotFoundException or TypeInitializationException)
            {
                if (_disposed)
                    return;
                _failed = true;
                Dispatcher.UIThread.Post(() => Unavailable?.Invoke());
            }
        }) { IsBackground = true, Name = $"{Product.DisplayName} global shortcut" };
        _thread.Start();
    }

    public PixelPoint? CursorPosition()
    {
        if (OperatingSystem.IsMacOS()) return MacShortcut.CursorPosition();
        if (OperatingSystem.IsWindows() && GetCursorPos(out var point))
            return new PixelPoint(point.X, point.Y);
        lock (_pointerLock)
            return _lastPointer;
    }

    private static KeyModifiers GetModifiers(EventMask mask) =>
        (mask.HasCtrl() ? KeyModifiers.Control : KeyModifiers.None) |
        (mask.HasAlt() ? KeyModifiers.Alt : KeyModifiers.None) |
        (mask.HasShift() ? KeyModifiers.Shift : KeyModifiers.None) |
        (mask.HasMeta() ? KeyModifiers.Meta : KeyModifiers.None);

    public void Dispose()
    {
        _disposed = true;
        _mac?.Bind(null);
        try { _hook?.Dispose(); }
        catch (HookException) { }
        _thread?.Join(TimeSpan.FromSeconds(3));
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct CursorPoint { public int X, Y; }

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetCursorPos(out CursorPoint point);
}
