"""PSP EBOOT artwork for the personal build (never shared): ICON0, PIC0, PIC1, plus XMB mockups.

Inputs:  game/box-art.jpg (user's box scan), out/title/reforged-320x240.png (title with REFORGED)
Outputs: out/eboot/ICON0.PNG (144x80), PIC0.PNG (310x180), PIC1.PNG (480x272),
         out/eboot/mock-xmb-list.png and mock-xmb-selected.png (approximate PSP XMB layout), at 2x.
The images derive from copyrighted art, so they stay in out/ (git-ignored).
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = "d:/Repo/hoshigami/"
OUT = ROOT + "out/eboot/"
os.makedirs(OUT, exist_ok=True)
box = Image.open(ROOT + "game/box-art.jpg").convert("RGB")
title = Image.open(ROOT + "out/title/reforged-320x240.png").convert("RGB")
font = lambda size, bold=False: ImageFont.truetype("C:/Windows/Fonts/" + ("arialbd.ttf" if bold else "arial.ttf"), size)

def feather(img, radius):
    """Soft alpha edge: opaque centre fading to 0 at the borders."""
    w, h = img.size
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rectangle((radius, radius, w - radius, h - radius), fill=255)
    out = img.convert("RGBA"); out.putalpha(m.filter(ImageFilter.GaussianBlur(radius / 2))); return out

# PIC1: box-art characters (skip the PlayStation spine on the left and the logo below), cover 480x272.
import cv2
src = np.array(box)
badge = np.zeros(src.shape[:2], np.uint8); badge[0:62, 398:500] = 255   # the RPG/SIM rating badge
src = cv2.inpaint(src, badge, 6, cv2.INPAINT_TELEA)
art = Image.fromarray(src).crop((72, 0, 500, 243)).resize((480, 272), Image.LANCZOS)
# Duotone like the title screen: navy shadows -> pale teal highlights, with more contrast.
g = np.array(art.convert("L")).astype(float) / 255
g = np.clip((g - 0.35) / 0.65, 0, 1) ** 1.4
dark, light = np.array([8, 18, 34]), np.array([135, 180, 195])
duo = dark + (light - dark) * g[..., None]
side = np.linspace(0.6, 1.0, 480)[None, :, None]        # darker on the left, where the XMB text sits
pic1 = Image.fromarray((duo * side).astype(np.uint8))
pic1.save(OUT + "PIC1.PNG")

# Logo from our title screen: HOSHIGAMI + RUINING BLUE EARTH + REFORGED (320x240 coords).
logo = title.crop((30, 100, 292, 170))                  # 262x70
big = logo.resize((logo.width * 3, logo.height * 3), Image.LANCZOS)

# PIC0 (310x180, drawn over PIC1): logo with soft edges, centred lower half.
pic0 = Image.new("RGBA", (310, 180), (0, 0, 0, 0))
l0 = feather(big.resize((300, 80), Image.LANCZOS), 10)
pic0.alpha_composite(l0, (5, 92))
pic0.save(OUT + "PIC0.PNG")

# ICON0 (144x80): logo on a dark slate field, framed.
# ICON0 (144x80): a straight crop of our title screen around the logo (1.8:1).
icon = title.crop((36, 74, 286, 213)).resize((144, 80), Image.LANCZOS).convert("RGBA")
icon = ImageEnhance.Contrast(icon).enhance(1.15)
icon.convert("RGB").save(OUT + "ICON0.PNG")

# ---- Mockups (approximate PSP XMB layout, 480x272, saved at 2x) ----
def wave_bg():
    y = np.linspace(0, 1, 272)[:, None, None]
    top, bot = np.array([18, 58, 120]), np.array([6, 20, 50])
    bg = (top * (1 - y) + bot * y) * np.ones((1, 480, 1))
    img = Image.fromarray(bg.astype(np.uint8))
    d = ImageDraw.Draw(img, "RGBA")
    for k in range(3):
        pts = [(x, 150 + 18 * k + 14 * np.sin(x / 70 + k)) for x in range(0, 481, 6)]
        d.line(pts, fill=(170, 210, 255, 60 - 15 * k), width=3)
    return img

def status(d):
    d.text((392, 8), "29/11 18:40", font=font(11), fill=(255, 255, 255))

def shadow_text(d, xy, s, f, fill=(255, 255, 255)):
    d.text((xy[0] + 1, xy[1] + 1), s, font=f, fill=(0, 0, 0)); d.text(xy, s, font=f, fill=fill)

# 1. Game list on the default background, our icon highlighted between two other titles.
m1 = wave_bg().convert("RGBA"); d = ImageDraw.Draw(m1, "RGBA"); status(d)
shadow_text(d, (40, 30), "Game", font(13, True))
d.text((60, 52), "Memory Stick", font=font(11), fill=(220, 230, 240))
def blank_icon(label):
    im = Image.new("RGBA", (144, 80), (40, 60, 90, 255)); dd = ImageDraw.Draw(im)
    dd.rectangle((0, 0, 143, 79), outline=(120, 140, 170)); dd.text((10, 32), label, font=font(11), fill=(200, 210, 230)); return im
m1.alpha_composite(blank_icon("Other game").resize((72, 40)), (54, 72))
m1.alpha_composite(Image.open(OUT + "ICON0.PNG").convert("RGBA"), (40, 118))
shadow_text(d, (194, 140), "Hoshigami: Reforged", font(15))
m1.alpha_composite(blank_icon("Another game").resize((72, 40)), (54, 206))
m1.resize((960, 544), Image.LANCZOS).save(OUT + "mock-xmb-list.png")

# 2. Hoshigami selected: PIC1 fills the screen, PIC0 on top, icon and title on the left.
m2 = pic1.convert("RGBA"); m2.alpha_composite(pic0, (170, 60))
d = ImageDraw.Draw(m2, "RGBA"); status(d)
m2.alpha_composite(Image.open(OUT + "ICON0.PNG").convert("RGBA"), (40, 96))
shadow_text(d, (40, 182), "Hoshigami: Reforged", font(15))
shadow_text(d, (40, 202), "PlayStation (PS one)", font(10), (210, 220, 230))
m2.resize((960, 544), Image.LANCZOS).save(OUT + "mock-xmb-selected.png")
print("wrote", sorted(os.listdir(OUT)))
