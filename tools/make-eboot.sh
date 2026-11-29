#!/bin/sh
# Build the personal PSP EBOOT: patched disc + our artwork -> out/pbp/PSP/GAME/HOSHIGAMI/EBOOT.PBP
# Needs: tools/psxpackager-1.6.3/ (PSXPackager v1.6.3 win-x64, runs on .NET 6/7; v1.8 needs .NET 10),
#        game/box-art.jpg, Python with Pillow + OpenCV, and a donor EBOOT with the classic unencrypted
#        popstation DATA.PSP (PSXPackager's own one fails on Adrenaline with 80020148), set by DONOR_PBP.
DONOR_PBP="${DONOR_PBP:-D:\Games\PSP\Hoshigami - Running Blue Earth [U] [SLUS-01375]\Hoshigami - Running Blue Earth [U] [SLUS-01375]\SLUS01375\EBOOT.PBP}"
set -e
cd "$(dirname "$0")/.."
node tools/title-bg.js out/title/title-bg-320x240.png >/dev/null
python tools/title/make_reforged.py >/dev/null       # title picture with REFORGED (for ICON0/PIC0)
python tools/eboot/make_assets.py                     # ICON0 / PIC0 / PIC1 -> out/eboot/
node tools/make-disc.js                               # all patches, EDC/ECC fixed -> out/release/
res="out/release/Hoshigami Reforged"; mkdir -p "$res" out/pbp
cp out/eboot/ICON0.PNG out/eboot/PIC0.PNG out/eboot/PIC1.PNG "$res/"
# -v 1: the progress bar crashes without a real console window
tools/psxpackager-1.6.3/psxpackager.exe -i "$(cygpath -w "$PWD/out/release/Hoshigami Reforged.cue")" \
  -o "$(cygpath -w "$PWD/out/pbp")" --import -l 9 -x -v 1
node tools/pbp-title.js "out/pbp/Hoshigami Reforged.pbp" "Hoshigami: Reforged"
node tools/pbp-swap-datapsp.js "out/pbp/Hoshigami Reforged.pbp" "$DONOR_PBP" out/pbp/swapped.pbp
mv -f out/pbp/swapped.pbp "out/pbp/Hoshigami Reforged.pbp"
mkdir -p out/pbp/PSP/GAME/HOSHIGAMI
mv -f "out/pbp/Hoshigami Reforged.pbp" out/pbp/PSP/GAME/HOSHIGAMI/EBOOT.PBP
node tools/pbp-info.js out/pbp/PSP/GAME/HOSHIGAMI/EBOOT.PBP out/eboot
