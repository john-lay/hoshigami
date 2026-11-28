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

## Enemy levels

- **Enemy roster records** (in the slots after the party) are written by **DMA** from the battle data when a battle is chosen, so CPU watchpoints don't see them.
  - Their base level is in that data. Tower floor 10 enemies are level 4; floor 15 enemies are level 6.
- **Scaling happens in battle setup `80043f58` (SLUS),** called from `800447cc`. The loop is at `8004401c`:
  - **highest** = the highest level among player units (flag 0x10, not 0x1000), across the **whole roster**, deployed or not;
  - **lowest** = the lowest enemy level;
  - delta = highest − lowest, capped by this battle's **boost cap**: halfword +16 of the battle data `*(80094e78)`. It's a limit on the boost, not on the level.
  - Every enemy gets delta forced level-ups (`8003c778(unit, 1)`), so the enemies keep their spread: a boss stays as far above the others as it started.
- **Tower of Trial floors have a cap of 0, so Tower enemies never scale.**
- This confirms the research doc's "scale to the highest character, up to a cap", with the detail that the cap limits the boost.

## Step 3d: scale to the average, nothing above average + 2 (`patches/enemy-levels.js`)

- The same 65 words, rewritten:
  - average = the mean level of the same player units;
  - delta = (average − `ENEMY_MARGIN`) − lowest enemy level, capped by the battle's cap as before;
  - each enemy gets min(delta, average + `BOSS_MARGIN` − its level) level-ups.
- **Effect:** ordinary enemies end up at about the average. No enemy is *raised* above average + 2, bosses included. An enemy whose base level is already above that keeps it, because levels can't go down.
- **Where the ceiling is kept:** 36(sp), the unused padding word of the 40-byte frame. The level-up calls clobber the temporary registers.
- **Settings:** `ENEMY_MARGIN` (0, or 1 for one level lower) and `BOSS_MARGIN` (2).
- **Tested 28 Nov 2026 (LV65 save):** I started Tower floor 10, stopped at `800440b0` and set the battle's cap to 99 (it's 0 on the Tower).
  - The roster average is (65+50+61+62+65+65+52+65+64+64) / 10 = 61.
  - All six enemies went from level 4 to **61**.
  - With one enemy's base raised to 10 first, that enemy stopped at **63** (61 + 2) instead of 67.
  - The battle then started normally.
- **Not yet checked:**
  - A real story battle and its cap values.
  - Whether "whole roster" is the right group. Benched low-level characters pull the average down. An option would be the average of the top N, where N = the deploy limit.

## The EXP formula (attacks): `8003cbe8(attacker, target)`

- **EXP = base × bonus / 100 + random,** kept within 1–100.
- **base** = a 9-byte table at `80017738`, indexed by **attacker level − target level**, clamped to −4…+4 (`8003cc98`; its twin `8003ced8`, used by `8003ce08`, reads the same table):

  | Attacker vs target | −4 or lower | −3 | −2 | −1 | 0 | +1 | +2 | +3 | +4 or higher |
  |---|---|---|---|---|---|---|---|---|---|
  | base | 100 | 80 | 60 | 40 | 20 | 10 | 8 | 6 | 4 |

- **bonus** = 100–150% (`8003cce8`). It depends on checks of the attacker (`80059874`, `8004d740`) that aren't identified yet.
- **random** = a small value from a table at `80017744`: usually −1 to +3, occasionally 16. The row depends on `8004d338(attacker)`.
- **Items:** `8003ce08` then (x + 3) / 4, which matches the 5–6 EXP a Healing Fruit gives (same level → 20 / 4).
- **Effect on our changes:**
  - With enemies at the party average, characters above the average earn little (4–10 base).
  - Characters below the enemies' level earn a lot (60–100 base).
  - So the game already has a steep catch-up. The +50% catch-up bonus adds only a little, because one award gives at most one level.
  - **If top characters stall in play:** raise the table's low end (e.g. at least 10).
  - **If stragglers rise too fast:** set `CATCHUP = false`.
- Not checked: whether DEV uses the same table. The only code that reads it is `8003cc98` and `8003ced8`.

## Step 3e: base EXP at least 10 (`patches/exp-table.js`)

- **Decided 28 Nov 2026:** every table entry is raised to at least `EXP_MIN` = 10 (a setting); the high end is unchanged.
  - The table becomes 100 80 60 40 20 10 10 10 10.
  - With ×2, a character above their target still gets at least about 20 EXP per action, roughly 5 actions per level.
- **Tested (LV65 save, Fazz 65 attacks Sandy 50, a kill; state `attacksandy`):**
  - Original table: 12 EXP. New table: 22 EXP (both after ×2).
  - Another run gave 52, from the occasional +16 in the random table.
