#!/usr/bin/env bash
set -euo pipefail

platform=${1:-linux}
case "$platform" in
    linux)
        case "$(uname -m)" in
            x86_64|aarch64) name="digitalogic-connect-linux-$(uname -m).tar.gz" ;;
            *) printf 'Unsupported Linux architecture\n' >&2; exit 1 ;;
        esac
        ;;
    android-aarch64|android-armv7|android-x86_64) name="digitalogic-connect-$platform.apk" ;;
    *) printf 'Usage: get-connect.sh [linux|android-aarch64|android-armv7|android-x86_64]\n' >&2; exit 2 ;;
esac
test ! -e "$name" || { printf 'Destination already exists: %s\n' "$name" >&2; exit 1; }
base=https://downloads.connect.digitalogic.ir/downloads
tmp=$(mktemp "./.digitalogic-connect.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
curl -fsS --proto '=https' --max-time 30 "$base/manifest.json" -o "$tmp"
release=$(python3 - "$tmp" "$name" <<'PY'
import json
import re
import sys
with open(sys.argv[1], encoding="utf-8") as file:
    manifest = json.load(file)
version = manifest["version"]
if not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,62}", version):
    sys.exit("No verified release is available.")
rows = manifest["files"]
matches = [entry["sha256"] for entry in rows if entry["name"] == sys.argv[2]]
if len(matches) != 1 or not re.fullmatch(r"[a-f0-9]{64}", matches[0]):
    sys.exit("No verified release was listed for this platform.")
print(version, matches[0])
PY
)
read -r version digest <<< "$release"
curl -fsS --proto '=https' --max-time 300 "$base/$version/$name" -o "$tmp"
printf '%s  %s\n' "$digest" "$tmp" | sha256sum --status --check
ln -- "$tmp" "$name"
printf '%s\n' "$name"
