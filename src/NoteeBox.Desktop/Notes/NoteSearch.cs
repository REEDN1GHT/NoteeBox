namespace NoteeBox.Desktop.Notes;

internal sealed class NoteSearch(string? query)
{
    private readonly string[] _words = Normalize(query ?? "")
        .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);

    public bool IsEmpty => _words.Length == 0;

    public bool Matches(string text)
    {
        var normalized = Normalize(text);
        foreach (var word in _words)
            if (!normalized.Contains(word, StringComparison.OrdinalIgnoreCase))
                return false;
        return true;
    }

    private static string Normalize(string text) => text.Replace('ё', 'е').Replace('Ё', 'Е');
}
