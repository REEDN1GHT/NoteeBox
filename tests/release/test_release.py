import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

MODULE = Path(__file__).resolve().parents[2] / "scripts" / "release.py"
spec = importlib.util.spec_from_file_location("notebox_release", MODULE)
rel = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rel)


class ReleaseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rel.openssl("genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072")
        cls.pub = rel.openssl("pkey", "-pubout", data=cls.key)

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.pk = self.root / "public.pem"
        self.pk.write_bytes(self.pub)
        self.project = self.root / "App.csproj"
        self.project.write_text("<Project><PropertyGroup><Version>1.2.3</Version></PropertyGroup></Project>")
        self.files = {rel.SETUP: b"test installer", rel.PORTABLE: b"test portable"}
        for n, b in self.files.items():
            (self.root / n).write_bytes(b)
        (self.root / rel.SUMS).write_bytes(
            "".join(f"{hashlib.sha256(b).hexdigest()}  {n}\r\n" for n, b in self.files.items()).encode("ascii"))

    def sign(self, tag="v1.2.3"):
        rel.create_manifest(self.root, self.pk, tag, self.project, self.key)

    def test_signed_contract_and_raw_bytes(self):
        self.sign()
        f = self.root / rel.MANIFEST
        obj = json.loads(f.read_bytes())
        self.assertEqual(obj, {"schema": 1, "version": "1.2.3", "asset": rel.SETUP,
                              "sha256": hashlib.sha256(self.files[rel.SETUP]).hexdigest(),
                              "size": len(self.files[rel.SETUP])})
        def verify():
            rel.openssl("dgst", "-sha256", "-verify", self.pk, "-signature", self.root / rel.SIG,
                        "-sigopt", "rsa_padding_mode:pkcs1", f)
        verify()
        f.write_bytes(f.read_bytes().replace(b"1.2.3", b"1.2.4"))
        with self.assertRaises(ValueError):
            verify()

    def test_reject_wrong_tag(self):
        for tag in ["v1.2.4", "v1.2.3-beta", "v1.02.3", "foo", "v1.2.3\n", "v1.2.3.0"]:
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                self.sign(tag)
        self.assertFalse((self.root / rel.SIG).exists())

    def test_reject_corrupt_or_missing(self):
        for n in self.files:
            with self.subTest(asset=n):
                f = self.root / n
                f.write_bytes(b"modified")
                with self.assertRaises(ValueError):
                    self.sign()
                f.unlink()
                with self.assertRaises(ValueError):
                    self.sign()
                f.write_bytes(self.files[n])

    def test_reject_duplicate_checksum(self):
        f = self.root / rel.SUMS
        f.write_bytes(f.read_bytes() + f.read_bytes())
        with self.assertRaises(ValueError):
            self.sign()

    def test_reject_wrong_key(self):
        other = rel.openssl("genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072")
        self.pk.write_bytes(rel.openssl("pkey", "-pubout", data=other))
        with self.assertRaisesRegex(ValueError, "does not match"):
            self.sign()
        self.assertFalse((self.root / rel.SIG).exists())

    def test_key_helper_refuses_existing_or_inside_checkout(self):
        repo = self.root / "checkout"
        repo.mkdir()
        private = self.root / "outside" / "private.pem"
        with self.assertRaises(ValueError):
            rel.init_key(repo / "private.pem", repo)
        public = rel.init_key(private, repo)
        self.assertEqual(public.read_bytes(), rel.openssl("pkey", "-pubout", data=private.read_bytes()))
        with self.assertRaises(ValueError):
            rel.init_key(private, repo)
        self.assertFalse((repo / "private.pem").exists())


if __name__ == "__main__":
    unittest.main()
