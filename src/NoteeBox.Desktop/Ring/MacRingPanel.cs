using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Embedding;
using Avalonia.Media;
using Avalonia.Threading;

namespace NoteeBox.Desktop.Ring;

// Embed the existing ring control in an NSView. Showing an Avalonia Window
// with activation would ask NSApplication to foreground its other windows.
internal sealed class MacRingPanel : IDisposable
{
    private readonly EmbeddableControlRoot _root;
    private readonly Dismiss _dismiss;
    private readonly Action _stop;
    private nint _handle;

    public MacRingPanel(Control surface, PixelPoint cursor, int size, Action<MacRingPanel> close, Action stop)
    {
        _stop = stop;
        _dismiss = () => Dispatcher.UIThread.Post(() => close(this));
        _root = new EmbeddableControlRoot
        {
            Background = Brushes.Transparent,
            TransparencyLevelHint = [WindowTransparencyLevel.Transparent],
            Content = surface
        };
        try
        {
            if (_root.TryGetPlatformHandle() is not { HandleDescriptor: "NSView" } view)
                throw new InvalidOperationException("Missing native ring view");
            _handle = nb_ring_show(view.Handle, cursor.X, cursor.Y, size, _dismiss);
            if (_handle == 0) throw new InvalidOperationException("Unable to create the ring panel");
            _root.Prepare();
            _root.StartRendering();
            surface.Focus();
        }
        catch
        {
            Dispose();
            throw;
        }
    }

    public bool Visible => _handle != 0 && nb_ring_visible(_handle) != 0;

    public void Dispose()
    {
        _stop();
        if (_handle != 0)
        {
            _root.StopRendering();
            nb_ring_close(_handle);
            _handle = 0;
        }
        _root.Dispose();
        GC.KeepAlive(_dismiss);
    }

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] private delegate void Dismiss();
    [DllImport("NoteeBoxMac")] private static extern nint nb_ring_show(nint view, double x, double y, double size, Dismiss dismiss);
    [DllImport("NoteeBoxMac")] private static extern int nb_ring_visible(nint panel);
    [DllImport("NoteeBoxMac")] private static extern void nb_ring_close(nint panel);
}
