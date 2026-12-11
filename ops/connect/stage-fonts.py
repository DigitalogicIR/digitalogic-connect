"""Stage supplied fonts for a local Connect build."""
import argparse
import pathlib
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--yekan-bakh", type=pathlib.Path)
parser.add_argument("--intra", type=pathlib.Path)
parser.add_argument("--license-notice", type=pathlib.Path)
args = parser.parse_args()
target = pathlib.Path(__file__).resolve().parents[2] / "flutter" / "assets"
fonts = [(source, name) for source, name in (
    (args.yekan_bakh, "ConnectYekanBakhVF.ttf"),
    (args.intra, "ConnectIntra.ttf"),
) if source is not None]
if not fonts:
    parser.error("Provide at least one font file")
for source, _ in fonts:
    with source.open("rb") as f:
        if f.read(4) not in (b"\x00\x01\x00\x00", b"OTTO"):
            parser.error(f"{source.name} must be a TrueType or OpenType font")
if args.license_notice is not None and not args.license_notice.is_file():
    parser.error(f"Cannot read {args.license_notice}")
for source, name in fonts:
    shutil.copyfile(source, target / name)
if args.license_notice is not None:
    shutil.copyfile(args.license_notice, target / "ConnectFontLicense.txt")
