#!/usr/bin/env python3
"""NoteeBox release tooling. Python 3.9+, OpenSSL CLI. No third-party modules."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PROJECT = Path("src/NoteeBox.Desktop/NoteeBox.Desktop.csproj")
PUB = Path("src/NoteeBox.Desktop/Updates/release-public.pem")
SETUP = "NoteeBox-Setup-win-x64.exe"
PORTABLE = "NoteeBox-win-x64.zip"
SUMS = "SHA256SUMS.txt"
MANIFEST = "update-manifest.json"
SIG = "update-manifest.sig"
VERSION = re.compile(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)")
LIMIT = 2**31 - 1


def openssl(*args, data=None):
    p = subprocess.run(["openssl", *map(str, args)], input=data, capture_output=True)
    if p.returncode:
        # Never include the private key, environment, or input in an error.
        raise ValueError(f"OpenSSL {args[0]} failed: {p.stderr.decode(errors='replace')[-500:]}")
    return p.stdout


def tag_version(tag):
    version = tag[1:] if tag.startswith("v") else ""
    if not VERSION.fullmatch(version) or any(int(v) > LIMIT for v in version.split(".")):
        raise ValueError("Expected a stable version tag, e.g. v1.2.3")
    return version


def check_tag(tag, project):
    v = tag_version(tag)
    values = ET.parse(project).findall("./PropertyGroup/Version")
    if len(values) != 1 or (values[0].text or "").strip() != v:
        raise ValueError(f"Tag {tag} must match the one <Version> value in {project}")
    return v


def exclusive_write(path, data, mode):
    with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, mode), "wb") as f:
        f.write(data)


def init_key(private, root=ROOT):
    root, private = Path(root).resolve(), Path(private).expanduser().resolve()
    public = root / PUB
    if private.is_relative_to(root):
        raise ValueError("Store the private key outside this checkout, in a private folder")
    if public.exists() or private.exists():
        raise ValueError("Key already exists. Refusing to overwrite an update trust root")
    public.parent.mkdir(parents=True, exist_ok=True)
    private.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    key = openssl("genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072")
    pub = openssl("pkey", "-pubout", data=key)
    exclusive_write(private, key, 0o600)
    exclusive_write(public, pub, 0o644)
    return public


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def create_manifest(assets, public, tag, project, secret):
    v = check_tag(tag, project)
    if not secret.strip():
        raise ValueError("Missing environment secret RELEASE_SIGNING_PRIVATE_KEY_PEM")
    if not public.is_file():
        raise ValueError(f"Missing tracked public key: {public}")
    key_type = openssl("rsa", "-pubin", "-in", public, "-text", "-noout")
    bits = re.search(rb"\((\d+) bit\)", key_type)
    if not bits or int(bits[1]) < 3072:
        raise ValueError("Expected a pinned RSA public key of at least 3072 bits")
    actual_pub = openssl("pkey", "-pubout", "-outform", "DER", data=secret)
    pinned_pub = openssl("pkey", "-pubin", "-in", public, "-pubout", "-outform", "DER")
    if actual_pub != pinned_pub:
        raise ValueError("Signing key does not match the public key embedded in NoteeBox")

    sums = {}
    for line in (assets / SUMS).read_text(encoding="ascii").splitlines():
        m = re.fullmatch(r"([0-9a-f]{64})  ([^/\\]+)", line)
        if not m or m[2] in sums:
            raise ValueError("Unexpected checksum format or duplicate asset")
        sums[m[2]] = m[1]
    if set(sums) != {SETUP, PORTABLE}:
        raise ValueError("Expected exactly the installer and portable ZIP in SHA256SUMS")
    for name in (SETUP, PORTABLE):
        file = assets / name
        if file.is_symlink() or not file.is_file() or file.stat().st_size <= 0 or digest(file) != sums[name]:
            raise ValueError(f"Missing, empty or corrupt release asset: {name}")

    manifest = {"schema": 1, "version": v, "asset": SETUP, "sha256": sums[SETUP],
                "size": (assets / SETUP).stat().st_size}
    raw = json.dumps(manifest, separators=(",", ":"), ensure_ascii=True).encode("ascii") + b"\n"
    # Sign original bytes. Signer runs on a disposable Linux host with a private temporary directory.
    with tempfile.TemporaryDirectory() as tmp:
        temp = Path(tmp)
        msg, key, sig = temp / "manifest", temp / "key", temp / "sig"
        msg.write_bytes(raw)
        exclusive_write(key, secret, 0o600)
        signed = openssl("dgst", "-sha256", "-sign", key, "-sigopt", "rsa_padding_mode:pkcs1", msg)
        sig.write_bytes(signed)
        openssl("dgst", "-sha256", "-verify", public, "-signature", sig,
                "-sigopt", "rsa_padding_mode:pkcs1", msg)
    (assets / MANIFEST).write_bytes(raw)
    (assets / SIG).write_bytes(signed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    cmd = parser.add_subparsers(dest="command", required=True)
    key = cmd.add_parser("init-key", help="Create a private key OUTSIDE repo and a tracked public key")
    key.add_argument("private", type=Path)
    tag = cmd.add_parser("check-tag", help="Verify release tag and project version agree")
    tag.add_argument("tag")
    sign = cmd.add_parser("sign", help="Verify build output, then create and verify a release manifest")
    sign.add_argument("tag")
    sign.add_argument("assets", type=Path)
    args = parser.parse_args()
    if args.command == "init-key":
        print(f"Created public key: {init_key(args.private)}. Never commit the private PEM.")
    elif args.command == "check-tag":
        print(check_tag(args.tag, ROOT / PROJECT))
    else:
        secret = os.environ.pop("RELEASE_SIGNING_PRIVATE_KEY_PEM", "").encode("ascii")
        create_manifest(args.assets, ROOT / PUB, args.tag, ROOT / PROJECT, secret)
        print("Verified installer, portable ZIP, public key and manifest signature.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, ET.ParseError) as e:
        sys.exit(str(e))
