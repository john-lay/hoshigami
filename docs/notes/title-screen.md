# Title screen (goal 5): notes

Found 29 Nov 2026 (state `title`).

## Where it is

- **Everything is in `TITLE.D`** (104,556 bytes). `TITLE.DA` (14.8 MB) is all zeros, just padding.
- The background is **one still 320×240 picture with the logo painted in**: HOSHIGAMI, "RUINING BLUE EARTH" and the Japanese tagline 沈みゆく蒼き大地 are part of it. Nothing on the title screen is animated except the menu highlight.
- `TITLE.D` layout:
  - +0: a table of 0x12 section offsets (word `0x43000012` style header, like STG.DAT), then a list of 32×32 tiles: each entry has a colour/mode word (`0x00b67840`), size 32×32 (or 32×16 on the bottom row), texture coordinates and screen position. The background is drawn as these tiles.
  - **TIM at 0x9e8:** left half, 8 bpp, 160×240, own 256-colour palette, VRAM (384, 256).
  - **TIM at 0xa208:** right half, 8 bpp, 160×240, own 256-colour palette, VRAM (512, 256).
  - **TIM at 0x13a28:** 8 bpp, 192×80, VRAM (640, 256): the text sheet (NEW GAME, CONTINUE, OPTION, PRESS START BUTTON, the two copyright lines).
  - **TIM at 0x17848:** 4 bpp, 192×80, 16 palettes, VRAM (768, 256): the menu selection box.
- **Colours:** the left half uses 224 of its 256 palette entries and the right half 218. A redrawn background just has to be reduced to 256 colours per half (each half has its own palette).
- **Same size is safest:** a replacement with the same dimensions and format can be written over the TIMs in place, with no code or layout changes.

## Room for a subtitle (in 320×240 pixels)

- Logo letters: about y 112–135. "RUINING BLUE EARTH": about y 137–143. Japanese tagline: about y 148–163, x 90–245.
- The menu (drawn by code, not part of the picture) starts at about y 180, so the free band under the tagline is only about **16 px**.
- Places a subtitle could go:
  1. In that ~16 px band between the tagline and the menu (tight).
  2. **In place of the Japanese tagline** (about 155×15 px), which English-speaking players can't read anyway.
  3. To the right of the logo's lower line, e.g. beside "RUINING BLUE EARTH".
  4. Anywhere, if we also move the menu down (a code change, not looked at yet).

## Extracted files (not committed: the artwork is the game's)

`out/title/` holds PNG conversions:
- `title-bg-320x240.png` (the full background, joined),
- `title-bg-x3.png` (the same at 3× for drawing on),
- `bg-left.png`, `bg-right.png`, `menu-text-sheet.png`, `cursor-box.png`.

The converters are `tools/tim2png.js <file> <offset hex> <out.png> [palette]` and `tools/title-bg.js <out.png> [scale]`. The way back (PNG → TIM, new colours placed in unused palette entries) is `tools/title/make_tim.py`; see below.

## Built: "REFORGED" in place of the Japanese tagline (29 Nov 2026)

- **`tools/title/make_reforged.py`** paints the new background:
  - It masks the tagline (pixels clearly darker than their surroundings in x 86–256, y 145–163, never the red "RUINING BLUE EARTH") and fills it in with OpenCV inpainting.
  - It draws "REFORGED" in Trajan Pro Bold (cap height 12 px, centred on x 162, top at y 148): a steel gradient (light top, darker bottom) with a dark slate outline, like the logo. It's drawn at 8× and scaled down for smooth edges.
  - Change `CX, TOP, CAP`, `TRACK` or the colours there to adjust it; the text is the first argument.
- **`tools/title/make_tim.py out/title/reforged-320x240.png`** writes it back: unchanged pixels keep their palette index (the rest of the picture is bit-exact); changed pixels get new colours in the 32 / 38 unused palette entries of each half. It writes `patches/data/title-subtitle.json` (58 byte runs, 3,178 bytes), which **`patches/title-subtitle.js`** applies.
- **Tested** by booting the patched disc from scratch: the title shows REFORGED under the logo, and the menu and copyright lines are untouched. State `title_reforged`; screenshot `screenshots/title-reforged.png`.
- To redo it: `node tools/title-bg.js out/title/title-bg-320x240.png`, then the two Python scripts, then `node tools/build.js`.
