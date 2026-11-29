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

The converters are `tools/tim2png.js <file> <offset hex> <out.png> [palette]` and `tools/title-bg.js <out.png> [scale]`. A PNG → TIM converter (with 256-colour reduction per half) is still to be written when the new art exists.
