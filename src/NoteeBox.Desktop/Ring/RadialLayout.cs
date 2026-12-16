using Avalonia;
using Avalonia.Media;

namespace NoteeBox.Desktop.Ring;

/// <summary>One direction per choice, shared by drawing, hover and pointer selection.</summary>
internal sealed class RadialLayout
{
    internal readonly record struct Sector(Vector Direction, StreamGeometry Shape);
    private readonly Sector[] _sectors;
    private readonly double _inner;
    private readonly double _outer;
    public Sector this[int index] => _sectors[index];

    public RadialLayout(int count, Point origin, double inner, double outer)
    {
        _inner = inner;
        _outer = outer;
        _sectors = new Sector[count];
        for (var i = 0; i < count; i++)
        {
            double heading = Math.Tau * i / count - Math.PI / 2;
            _sectors[i] = new Sector(Unit(heading), Draw(origin, heading, Math.PI / count));
        }
    }

    public int Pick(double x, double y, double extension)
    {
        var lengthSquared = x * x + y * y;
        var limit = _outer + extension;
        if (lengthSquared < _inner * _inner || lengthSquared > limit * limit)
            return -1;

        var closest = -1;
        var best = double.NegativeInfinity;
        for (var i = 0; i < _sectors.Length; i++)
        {
            var axis = _sectors[i].Direction;
            var projection = axis.X * x + axis.Y * y;
            if (projection <= best) continue;
            closest = i;
            best = projection;
        }
        return closest;
    }

    private static Vector Unit(double radians) => new(Math.Cos(radians), Math.Sin(radians));

    private StreamGeometry Draw(Point center, double heading, double half)
    {
        var shape = new StreamGeometry();
        using var pen = shape.Open();
        if (_sectors.Length == 1)
        {
            pen.SetFillRule(FillRule.EvenOdd);
            foreach (var r in new[] { _inner, _outer })
            {
                var axis = new Vector(r, 0);
                pen.BeginFigure(center + axis, true);
                pen.ArcTo(center - axis, new Size(r, r), 0, false, SweepDirection.Clockwise);
                pen.ArcTo(center + axis, new Size(r, r), 0, false, SweepDirection.Clockwise);
                pen.EndFigure(true);
            }
            return shape;
        }

        // The two edges of each gap are parallel. A corner's centre lies on the
        // offset edge and on a concentric circle, so its two tangents follow directly.
        const double inset = 1.5;
        var fillet = Math.Min(8, Math.Min((_outer - _inner) / 3, _inner * Math.Sin(half) / 2));
        (Point Rim, Point Edge) Tangents(int side, double radius, double orbit)
        {
            var ray = Unit(heading + side * half);
            var normal = new Vector(ray.Y * side, -ray.X * side);
            var offset = inset + fillet;
            var along = ray * Math.Sqrt(orbit * orbit - offset * offset);
            var rim = center + (along + normal * offset) * (radius / orbit);
            return (rim, center + along + normal * inset);
        }

        var outerLeft = Tangents(-1, _outer, _outer - fillet);
        var outerRight = Tangents(1, _outer, _outer - fillet);
        var innerLeft = Tangents(-1, _inner, _inner + fillet);
        var innerRight = Tangents(1, _inner, _inner + fillet);
        void Arc(Point point, double radius, SweepDirection sweep = SweepDirection.Clockwise) =>
            pen.ArcTo(point, new Size(radius, radius), 0, false, sweep);

        pen.BeginFigure(outerLeft.Edge, true);
        Arc(outerLeft.Rim, fillet);
        Arc(outerRight.Rim, _outer);
        Arc(outerRight.Edge, fillet);
        pen.LineTo(innerRight.Edge);
        Arc(innerRight.Rim, fillet);
        Arc(innerLeft.Rim, _inner, SweepDirection.CounterClockwise);
        Arc(innerLeft.Edge, fillet);
        pen.EndFigure(true);
        return shape;
    }
}
