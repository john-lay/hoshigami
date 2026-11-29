"""Goal 4D step 2: add coin help to the tutorial's "Coin's Statistics" pages (TU/T0.CAT).

Page 1's right panel ("CP regenerates...") gets a note on potential under its existing text; page 3's
right panel (blank in the original) gets tips on casts, engraving and level-ups. Text is drawn in
Yu Gothic Bold 12 (the closest match to the original art), on the original 12 px line grid, and
quantised to the panel's 16 greys. Output: patches/data/tutorial-coin-help.json (changed byte runs)
and a preview out/tut/coin-help-preview.png.

usage: python tools/tutorial/make_coin_help.py
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
from panel import read_tim4, pack_tim4, tim_to_panel, panel_to_tim, c15_rgb

ROOT = "d:/Repo/hoshigami/"
SRC = ROOT + "out/disc/TU/T0.CAT"
FONT = ImageFont.truetype("C:/Windows/Fonts/YuGothB.ttc", 12)
X0, MAXW, PITCH, FIRST_BASE = 4, 136, 12, 15     # margins and line grid measured from the original

PAGE1_RIGHT, PAGE3_RIGHT = 0x1C0E4, 0x21924
ADD = {
    # existing text: 4 lines (baselines 15..51); ours starts after one empty line
    PAGE1_RIGHT: (5, ["The number after the \u201c/\u201d is the coin's potential: the highest MCP that engraving can reach."]),
    PAGE3_RIGHT: (0, [
        "Casts per battle: about MCP \u00f7 CPC.",
        "Engraving can raise MCP up to the potential, and lower CPC and RC to half.",
        "A level-up resets the statistics to the new level's starting values.",
    ]),
}

def wrap(text):
    out, line = [], ""
    for w in text.split():
        t = (line + " " + w).strip()
        if FONT.getlength(t) <= MAXW: line = t
        else: out.append(line); line = w
    out.append(line)
    return out

src = open(SRC, "rb").read()
out = bytearray(src)
previews = []
for off, (start_line, paragraphs) in ADD.items():
    pal, idx, dpos, _ = read_tim4(src, off)
    grey = np.array([c15_rgb(v)[0] for v in pal], float)
    panel = tim_to_panel(idx)
    lines = []
    for k, p in enumerate(paragraphs):
        if k: lines.append("")
        lines += wrap(p)
    last = FIRST_BASE + PITCH * (start_line + len(lines) - 1)
    if last > 136: raise SystemExit(f"{hex(off)}: {len(lines)} lines don't fit (last baseline {last})")
    im = Image.new("L", (144, 144), 0); dr = ImageDraw.Draw(im)
    for i, t in enumerate(lines):
        dr.text((X0, FIRST_BASE + PITCH * (start_line + i)), t, font=FONT, fill=255, anchor="ls")
    a = np.array(im, float)
    q = np.abs(a[..., None] - grey[None, None, :]).argmin(2).astype(np.uint8)
    ink = a > 0
    panel = np.where(ink, np.maximum(panel, q), panel)        # draw over the black background only
    newidx = panel_to_tim(panel, idx)
    out[dpos:dpos + len(pack_tim4(newidx))] = pack_tim4(newidx)
    previews.append(np.array([c15_rgb(v) for v in pal], np.uint8)[panel])
    print(hex(off), f"{len(lines)} new lines:", lines)

runs, i, n = [], 0, len(src)
while i < n:
    if src[i] == out[i]: i += 1; continue
    j = i
    while j < n and (src[j] != out[j] or any(src[k] != out[k] for k in range(j, min(j + 8, n)))): j += 1
    runs.append({"addr": 0x80000000 + i, "from": src[i:j].hex(), "to": out[i:j].hex()}); i = j
json.dump(runs, open(ROOT + "patches/data/tutorial-coin-help.json", "w"), indent=0)
w = Image.new("RGB", (300, 144)); w.paste(Image.fromarray(previews[0]), (0, 0)); w.paste(Image.fromarray(previews[1]), (156, 0))
w.resize((900, 432), Image.NEAREST).save(ROOT + "out/tut/coin-help-preview.png")
print(len(runs), "runs,", sum(len(r["to"]) // 2 for r in runs), "bytes")
