using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;

namespace NoteeBox.Desktop.Sync;

// The file contains only a marker. Its path selects the keychain item for this profile.
internal static class MacKeychain
{
    private static string Account(string path) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Path.GetFullPath(path))));

    internal static void Save(string path, byte[] payload)
    {
        try
        {
            Check(nb_store(Account(path), payload, payload.Length));
            if (!File.Exists(path)) File.WriteAllText(path, "NoteeBox.Keychain.v1");
        }
        finally { CryptographicOperations.ZeroMemory(payload); }
    }

    internal static byte[] Load(string path)
    {
        var buffer = new byte[65536];
        try
        {
            Check(nb_read(Account(path), buffer, buffer.Length, out int size));
            return buffer[..size];
        }
        finally { CryptographicOperations.ZeroMemory(buffer); }
    }

    internal static void Forget(string path) => Check(nb_forget(Account(path)));

    private static void Check(int status)
    {
        if (status != 0) throw new CryptographicException($"macOS Keychain error {status}");
    }

    [DllImport("NoteeBoxMac")] private static extern int nb_store(string account, byte[] value, int length);
    [DllImport("NoteeBoxMac")] private static extern int nb_read(string account, [Out] byte[] value, int capacity, out int length);
    [DllImport("NoteeBoxMac")] private static extern int nb_forget(string account);
}
