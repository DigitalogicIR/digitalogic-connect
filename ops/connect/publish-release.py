#!/usr/bin/env python3
"""Publish exact, smoke-tested Connect packages into immutable release paths."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("version")
parser.add_argument("--commit", required=True)
parser.add_argument("--channel", choices=("preview", "stable"), required=True)
parser.add_argument("--directory", type=Path, required=True)
parser.add_argument("packages", type=Path, nargs="+")
args = parser.parse_args()
if not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,62}", args.version):
    parser.error("Use a lowercase release version without slashes")
if not re.fullmatch(r"[a-f0-9]{40}", args.commit):
    parser.error("Use the full source commit SHA")

allowed = re.compile(
    r"digitalogic-connect-(?:windows-(?:x86_64|aarch64)\.zip|linux-(?:x86_64|aarch64)\.tar\.gz"
    r"|android-(?:aarch64|armv7|x86_64)\.apk)"
)
files = sorted(args.packages, key=lambda source: source.name)
if len({source.name for source in files}) != len(files):
    parser.error("Duplicate package filenames")
if any(not allowed.fullmatch(source.name) or not source.is_file() for source in files):
    parser.error("The package list contains an unsupported or missing file")
args.directory.mkdir(parents=True, exist_ok=True)
release = args.directory / args.version
if release.exists():
    parser.error("This release directory already exists. Choose a new version.")
with tempfile.TemporaryDirectory(prefix=".staged-", dir=args.directory) as staging:
    content = Path(staging) / "content"
    content.mkdir(mode=0o755)
    manifest = {"version": args.version, "commit": args.commit, "channel": args.channel, "files": []}
    for source in files:
        dest = content / source.name
        shutil.copyfile(source, dest)
        dest.chmod(0o644)
        with dest.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        manifest["files"].append({"name": dest.name, "sha256": digest, "bytes": dest.stat().st_size})
    data = json.dumps(manifest, indent=2) + "\n"
    (content / "manifest.json").write_text(data, encoding="utf-8")
    (content / "manifest.json").chmod(0o644)
    pointer = Path(staging) / "manifest.json"
    pointer.write_text(data, encoding="utf-8")
    pointer.chmod(0o644)
    content.rename(release)
    os.replace(pointer, args.directory / "manifest.json")
print(f"Published {len(files)} verified package entries for {args.version}")
