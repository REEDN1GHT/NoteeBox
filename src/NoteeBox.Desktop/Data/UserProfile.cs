namespace NoteeBox.Desktop.Data;

internal static class UserProfile
{
    public static string DefaultDirectory()
    {
        if (OperatingSystem.IsMacOS())
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                "Library", "Application Support", Product.DataDirectoryName, "Data");
        // Respect Windows Known Folder redirection, including OneDrive and network locations.
        var documents = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments,
            Environment.SpecialFolderOption.DoNotVerify);
        if (string.IsNullOrWhiteSpace(documents))
        {
            var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            if (string.IsNullOrWhiteSpace(home))
                throw new IOException("Unable to locate the user's Documents folder.");
            documents = Path.Combine(home, "Documents");
        }
        return Path.Combine(documents, Product.DataDirectoryName);
    }

    public static void InitializeDefault(string directory)
    {
        if (OperatingSystem.IsMacOS())
        {
            Directory.CreateDirectory(directory);
            return;
        }
        var documents = Path.GetDirectoryName(directory)!;
        var legacy = Path.Combine(documents, Product.LegacyDirectoryName);
        if (Directory.Exists(legacy))
        {
            // An existing Documents profile can contain user-created spaces with no notes.
            Initialize(directory, legacy, copyEmptySpaces: true);
            return;
        }
        var roaming = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        if (string.IsNullOrWhiteSpace(roaming))
            Directory.CreateDirectory(directory);
        else
            Initialize(directory, Path.Combine(roaming, Product.LegacyDirectoryName));
    }

    public static void Initialize(string directory, string previous, bool copyEmptySpaces = false)
    {
        // The entire Documents profile wins, including an intentionally empty one.
        if (Directory.Exists(directory))
            return;

        if (!Directory.Exists(previous))
        {
            Directory.CreateDirectory(directory);
            return;
        }

        // Stage a profile once. Leave the old profile intact and never merge into a live one.
        var staging = directory + ".import-" + Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(staging);
        try
        {
            var settings = Path.Combine(previous, "settings.json");
            if (File.Exists(settings))
                File.Copy(settings, Path.Combine(staging, "settings.json"));

            var notes = Path.Combine(previous, "notes.json");
            if (File.Exists(notes) && (copyEmptySpaces || new NotesStore(previous).GetSnapshot().Notes.Count > 0))
                File.Copy(notes, Path.Combine(staging, "notes.json"));

            var boards = Path.Combine(previous, "boards");
            if (Directory.Exists(boards))
            {
                var target = Directory.CreateDirectory(Path.Combine(staging, "boards"));
                foreach (var board in Directory.EnumerateFiles(boards, "*.json"))
                    if (BoardStore.ValidBoardId(Path.GetFileNameWithoutExtension(board)))
                        File.Copy(board, Path.Combine(target.FullName, Path.GetFileName(board)));
            }
            Directory.Move(staging, directory);
        }
        finally
        {
            if (Directory.Exists(staging))
                Directory.Delete(staging, recursive: true);
        }
    }
}
