using Markdig;
using Markdig.Extensions.TaskLists;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;

namespace NoteeBox.Desktop.Notes;

// The same small, inert presentation model is used by Avalonia and the dashboard.
// Never send HTML to a view or fetch remote images from a synced note.
internal static class NoteMarkdown
{
    internal sealed record Part(string Text, bool Bold = false, bool Italic = false,
        bool Strike = false, bool Code = false, string? Link = null);
    internal sealed record Line(int Heading, bool Quote, int Indent, string Marker, List<Part> Parts);

    private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder()
        .DisableHtml().UseEmphasisExtras().UseTaskLists().Build();

    public static List<Line> Parse(string source)
    {
        List<Line> lines = [];
        void Visit(Block block, int depth = 0, bool quote = false, string marker = "")
        {
            if (block is ContainerBlock container)
            {
                var list = container as ListBlock;
                if (!int.TryParse(list?.OrderedStart, out var index)) index = 1;
                foreach (var child in container)
                {
                    Visit(child, depth + (list is null ? 0 : 1), quote || block is QuoteBlock,
                        list == null ? marker : list.IsOrdered ? $"{index++}." : "•");
                    marker = "";
                }
                return;
            }
            if (block is not LeafBlock leaf) return;
            List<Part> parts = [];
            if (leaf is CodeBlock code) parts.Add(new(code.Lines.ToString(), Code: true));
            else if (leaf is ThematicBreakBlock) parts.Add(new("──────"));
            else if (leaf.Inline is { } inline) Append(inline, new(""), parts, 0);
            if (parts.Count == 0) return;
            if (parts[0].Text is "☑" or "☐") marker = "";
            lines.Add(new((leaf as HeadingBlock)?.Level ?? 0, quote, Math.Clamp(depth - 1, 0, 8), marker, parts));
        }
        try { Visit(Markdown.Parse(source, Pipeline)); }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException or FormatException) { return [new(0, false, 0, "", [new(source)])]; }
        return lines;
    }

    private static string? WebLink(string? value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var url) && url.Scheme is "http" or "https" &&
        url.Host.Length != 0 ? url.AbsoluteUri : null;

    private static void Append(ContainerInline parent, Part style, List<Part> parts, int depth)
    {
        if (depth > 64) { parts.Add(new("…")); return; }
        foreach (var node in parent)
        {
            if (node is ContainerInline nested)
            {
                var next = node switch
                {
                    EmphasisInline { DelimiterChar: '~' } => style with { Strike = true },
                    EmphasisInline { DelimiterCount: 2 } => style with { Bold = true },
                    EmphasisInline => style with { Italic = true },
                    LinkInline { IsImage: false } link => style with { Link = WebLink(link.Url) },
                    _ => style
                };
                Append(nested, next, parts, depth + 1);
                continue;
            }
            parts.Add(node switch
            {
                LineBreakInline => style with { Text = "\n" },
                LiteralInline text => style with { Text = text.Content.ToString() },
                HtmlEntityInline entity => style with { Text = entity.Transcoded.ToString() },
                TaskList task => style with { Text = task.Checked ? "☑" : "☐" },
                CodeInline code => style with { Text = code.Content, Code = true },
                AutolinkInline auto => style with { Text = auto.Url, Link = WebLink(auto.Url) },
                _ => style with { Text = node.ToString() ?? "" }
            });
        }
    }
}
