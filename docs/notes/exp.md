# EXP and levels (goal 3): notes

Found 28 Nov 2026. All addresses are the US release.

## Unit fields (roster record, 0x98 bytes from `800975d0`)

| Offset | Meaning |
|---|---|
| +0x00 | pointer to the unit's battle object (in battle) |
| +0x2c | EXP (word), 0–99; 100 = level up |
| +0x56 | level (halfword), at most 99 |
| +0x7a | RAP used this turn (see battle-menus.md) |

## How EXP is awarded in battle

1. **A formula works out the award** and stores it at battle object +100, capped at 100.
   - Attacks, CF and more: `8001ed58` (SLUS) and the helpers it calls (`8003cbe8`, `8003ce08`, …).
   - Items: `80108d28` (GAME.BIN), roughly (x + 3) / 4. A Healing Fruit gave 5–6.
2. **The pop-up task** `800f6544` (GAME.BIN, inside `800f63b4`):
   - If the amount is > 0, it's set to 0 at level 99.
   - The "N Exp" text is made with `801135e4(object, amount, 2)`.
3. **The award task** `800f703c` (GAME.BIN): EXP += amount, then the level-up check `8003c778(unit, 0)`.
4. **The level-up check** `8003c778(unit, force)` (SLUS):
   - Without force, it returns 0 when EXP < 100.
   - At level 99 it stops.
   - Otherwise it does level + 1, **EXP = 0** (the leftover was lost), and then raises stats.
   - Forced level-ups (force = 1) come from `800440fc` and `800476c4`, which look like events or recruits.
   - It levels **once per call**, so one award can give at most one level.

## Step 3a: EXP ×2 and leftover EXP carries over

- **`patches/exp-multiplier.js`:** the pop-up task multiplies the amount and stores it back, so the text and the EXP added agree.
  - **Setting:** `EXP_SHIFT` (0 = ×1, 1 = ×2, 2 = ×4).
- **`patches/exp-carryover.js`:** the level-up check now sets EXP = max(EXP − 100, 0) instead of 0.
  - The level-99 path no longer rewrites the level to 99 (it can't be higher anyway).
- **Tested 28 Nov 2026 (LV65 save):**
  - With Fazz at 97 EXP, a Healing Fruit showed "12 Exp" (6 × 2).
  - He went to level 66 with 9 EXP (97 + 12 − 100). HP max rose (7363 → 7562).
- **Not yet:**
  - DEV (devotion points).
  - The catch-up bonus for characters below the party average.
  - Enemy levels.
  - Forced level-ups weren't tested; the max(…, 0) is there for them.
