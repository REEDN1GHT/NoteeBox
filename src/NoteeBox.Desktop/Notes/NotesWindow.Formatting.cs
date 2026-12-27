using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Media;

namespace NoteeBox.Desktop.Notes;

public partial class NotesWindow
{
    private void BuildToolbar(Texts labels)
    {
        AutomationProperties.SetName(FormatBar, labels["format.toolbar"]);
        void Add(string name, Control content, bool group = false)
        {
            var label = labels["format." + name];
            var button = new Button
            {
                Content = content, Width = 32, Height = 32, MinHeight = 32,
                Padding = default, Margin = new Thickness(group ? 8 : 0, 0, 0, 0),
                HorizontalContentAlignment = HorizontalAlignment.Center,
                VerticalContentAlignment = VerticalAlignment.Center
            };
            button.Classes.Add("icon");
            ToolTip.SetTip(button, label);
            AutomationProperties.SetName(button, label);
            button.Click += (_, _) => ApplyFormat(name);
            FormatBar.Children.Add(button);
        }

        static Control Icon(string data) => new Avalonia.Controls.Shapes.Path
        {
            Width = 18, Height = 18, Data = Geometry.Parse(data), Stretch = Stretch.Uniform,
            StrokeThickness = 1.7, StrokeLineCap = PenLineCap.Round, StrokeJoin = PenLineJoin.Round,
            [!Avalonia.Controls.Shapes.Shape.StrokeProperty] =
                new Avalonia.Data.Binding("Foreground") { RelativeSource = new Avalonia.Data.RelativeSource(Avalonia.Data.RelativeSourceMode.FindAncestor) { AncestorType = typeof(Button) } }
        };

        Add("bold", new TextBlock { Text = "B", FontSize = 16, FontWeight = FontWeight.Bold });
        Add("italic", new TextBlock { Text = "I", FontSize = 16, FontStyle = FontStyle.Italic, FontWeight = FontWeight.SemiBold });
        Add("strike", new TextBlock { Text = "S", FontSize = 16, TextDecorations = TextDecorations.Strikethrough });
        Add("heading", new TextBlock { Text = "H1", FontWeight = FontWeight.SemiBold }, true);
        Add("subheading", new TextBlock { Text = "H2", FontWeight = FontWeight.SemiBold });
        Add("list", Icon("M9 5 H21 M9 12 H21 M9 19 H21 M3 5 H4 M3 12 H4 M3 19 H4"), true);
        Add("numbered", Icon("M10 6 H21 M10 17 H21 M3 4 L5 3 V9 M3 14 Q6 11 6 15 L3 20 H7"));
        Add("task", Icon("M3 4 H20 V21 H3 Z M7 12 L11 16 L17 9"));
        Add("quote", Icon("M4 13 H9 V19 H3 V13 Q3 7 9 5 M15 13 H20 V19 H14 V13 Q14 7 20 5"), true);
        Add("link", Icon("M10 13 Q13 16 16 13 L20 9 Q23 6 20 3 Q17 0 14 3 L11 6 M14 11 Q11 8 8 11 L4 15 Q1 18 4 21 Q7 24 10 21 L13 18"));
        Add("code", Icon("M7 6 L1 12 L7 18 M17 6 L23 12 L17 18 M14 3 L10 21"));
        Add("fence", Icon("M2 8 V3 H7 M17 3 H22 V8 M2 16 V21 H7 M17 21 H22 V16 M9 9 L6 12 L9 15 M15 9 L18 12 L15 15"));
    }

    private void InsertLink(object? sender, RoutedEventArgs e) => ApplyFormat("link", LinkAddress.Text ?? "");
    private void CancelLink(object? sender, RoutedEventArgs e) => DismissLink();
    private void DismissLink()
    {
        LinkBar.IsVisible = false;
        SetStatus(null);
        NoteText.Focus();
    }

    private void ApplyFormat(string command, string? url = null)
    {
        if (command == "link" && url == null)
        {
            LinkAddress.Text = "";
            LinkBar.IsVisible = true;
            LinkAddress.Focus();
            return;
        }
        var start = Math.Min(NoteText.SelectionStart, NoteText.SelectionEnd);
        var end = Math.Max(NoteText.SelectionStart, NoteText.SelectionEnd);
        var edit = MarkdownEditing.Format(new(NoteText.Text ?? "", start, end, command, url));
        if (edit is null)
        {
            SetStatus(command == "link" ? "format.invalid" : "format.limit", error: true);
            return;
        }
        DismissLink();
        NoteText.SelectionStart = edit.Start;
        NoteText.SelectionEnd = edit.End;
        NoteText.SelectedText = edit.Value;
        NoteText.SelectionStart = edit.Anchor;
        NoteText.SelectionEnd = edit.Caret;
    }
}
