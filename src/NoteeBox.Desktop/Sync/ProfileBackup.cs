using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.Json;
using NoteeBox.Desktop.Data;

namespace NoteeBox.Desktop.Sync;

internal sealed record ProfileBackup(NotesFile Data, Dictionary<string, BoardSnapshot> Boards)
{
    internal void Validate()
    {
        NotesStore.Validate(Data);
        if (Boards is null || Data.Notes.Any(n => n.Completed))
            throw new InvalidDataException();
        foreach (var (id, board) in Boards)
            BoardStore.ValidateSnapshot(id, board);
    }
}

internal sealed record RestoreResult(int Spaces, int Notes, int Boards, int Conflicts);

internal sealed partial class BackupService(NotesStore notes, BoardStore boards)
{
    // Use the live stores and a fixed lock order. Never hold a lock during network I/O.
    internal ProfileBackup Capture()
    {
        lock (notes.SyncRoot)
        lock (boards.SyncRoot)
        {
            var local = notes.GetSnapshot();
            return new(new([..local.Spaces], [..local.Notes]), boards.ExportAll());
        }
    }

    // Add-only recovery makes retries safe after an interrupted import.
    internal RestoreResult Restore(ProfileBackup source)
    {
        source.Validate();
        lock (notes.SyncRoot)
        lock (boards.SyncRoot)
        {
            var local = Capture();
            var spaces = local.Data.Spaces.ToDictionary(s => s.Id);
            var names = local.Data.Spaces.ToDictionary(s => s.Name, StringComparer.OrdinalIgnoreCase);
            var mapped = new Dictionary<Guid, Guid>();
            var conflicts = 0;
            foreach (var space in source.Data.Spaces)
            {
                if (spaces.TryGetValue(space.Id, out var existing))
                {
                    if (existing != space) conflicts++;
                }
                else if (names.TryGetValue(space.Name, out var matching))
                {
                    mapped.Add(space.Id, matching.Id);
                }
                else spaces.Add(space.Id, space);
            }
            var items = local.Data.Notes.ToDictionary(n => n.Id);
            foreach (var item in source.Data.Notes)
            {
                var incoming = item with { SpaceId = mapped.GetValueOrDefault(item.SpaceId, item.SpaceId) };
                if (!items.TryAdd(item.Id, incoming) && items[item.Id] != incoming)
                    conflicts++;
            }

            var addedSpaces = spaces.Count - local.Data.Spaces.Length;
            var addedNotes = items.Count - local.Data.Notes.Length;
            if (addedSpaces + addedNotes > 0)
                notes.Import(new([..spaces.Values], [..items.Values]));
            var addedBoards = 0;
            foreach (var (id, board) in source.Boards)
            {
                if (local.Boards.TryGetValue(id, out var current))
                {
                    var type = BoardFileJsonContext.Default.BoardSnapshot;
                    if (JsonSerializer.Serialize(current, type) != JsonSerializer.Serialize(board, type))
                        conflicts++;
                    continue;
                }
                boards.AddRestored(id, board);
                addedBoards++;
            }
            return new(addedSpaces, addedNotes, addedBoards, conflicts);
        }
    }
}

internal static class BackupCodec
{
    // v1: authenticated header (magic, salt, nonce), tag and encrypted gzip JSON.
    private static ReadOnlySpan<byte> Magic => "NBOX0001"u8;
    private const int Header = 8 + 16 + 12;
    private const int Offset = Header + 16;
    internal const int MaxBytes = 128 * 1024 * 1024;
    private const int MaxJson = 256 * 1024 * 1024;

    private static AesGcm Cipher(ReadOnlySpan<byte> header, string password)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(password);
        var key = Rfc2898DeriveBytes.Pbkdf2(password, header.Slice(8, 16), 600_000, HashAlgorithmName.SHA256, 32);
        try { return new AesGcm(key, 16); }
        finally { CryptographicOperations.ZeroMemory(key); }
    }

    internal static byte[] Encode(ProfileBackup profile, string password)
    {
        profile.Validate();
        var json = JsonSerializer.SerializeToUtf8Bytes(profile);
        if (json.Length > MaxJson) throw new InvalidDataException();
        using var buffer = new MemoryStream();
        using (var zip = new GZipStream(buffer, CompressionLevel.Fastest, leaveOpen: true))
            zip.Write(json);
        if (buffer.Length > MaxBytes - Offset) throw new InvalidDataException();
        var output = new byte[Offset + buffer.Length];
        Magic.CopyTo(output);
        RandomNumberGenerator.Fill(output.AsSpan(8, Header - 8));
        using var cipher = Cipher(output.AsSpan(0, Header), password);
        cipher.Encrypt(output.AsSpan(24, 12), buffer.GetBuffer().AsSpan(0, (int)buffer.Length),
            output.AsSpan(Offset), output.AsSpan(Header, 16), output.AsSpan(0, Header));
        return output;
    }

    internal static ProfileBackup Decode(byte[] file, string password)
    {
        if (file.Length is <= Offset or > MaxBytes || !file.AsSpan().StartsWith(Magic))
            throw new InvalidDataException();
        using var cipher = Cipher(file.AsSpan(0, Header), password);
        var packed = new byte[file.Length - Offset];
        cipher.Decrypt(file.AsSpan(24, 12), file.AsSpan(Offset), file.AsSpan(Header, 16),
            packed, file.AsSpan(0, Header));
        using var zip = new GZipStream(new MemoryStream(packed), CompressionMode.Decompress);
        using var json = new MemoryStream();
        var chunk = new byte[81920];
        int read;
        while ((read = zip.Read(chunk)) > 0)
        {
            if (json.Length + read > MaxJson) throw new InvalidDataException();
            json.Write(chunk, 0, read);
        }
        json.Position = 0;
        var profile = JsonSerializer.Deserialize<ProfileBackup>(json) ?? throw new InvalidDataException();
        profile.Validate();
        return profile;
    }
}
