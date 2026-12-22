using System.Diagnostics;
using System.Globalization;
using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.Threading;

namespace NoteeBox.Desktop.Ring;

internal sealed record RingOption(string Label, Action Invoke, string? Icon = null);

internal sealed class NotesRing
{
    private Window? _window;

    public bool IsVisible => _window?.IsVisible == true;

    [System.Runtime.InteropServices.DllImport("NoteeBoxMac")]
    private static extern int nb_ring_window(nint handle, int configure);

    private static bool MacOverlay(Window window, bool configure) =>
        window.TryGetPlatformHandle() is { HandleDescriptor: "NSWindow" or "NSView" } handle &&
        nb_ring_window(handle.Handle, configure ? 1 : 0) != 0;

    internal bool HasMacOverlay => OperatingSystem.IsMacOS() && _window is { } window && MacOverlay(window, false);

    public void ShowAt(PixelPoint cursor, string title, IReadOnlyList<RingOption> options)
    {
        Close();
        var choices = options.ToArray();
        var surface = new RingSurface(title, choices, index =>
        {
            Close();
            if (index >= 0)
                choices[index].Invoke();
        });
        var window = new Window
        {
            Title = title,
            Topmost = true,
            ShowInTaskbar = false,
            ShowActivated = true,
            CanResize = false,
            WindowDecorations = WindowDecorations.None,
            Background = Brushes.Transparent,
            TransparencyLevelHint = [WindowTransparencyLevel.Transparent],
            Content = surface,
            Width = RingSurface.Frame,
            Height = RingSurface.Frame,
        };
        window.Closed += (_, _) =>
        {
            surface.Stop();
            if (_window == window)
                _window = null;
        };
        window.Deactivated += (_, _) =>
        {
            if (_window == window)
                Close();
        };
        if ((window.Screens.ScreenFromPoint(cursor) ?? window.Screens.Primary) is { } display)
        {
            var work = display.WorkingArea;
            var density = OperatingSystem.IsMacOS() ? 1d : display.Scaling;
            var extent = Math.Min(Math.Min(work.Width, work.Height), (int)Math.Round(density * RingSurface.Frame));
            int Fit(int mouse, int start, int end) => Math.Clamp(mouse - extent / 2, start, end - extent);
            window.Width = window.Height = extent / density;
            window.Position = new PixelPoint(Fit(cursor.X, work.X, work.Right), Fit(cursor.Y, work.Y, work.Bottom));
        }
        _window = window;
        // Set Spaces membership before AppKit orders the window on screen.
        if (OperatingSystem.IsMacOS()) MacOverlay(window, true);
        window.Show();
        if (OperatingSystem.IsMacOS()) MacOverlay(window, true);
        window.Activate();
        surface.Focus();
        surface.Start();
    }

    public void Close()
    {
        var closing = _window;
        _window = null;
        closing?.Close();
    }

    private sealed class RingSurface : Control
    {
        public const int Frame = 344;
        private const double Outer = 150;
        private const double Inner = 63;
        private const double OpenDuration = 0.26;
        private const double Stagger = 0.016;
        private const double PopOut = 7;
        private static readonly Point Center = new(Frame / 2.0, Frame / 2.0);
        private static readonly Typeface Semibold = new(FontFamily.Default, weight: FontWeight.SemiBold);
        private static readonly Typeface Regular = new(FontFamily.Default);
        private static readonly RadialGradientBrush Shadow = new()
        {
            GradientStops =
            {
                new GradientStop(Colors.Transparent, 0),
                new GradientStop(Colors.Transparent, (Outer - 18) / (Outer + 14)),
                new GradientStop(Color.FromArgb(46, 0, 0, 0), (Outer - 2) / (Outer + 14)),
                new GradientStop(Colors.Transparent, 1),
            },
        };
        private static readonly Geometry AddIcon = Geometry.Parse("M 3,8 L 13,8 M 8,3 L 8,13");
        private static readonly Geometry CalendarIcon = Geometry.Parse(
            "M 3,3 L 13,3 Q 14,3 14,4 L 14,13 Q 14,14 13,14 L 3,14 Q 2,14 2,13 L 2,4 Q 2,3 3,3 Z M 2,6 L 14,6 M 5,2 L 5,4 M 11,2 L 11,4");
        private static readonly Geometry MoreIcon = Geometry.Parse("M 2,5 L 6,5 L 8,7 L 14,7 L 14,12 L 2,12 Z M 5,9.5 L 11,9.5");
        private static readonly Palette Light = new("#FFFFFF", "#111E45", "#536183", "#24111E45", Product.Accent);
        private static readonly Palette Dark = new("#192445", "#F0F4FF", "#B1BDDE", "#24C6D5FF", Product.DarkAccent);

        private readonly string _title;
        private readonly string _closeHint;
        private readonly RingOption[] _options;
        private readonly RadialLayout _layout;
        private readonly double[] _hover;
        private readonly Action<int> _choose;
        private readonly DispatcherTimer _timer;
        private readonly Stopwatch _clock = new();
        private readonly Dictionary<(string Text, Typeface Face, double Size, IBrush Brush, double Width, int Lines), FormattedText> _textLayouts = [];
        private double _previousFrame;
        private int _active = -1;
        private IPointer? _pressed;

