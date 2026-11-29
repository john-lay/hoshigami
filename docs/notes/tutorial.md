# Tutorial (Option → Tutorial, Elera): notes

Found 29 Nov 2026.

## How it's stored

- Topics and Elera's lines are ordinary text (MAP.BIN strings, e.g. "Coin's Statistics"). **The pages themselves are pictures**: files in `TU/` and `T2/` (a `0x430000NN` header with NN sections: NN/2 sprite lists, then NN/2 TIMs).
  - Each TIM is 128×168; text panels are 4 bpp with a 16-grey palette, screenshots are 8 bpp.
  - Each sprite list (`1, 0, 12, 0`, then 12 × 20 bytes: source x,y; screen x,y (+56 offset); clut; tpage; w,h; …) draws one image as a **144×144 panel**: `panel[0:144, 0:128] = tim[0:144, 0:128]`, and the panel's right 16-px column is stored as six 16×24 pieces in the TIM's bottom rows (`tim[144:168, 16k:16k+16] = panel[24k:24k+24, 128:144]`). `tools/tutorial/panel.py` converts both ways.
  - A page shows two panels side by side.
- Files found: `TU/T0` Coinfeigm (Coin, Coinfeigm, Coin's Statistics, Seal); `TU/T100`, `T102` Elemental Spirit / Dev; `TU/T2` Skill; `TU/T3` Mercenary; `TU/T4` Tower of Trial; `TU/T5xx` Battle System; `TU/T6` Organization; `TU/T7` Help; `T2/T801xx`, `T802` Legend of King Sarnus. Contact sheets: `out/tut/` (not committed).
- **Text font:** Yu Gothic Bold 12 matches the original art best; 12 px line pitch, first baseline y 15, left margin 4, text width ≤ 136.

## Coin's Statistics (TU/T0.CAT), built 29 Nov 2026 — goal 4D step 2

| Page | Left panel | Right panel |
|---|---|---|
| 1 | MCP | `0x1c0e4`: "CP regenerates…" **+ the potential note** |
| 2 | CPC, RC | RNG, AOE (unchanged) |
| 3 | SR, POT | `0x21924`: was blank, **now casts / engraving / level-up tips** |

- `python tools/tutorial/make_coin_help.py` → `patches/data/tutorial-coin-help.json` → `patches/tutorial-coin-help.js`.
- **Tested** from a fresh boot of the release disc: screenshots `screenshots/tutorial-coin-help-1.png`, `-3.png`.

## Tower of Trial (TU/T4.CAT), fixed 29 Nov 2026

- The sentence "…rare seals that | cannot be purchased from engravers." now ends "…rare seals that | engravers sell only at a high price." Only the right panel (`0xdc64`) changes: its first two lines are cleared and redrawn. `python tools/tutorial/make_tower_text.py` → `patches/data/tutorial-tower.json` → `patches/tutorial-tower.js`.
- **Tested** from a fresh boot; screenshot `screenshots/tutorial-tower-of-trial.png`.
