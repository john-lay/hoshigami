"""Write an edited 320x240 title background back into TITLE.D's two 8-bit TIMs, as a patch.

Unchanged pixels keep their original palette index, so the rest of the picture is bit-exact.
Changed pixels are matched to the half's palette, with new colours (k-means) placed in the
palette entries the original never uses. Output: patches/data/title-subtitle.json, a list of
byte runs {addr, from, to} that patches/title-subtitle.js applies.

usage: python tools/title/make_tim.py out/title/reforged-320x240.png
"""
import sys, json
import numpy as np, cv2
from PIL import Image

ROOT = "d:/Repo/hoshigami/"
BASE = 0x80000000            # TITLE.D isn't a program; "addresses" are file offsets + this base
src = open(ROOT + "out/disc/TITLE.D", "rb").read()
new_rgb = np.array(Image.open(ROOT + sys.argv[1]).convert("RGB")).astype(int)
out = bytearray(src)

def c15_to_rgb(v):
    r, g, b = v & 31, (v >> 5) & 31, (v >> 10) & 31
    return np.array([(r << 3) | (r >> 2), (g << 3) | (g >> 2), (b << 3) | (b >> 2)])

def rgb_to_c15(c, stp):
    r, g, b = [int(round(x / 255 * 31)) for x in c]
    v = r | (g << 5) | (b << 10) | stp
    return v if v != 0 else 0x0400      # 0x0000 would be transparent

for half, tim in ((0, 0x9e8), (1, 0xa208)):
    p = tim + 8
    clen = int.from_bytes(src[p:p + 4], "little"); cpos = p + 12
    pal = [int.from_bytes(src[cpos + 2 * i: cpos + 2 * i + 2], "little") for i in range(256)]
    p += clen
    w16 = int.from_bytes(src[p + 8:p + 10], "little"); h = int.from_bytes(src[p + 10:p + 12], "little")
    w = w16 * 2; dpos = p + 12
    idx = np.frombuffer(src, np.uint8, w * h, dpos).reshape(h, w).copy()
    pal_rgb = np.array([c15_to_rgb(v) for v in pal])
    stp = 0x8000 if sum(v & 0x8000 != 0 for v in pal) > 128 else 0
    want = new_rgb[:, half * 160: half * 160 + 160]
    orig = pal_rgb[idx]
    changed = np.abs(want - orig).max(axis=2) > 4
    used = set(np.unique(idx).tolist())
    free = [i for i in range(256) if i not in used]
    cols = want[changed].astype(np.float32)
    print(f"half {half}: {changed.sum()} changed pixels, {len(free)} free palette entries")
    if len(cols):
        k = min(len(free), len(np.unique(cols, axis=0)))
        if k:
            _, _, centers = cv2.kmeans(cols, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 50, 0.5), 4, cv2.KMEANS_PP_CENTERS)
            for i, c in zip(free, centers):
                pal[i] = rgb_to_c15(c, stp); pal_rgb[i] = c15_to_rgb(pal[i])
        # Each changed pixel: nearest colour in the whole (updated) palette.
        d = ((cols[:, None, :] - pal_rgb[None, :, :]) ** 2).sum(axis=2)
        idx[changed] = d.argmin(axis=1)
    for i, v in enumerate(pal):
        out[cpos + 2 * i: cpos + 2 * i + 2] = v.to_bytes(2, "little")
    out[dpos: dpos + w * h] = idx.tobytes()

# Byte runs that differ (gaps under 8 bytes merged).
runs, i, n = [], 0, len(src)
while i < n:
    if src[i] == out[i]: i += 1; continue
    j = i
    while j < n and (src[j] != out[j] or any(src[k] != out[k] for k in range(j, min(j + 8, n)))): j += 1
    runs.append({"addr": BASE + i, "from": src[i:j].hex(), "to": out[i:j].hex()}); i = j
json.dump(runs, open(ROOT + "patches/data/title-subtitle.json", "w"), indent=0)
open(ROOT + "out/title/TITLE.D.new", "wb").write(out)
print(len(runs), "runs,", sum(len(r["to"]) // 2 for r in runs), "bytes")