        public RingSurface(string title, RingOption[] options, Action<int> choose)
        {
            _title = title;
            _closeHint = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ru" ? "Esc — закрыть" : "Esc to close";
            _options = options;
            _choose = choose;
            _hover = new double[options.Length];
            _layout = new RadialLayout(options.Length, Center, Inner, Outer);
            Focusable = true;
            ActualThemeVariantChanged += (_, _) => InvalidateVisual();
            AutomationProperties.SetName(this, title);
            AutomationProperties.SetHelpText(this, string.Join(", ", options.Select(option => option.Label)));
            _timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(16) };
            _timer.Tick += (_, _) => Animate();
        }

        public void Start()
        {
            _clock.Restart();
            _timer.Start();
            InvalidateVisual();
        }

        public void Stop() => _timer.Stop();

        protected override void OnPointerMoved(PointerEventArgs e)
        {
            base.OnPointerMoved(e);
            Select(IndexAt(e.GetPosition(this)));
        }

        protected override void OnPointerExited(PointerEventArgs e)
        {
            base.OnPointerExited(e);
            Select(-1);
        }

        protected override void OnPointerPressed(PointerPressedEventArgs e)
        {
            base.OnPointerPressed(e);
            if (e.GetCurrentPoint(this).Properties.PointerUpdateKind == PointerUpdateKind.LeftButtonPressed)
            {
                _pressed = e.Pointer;
                e.Pointer.Capture(this);
                e.Handled = true;
            }
        }

        protected override void OnPointerReleased(PointerReleasedEventArgs e)
        {
            base.OnPointerReleased(e);
            if (_pressed != e.Pointer || e.InitialPressMouseButton != MouseButton.Left)
                return;
            _pressed = null;
            e.Pointer.Capture(null);
            e.Handled = true;
            _choose(IndexAt(e.GetPosition(this)));
        }

        protected override void OnPointerCaptureLost(PointerCaptureLostEventArgs e)
        {
            base.OnPointerCaptureLost(e);
            if (_pressed == e.Pointer)
                _pressed = null;
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            switch (e.Key)
            {
                case Key.Escape:
                    _choose(-1);
                    break;
                case Key.Enter:
                case Key.Space:
                    _choose(_active);
                    break;
                case Key.Left:
                case Key.Up:
                case Key.Tab when e.KeyModifiers.HasFlag(KeyModifiers.Shift):
                    SelectNext(-1);
                    break;
                case Key.Right:
                case Key.Down:
                case Key.Tab:
                    SelectNext(1);
                    break;
                default:
                    return;
            }
            e.Handled = true;
        }

        private double VisualScale => Math.Min(Bounds.Width, Bounds.Height) / Frame;

        private int IndexAt(Point pointer)
        {
            if (_options.Length == 0 || VisualScale <= 0)
                return -1;
            var delta = (pointer - new Point(Bounds.Width / 2, Bounds.Height / 2)) / VisualScale;
            return _layout.Pick(delta.X, delta.Y, PopOut);
        }

        private void SelectNext(int step)
        {
            if (_options.Length == 0)
                return;
            var next = _active < 0 && step < 0 ? _options.Length - 1 : (_active + step + _options.Length) % _options.Length;
            Select(next);
        }

        private void Select(int option)
        {
            if (option == _active)
                return;
            _active = option;
            if (!_timer.IsEnabled)
            {
                _previousFrame = _clock.Elapsed.TotalSeconds;
                _timer.Start();
            }
            InvalidateVisual();
        }

        private void Animate()
        {
            var now = _clock.Elapsed.TotalSeconds;
            var rate = 1 - Math.Exp(-Math.Max(0, now - _previousFrame) / 0.048);
            _previousFrame = now;
            var animating = now < OpenDuration + _options.Length * Stagger;
            for (var index = 0; index < _hover.Length; index++)
            {
                var target = index == _active ? 1.0 : 0.0;
                _hover[index] += (target - _hover[index]) * rate;
                if (Math.Abs(target - _hover[index]) < 0.004)
                    _hover[index] = target;
                else
                    animating = true;
            }
            InvalidateVisual();
            if (!animating)
                _timer.Stop();
        }

