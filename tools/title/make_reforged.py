"""Goal 5: replace the Japanese tagline on the title background with the subtitle "REFORGED".

Input:  out/title/title-bg-320x240.png  (from tools/title-bg.js)
Output: out/title/reforged-320x240.png  and a 3x preview out/title/reforged-x3.png
"""
import sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = "d:/Repo/hoshigami/"
TEXT = sys.argv[1] if len(sys.argv) > 1 else "REFORGED"
FONT = "C:/Windows/Fonts/TrajanPro-Bold.otf"
CX, TOP, CAP = 162, 148, 12          # centre x, top y and cap height (px) of the subtitle
TRACK = 0.12                         # extra letter spacing, as a fraction of the cap height

bg = np.array(Image.open(ROOT + "out/title/title-bg-320x240.png").convert("RGB"))

# 1. Mask the tagline: dark pixels inside its box, grown a little to catch the anti-aliased edges.
x0, x1, y0, y1 = 86, 256, 144, 163
lum = bg[..., 0] * 0.3 + bg[..., 1] * 0.59 + bg[..., 2] * 0.11
mask = np.zeros(lum.shape, np.uint8)
box = lum[y0:y1, x0:x1]
# "Dark" = clearly darker than the local background (a wide median ignores the thin strokes).
local = cv2.medianBlur(lum.astype(np.uint8), 15).astype(float)
dark = (local - lum) > 10
mask[y0:y1, x0:x1] = (dark[y0:y1, x0:x1] | (box < 120)).astype(np.uint8) * 255
mask = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=2)
# Never touch "RUINING BLUE EARTH" just above: nothing above row 145, and no reddish pixels.
mask[:145] = 0
red = (bg[..., 0].astype(int) - bg[..., 2]) > 25
mask[red] = 0
clean = cv2.inpaint(bg, mask, 4, cv2.INPAINT_TELEA)

# 2. Draw the subtitle large, then shrink it for smooth edges.
S = 8
font = ImageFont.truetype(FONT, int(CAP * S / 0.72))   # Trajan caps are ~0.72 em
glyphs = [(c, font.getbbox(c)) for c in TEXT]
track = int(TRACK * CAP * S)
width = sum(b[2] - b[0] for _, b in glyphs) + track * (len(TEXT) - 1)
asc = min(b[1] for _, b in glyphs); desc = max(b[3] for _, b in glyphs)
pad = 3 * S
W, H = width + 2 * pad, desc - asc + 2 * pad
textmask = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(textmask)
x = pad
for c, b in glyphs:
    d.text((x - b[0], pad - asc), c, font=font, fill=255)
    x += b[2] - b[0] + track

# Fill: a steel gradient like the logo's letters (light top, darker bottom).
ys = np.linspace(0, 1, H)[:, None]
top, bottom = np.array([226, 233, 236]), np.array([96, 112, 120])
grad = np.broadcast_to((top * (1 - ys) + bottom * ys)[:, None, :], (H, W, 3))
fill = Image.fromarray(grad.astype(np.uint8), "RGB")
# Outline: the text mask grown by ~1 px (at final size), in the logo's dark slate.
outline = textmask.filter(ImageFilter.MaxFilter(2 * S + 1))
layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
layer.paste(Image.new("RGBA", (W, H), (28, 40, 46, 255)), (0, 0), outline)
layer.paste(fill.convert("RGBA"), (0, 0), textmask)
small = layer.resize((round(W / S), round(H / S)), Image.LANCZOS)

out = Image.fromarray(clean).convert("RGBA")
out.alpha_composite(small, (CX - small.width // 2, TOP - pad // S))
out = out.convert("RGB")
out.save(ROOT + "out/title/reforged-320x240.png")
out.resize((960, 720), Image.NEAREST).save(ROOT + "out/title/reforged-x3.png")
Image.fromarray(clean).resize((960, 720), Image.NEAREST).save(ROOT + "out/title/no-tagline-x3.png")
print("subtitle", small.size, "at", CX - small.width // 2, TOP - pad // S)
