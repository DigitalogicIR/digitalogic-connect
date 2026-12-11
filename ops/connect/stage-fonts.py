"""Stage licensed fonts locally for a governed build."""
import argparse
import pathlib
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--yekan-bakh", type=pathlib.Path, required=True)
parser.add_argument("--intra", type=pathlib.Path, required=True)
parser.add_argument("--license-notice", type=pathlib.Path, required=True)
args = parser.parse_args()
target = pathlib.Path(__file__).resolve().parents[2] / "flutter" / "assets"
for source, name in (
    (args.yekan_bakh, "ConnectYekanBakhVF.ttf"),
    (args.intra, "ConnectIntra.ttf"),
):
    with source.open("rb") as f:
        if f.read(4) not in (b"\x00\x01\x00\x00", b"OTTO"):
            parser.error(f"{source.name} must be a TrueType or OpenType font")
    shutil.copyfile(source, target / name)
shutil.copyfile(args.license_notice, target / "ConnectFontLicense.txt")