        public override void Render(DrawingContext context)
        {
            base.Render(context);
            context.DrawRectangle(Brushes.Transparent, null, new Rect(Bounds.Size));
            if (VisualScale <= 0)
                return;
            var scale = VisualScale;
            using var scaled = context.PushTransform(Matrix.CreateScale(scale, scale) *
                Matrix.CreateTranslation((Bounds.Width - Frame * scale) / 2, (Bounds.Height - Frame * scale) / 2));
            var palette = ActualThemeVariant == ThemeVariant.Dark ? Dark : Light;
            var time = _clock.Elapsed.TotalSeconds;
            var opening = Math.Clamp(time / OpenDuration, 0, 1);
            using (context.PushOpacity(opening))
                context.DrawEllipse(Shadow, null, Center + new Vector(0, 4), Outer + 14, Outer + 14);

            for (var index = 0; index < _options.Length; index++)
            {
                var open = EaseOut(Math.Clamp((time - index * Stagger) / OpenDuration, 0, 1));
                var hover = _hover[index];
                var sector = _layout[index];
                var offset = sector.Direction * (hover * PopOut);
                var size = (0.78 + 0.22 * open) * (1 + hover * 0.025);
                using var transform = context.PushTransform(Matrix.CreateTranslation(-Center.X, -Center.Y) *
                    Matrix.CreateRotation((1 - open) * -0.12) * Matrix.CreateScale(size, size) *
                    Matrix.CreateTranslation(Center.X + offset.X, Center.Y + offset.Y));
                using var fade = context.PushOpacity(open);
                using (context.PushOpacity(0.96))
                    context.DrawGeometry(palette.Surface, palette.Border, sector.Shape);
                if (hover > 0)
                {
                    using var highlight = context.PushOpacity(hover);
                    context.DrawGeometry(palette.Accent, null, sector.Shape);
                }
                var label = Center + sector.Direction * ((Outer + Inner) / 2);
                DrawLabel(context, _options[index], label, hover > 0.55 ? palette.OnAccent : palette.Text);
            }

            context.DrawEllipse(palette.Surface, palette.Border, Center, Inner - 6, Inner - 6);
            const double titleWidth = 94;
            var title = Text(_title, Semibold, 14, palette.Text, titleWidth, 2);
            var hint = Text(_closeHint, Regular, 11.5, palette.Secondary, titleWidth, 1);
            const double markSize = 25;
            var top = Center.Y - (markSize + 6 + title.Height + hint.Height + 2) / 2;
            context.DrawImage(Product.Mark(palette == Dark), new Rect(Center.X - markSize / 2, top, markSize, markSize));
            var textOrigin = new Point(Center.X - titleWidth * .5, top + markSize + 6);
            context.DrawText(title, textOrigin);
            context.DrawText(hint, textOrigin + new Vector(0, title.Height + 2));
        }

        private void DrawLabel(DrawingContext context, RingOption option, Point center, IBrush brush)
        {
            var icon = option.Icon switch { "plus" => AddIcon, "calendar" => CalendarIcon, "more" => MoreIcon, _ => null };
            var limit = Math.Clamp((Inner + Outer) * Math.Sin(Math.PI / Math.Max(2, _options.Length)) - 12, 57, 82);
            var text = Text(option.Label, Semibold, 13, brush, limit, icon is null ? 3 : 2);
            var iconHeight = icon is null ? 0 : 20;
            var top = center.Y - (text.Height + iconHeight) / 2;
            if (icon is not null)
            {
                using var offset = context.PushTransform(Matrix.CreateTranslation(center.X - 8, top));
                context.DrawGeometry(null, new Pen(brush, 1.55, lineCap: PenLineCap.Round, lineJoin: PenLineJoin.Round), icon);
            }
            context.DrawText(text, new Point(center.X - limit * .5, top + iconHeight));
        }

        private FormattedText Text(string text, Typeface face, double size, IBrush brush, double width, int lines)
        {
            var key = (text, face, size, brush, width, lines);
            return _textLayouts.TryGetValue(key, out var layout) ? layout : _textLayouts[key] =
                new FormattedText(text, CultureInfo.CurrentUICulture, FlowDirection.LeftToRight, face, size, brush)
            {
                MaxTextWidth = width,
                MaxLineCount = lines,
                TextAlignment = TextAlignment.Center,
                Trimming = TextTrimming.CharacterEllipsis,
            };
        }

        private static IBrush GetAccentForeground(Color color)
        {
            static double Linearize(byte channel)
            {
                var normalized = channel / 255.0;
                return normalized <= 0.04045 ? normalized / 12.92 : Math.Pow((normalized + 0.055) / 1.055, 2.4);
            }
            var luminance = 0.2126 * Linearize(color.R) + 0.7152 * Linearize(color.G) + 0.0722 * Linearize(color.B);
            return luminance >= 0.179 ? Brushes.Black : Brushes.White;
        }

        private static double EaseOut(double value) => 1 - Math.Pow(1 - value, 3);

        private sealed class Palette(string surface, string text, string secondary, string border, Color accent)
        {
            public IBrush Accent { get; } = new SolidColorBrush(accent);
            public IBrush OnAccent { get; } = GetAccentForeground(accent);
            public IBrush Surface { get; } = new SolidColorBrush(Color.Parse(surface));
            public IBrush Text { get; } = new SolidColorBrush(Color.Parse(text));
            public IBrush Secondary { get; } = new SolidColorBrush(Color.Parse(secondary));
            public Pen Border { get; } = new(new SolidColorBrush(Color.Parse(border)), 1);
        }
    }
}
