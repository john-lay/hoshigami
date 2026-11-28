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

- **`patches/exp-awards.js` (was exp-multiplier.js):** the pop-up task multiplies the amount and stores it back, so the text and the EXP added agree.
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

## DEV (devotion points)

- **Unit fields:**
  - +0x30 = DEV (word), 0–99.
  - +0x64 = deity (halfword).
  - +0x58 + deity = rank with that deity (byte), at most 16.
- **It's awarded exactly like EXP:**
  - The amount goes in the battle object at +104.
  - The pop-up task branch at `800f6580` gives no DEV once the rank is 16, and makes the "N DEV" text (type 3).
  - The award task adds it at `800f71cc`.
  - The rank-up check is `8003d144(unit)`: at DEV ≥ 100 and rank < 16 it does rank + 1, **DEV = 0**, and clears unit flag 0x4000.
- An item use (Healing Fruit) gives 2 DEV as well as its EXP.

## Step 3b: DEV ×2 and leftover DEV carries over

- `patches/exp-awards.js` (was exp-multiplier.js) now has a second patch, for DEV (`800f6584`). **Setting:** `DEV_SHIFT`.
- `patches/exp-carryover.js` now has a second patch: the rank-up keeps DEV − 100 (`8003d168`).
- **Tested 28 Nov 2026 (LV65 save, Healing Fruit on Fazz):**
  - Unpatched: +6 EXP, +2 DEV.
  - Patched: "12 Exp" then "4 DEV", and Fazz's EXP and DEV went up by 12 and 4.
  - From 98 DEV: rank 2 → 3, with 2 DEV left over.

## Step 3c: catch-up bonus

- **All three settings are at the top of `patches/exp-awards.js`:**
  - `EXP_SHIFT` and `DEV_SHIFT` set the multipliers.
  - `CATCHUP` turns the bonus on or off.
  - `CATCHUP_SHIFT`: 1 = +50%, 0 = +100%.
- **How it works:** the EXP and DEV pop-up branches call `AWARD(&amount, allowed, shift)` at `8010a448`. It:
  1. applies the multiplier;
  2. averages the levels of the deployed, living party (roster flags `& 0x1d == 0x15`; enemies don't have 0x10);
  3. adds amount >> `CATCHUP_SHIFT` when the unit's level is below that average;
  4. stores the result back, so the pop-up shows the final number.
- **Where it lives:** `8010a448` was the Move / Cancel handler (battle state 7). That code is dead because `move-confirm` removed the only place that set state 7. The checked state writes are in battle-menus.md.
  - The patch declares `requires: ["move-confirm"]`, and build.js refuses to build without it.
- **Item awards are partly random.** A Healing Fruit gave a base of 5–9 EXP and 2–6 DEV across runs, so compare ratios, not single numbers.
- **Tested 28 Nov 2026 (LV65 save, Fazz 65, Sandy 50 deployed):**
  - Fazz is above the average of 57.5: the awards were ×2 (12 EXP, 4 DEV).
  - With Sandy set to 80 (average 72.5): the awards were ×3, e.g. 18 EXP and 6 DEV from bases of 6 and 2.
