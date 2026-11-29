"""Tutorial, Tower of Trial page (TU/T4.CAT): the sentence "...rare seals that | cannot be purchased
from engravers." is no longer true (seal-stock.js sells them). The right panel's first two lines become
"engravers sell only at a / high price."; the rest of the page is unchanged.
Output: patches/data/tutorial-tower.json, preview out/tut/tower-preview.png.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
from panel import read_tim4, pack_tim4, tim_to_panel, panel_to_tim, c15_rgb

ROOT = "d:/Repo/hoshigami/"
SRC = ROOT + "out/disc/TU/T4.CAT"
FONT = ImageFont.truetype("C:/Windows/Fonts/YuGothB.ttc", 12)
RIGHT = 0xDC64
LINES = ["engravers sell only at a", "high price."]

src = open(SRC, "rb").read(); out = bytearray(src)
pal, idx, dpos, _ = read_tim4(src, RIGHT)
grey = np.array([c15_rgb(v)[0] for v in pal], float)
panel = tim_to_panel(idx)
ink_rows = np.where((panel > 0).any(1))[0]
para2 = ink_rows[ink_rows > 34][0]                   # first row of "Your progress..."
panel[:para2 - 2] = 0                                # clear the two old lines
im = Image.new("L", (144, 144), 0); dr = ImageDraw.Draw(im)
for i, t in enumerate(LINES):
    if FONT.getlength(t) > 136: raise SystemExit(f"too wide: {t}")
    dr.text((4, 15 + 12 * i), t, font=FONT, fill=255, anchor="ls")
a = np.array(im, float)
q = np.abs(a[..., None] - grey[None, None, :]).argmin(2).astype(np.uint8)
panel = np.where(a > 0, q, panel)
new = pack_tim4(panel_to_tim(panel, idx)); out[dpos:dpos + len(new)] = new

runs, i, n = [], 0, len(src)
while i < n:
    if src[i] == out[i]: i += 1; continue
    j = i
    while j < n and (src[j] != out[j] or any(src[k] != out[k] for k in range(j, min(j + 8, n)))): j += 1
    runs.append({"addr": 0x80000000 + i, "from": src[i:j].hex(), "to": out[i:j].hex()}); i = j
json.dump(runs, open(ROOT + "patches/data/tutorial-tower.json", "w"), indent=0)
Image.fromarray(np.array([c15_rgb(v) for v in pal], np.uint8)[panel]).resize((432, 432), Image.NEAREST).save(ROOT + "out/tut/tower-preview.png")
print("paragraph 2 starts at row", para2, "|", len(runs), "runs")
