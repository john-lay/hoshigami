#!/bin/sh
# Take a DuckStation screenshot (game picture only, F10 hotkey) and move it to screenshots/<name>.png
# usage: sh tools/snap.sh <name>
set -e
cd /d/Repo/hoshigami
mkdir -p screenshots
dir=tools/duckstation/screenshots
before=$(ls -t "$dir" 2>/dev/null | head -1)
node tools/ds.js hotkey Screenshot >/dev/null
for i in 1 2 3 4 5 6 7 8 9 10; do
  node tools/ds.js wait 0.5 >/dev/null
  latest=$(ls -t "$dir" | head -1)
  [ "$latest" != "$before" ] && break
done
mv "$dir/$latest" "screenshots/$1.png"
echo "screenshots/$1.png"
