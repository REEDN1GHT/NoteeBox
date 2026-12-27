using System.Text.RegularExpressions;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Notes;

// TextBox and textarea both index UTF-16. Return only the replacement range
// so each editor keeps its own caret, clipboard and undo stack.
internal sealed record FormatRequest(string Text, int Start, int End, string Command, string? Url = null);
internal sealed record TextEdit(int Start, int End, string Value, int Anchor, int Caret);

internal static partial class MarkdownEditing
{
    [GeneratedRegex(@"^(?<indent>[ \t]*)(?<prefix>#{1,6} |[-*+] \[[ xX]\] |[-*+] |[0-9]+[.)] |> )?")]
    private static partial Regex LineStart();

    internal static TextEdit? Format(FormatRequest input)
    {
        var (text, start, end, command, url) = input;
        if (text is null || text.Length > NotesStore.MaxNoteTextLength ||
            start < 0 || start > end || end > text.Length ||
            SplitsCharacter(text, start) || SplitsCharacter(text, end)) return null;

        var edit = command switch
        {
            "bold" => Inline(text, start, end, "**"),
            "italic" => Inline(text, start, end, "*"),
            "strike" => Inline(text, start, end, "~~"),
            "code" => Inline(text, start, end, "\x60"),
            "heading" or "subheading" or "list" or "numbered" or "task" or "quote" or "fence"
                => Block(text, start, end, command),
            "link" => Link(text, start, end, url),
            _ => null
        };
        return edit != null && text.Length - (edit.End - edit.Start) + edit.Value.Length <= NotesStore.MaxNoteTextLength
            ? edit : null;
    }

    private static bool SplitsCharacter(string text, int offset) =>
        offset > 0 && offset < text.Length && (char.IsLowSurrogate(text[offset]) ||
            text[offset - 1] == '\r' && text[offset] == '\n');

    private static TextEdit Inline(string text, int start, int end, string mark)
    {
        while (start < end && char.IsWhiteSpace(text[start])) start++;
        while (end > start && char.IsWhiteSpace(text[end - 1])) end--;
        var selected = text[start..end];
        var size = mark.Length;
        bool Wrapped(string value) => value.Length >= 2 * size &&
            value.StartsWith(mark, StringComparison.Ordinal) && value.EndsWith(mark, StringComparison.Ordinal) &&
            !(mark == "*" && value.StartsWith("**", StringComparison.Ordinal) && !value.StartsWith("***", StringComparison.Ordinal));
        if (start >= size && end + size <= text.Length &&
            text.AsSpan(start - size, size).SequenceEqual(mark) && text.AsSpan(end, size).SequenceEqual(mark))
        {
            var left = start;
            while (left > 0 && text[left - 1] == '*') left--;
            if (mark != "*" || (start - left) % 2 == 1)
                return new(start - size, end + size, selected, start - size, end - size);
        }
        if (Wrapped(selected)) return new(start, end, selected[size..^size], start, end - 2 * size);
        return new(start, end, mark + selected + mark, start + size, end + size);
    }

    private static TextEdit Block(string text, int start, int end, string command)
    {
        // A selection ending at the start of the next line excludes that line.
        var first = text.AsSpan(0, start).LastIndexOf('\n') + 1;
        var last = end > start && text[end - 1] == '\n' ? end - 1 : text.IndexOf('\n', end);
        if (last < 0) last = text.Length;
        if (last > first && text[last - 1] == '\r') last--;
        if (command == "fence")
        {
            var newline = text.Contains("\r\n", StringComparison.Ordinal) ? "\r\n" : "\n";
            var snippet = text[first..last];
            var longest = 0;
            var run = 0;
            foreach (var ch in snippet)
            {
                run = ch == '\x60' ? run + 1 : 0;
                longest = Math.Max(longest, run);
            }
            var fence = new string('\x60', Math.Max(3, longest + 1));
            var opening = fence + newline;
            var closing = newline + fence;
            if (text.AsSpan(0, first).EndsWith(opening, StringComparison.Ordinal) &&
                text.AsSpan(last).StartsWith(closing, StringComparison.Ordinal))
            {
                var offset = first - opening.Length;
                return new(offset, last + closing.Length, snippet, offset, offset + snippet.Length);
            }
            return new(first, last, opening + snippet + closing, first + opening.Length, last + opening.Length);
        }
        var lines = text[first..last].Split('\n');
        var matches = lines.Select(line => LineStart().Match(line)).ToArray();
        bool Active(string prefix) => command switch
        {
            "heading" => prefix == "# ",
            "subheading" => prefix == "## ",
            "numbered" => prefix.Length > 0 && char.IsDigit(prefix[0]),
            "task" => prefix.Contains('['),
            "list" => prefix is "- " or "* " or "+ ",
            _ => prefix == "> "
        };
        var remove = matches.All(match => Active(match.Groups["prefix"].Value));
        var caret = start;
        for (var i = 0; i < lines.Length; i++)
        {
            var match = matches[i];
            var prefix = remove ? "" : command switch
            {
                "heading" => "# ", "subheading" => "## ", "numbered" => $"{i + 1}. ",
                "task" when Active(match.Groups["prefix"].Value) => match.Groups["prefix"].Value,
                "task" => "- [ ] ", "list" => "- ", _ => "> "
            };
            var before = match.Groups["indent"].Value + prefix;
            lines[i] = before + lines[i][match.Length..];
            if (i == 0) caret = first + before.Length + Math.Max(0, start - first - match.Length);
        }
        var result = string.Join('\n', lines);
        return start == end ? new(first, last, result, caret, caret)
            : new(first, last, result, first, first + result.Length);
    }

    private static TextEdit? Link(string text, int start, int end, string? url)
    {
        if (url is not { Length: > 0 and <= 4096 } || !Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)
            || uri.Scheme is not ("http" or "https") || uri.Host.Length == 0) return null;
        var label = start == end ? uri.Host : text[start..end];
        label = label.Replace("\\", "\\\\").Replace("[", "\\[").Replace("]", "\\]");
        var target = uri.AbsoluteUri.Replace("(", "%28").Replace(")", "%29");
        var value = $"[{label}]({target})";
        return new(start, end, value, start + 1, start + label.Length + 1);
    }
}
