# Battle deaths and the party roster: reverse-engineering notes

Found 28 Nov 2026. US release.
- First pass: Tower of Trial floor 1, first visit, party Fazz + Leimrey.
- Second pass: a LV65 late-game memory card save (`node tools/ds.js card <file.gme>`), Tower of Trial floor 1, Fazz + Sandy.

## Party roster (main program data)

- **32 slots of 0x98 (152) bytes each**, from `800975d0` to `800988d0`.
  - The party comes first: Fazz is always slot 0. The battle puts its enemies in the free slots after the party.
  - A slot is in use when flags bit `0x1` is set. Freeing a slot only sets flags to 0: the name and stats stay behind.
- **The battle works on these records directly.**

| Offset | Meaning |
|---|---|
| +0x00 | pointer (to the unit's sprite or battle object; +12 = animation, +84 cleared on death) |
| +0x04 | name (ASCII) |
| +0x18 | flags (see below) |
| +0x56 | level (byte) |
| +0x60 | **current HP** (16-bit) |
| +0x6c | base max HP (16-bit; effective max HP comes from `8004d168(unit)`) |
| +0x7c, +0x7e, +0x80 | equipment (item indexes) |
| +0x82…+0x8c | 6 coin slots (−1 / −2 = empty) |

**Flags (+0x18):**
- `0x1`: slot in use.
- `0x2`: probably female (Sandy, Elena, Leia, Tinn). It picks which of two death routines (sounds?) runs.
- `0x4`: deployed in the current or last battle.
- `0x8`: dead. Set in battle when the unit falls, cleared by the end-of-battle reset.
- `0x10`: player side (clear for enemies).
- `0x1000`: passed to the remove routine as "keep items?". It's cleared for everyone after every battle.
- `0x2000`: skips the after-battle heal.
- `0x4000`: seen on Fazz and some others; meaning unknown. It's in the unit's flags, not the settings word.

## Death in battle: `80114abc(unit)` (battle code, RAM)

It's called straight after damage is subtracted. The damage code at `800f6490`: `hp -= dmg; jal 80114abc`.

1. If HP > 0, return 0.
2. Otherwise:
   - sprite +12 = 40 (death animation), sprite +84 = 0
   - **HP = 0**
   - flags &= `0x007ef0f7`
3. If `!(flags & 0x10)` (an enemy): add `801137e0(unit)` (reward) to the word at `80094e80`.
4. If `flags & 0x2`: call `8005f048`, else call `8005efb0`. Both are in the main program. Flag `0x8` (dead) gets set around here.
5. Return 1.

A dead ordinary member just drops out of the turn order. A dead commander (early on that's Leimrey too, not just Fazz) ends the battle with GAME OVER.

## After the battle: where permadeath happens (main program)

In order, after the BONUS screen:
1. **`80048ab4(1)`** resets every slot through `80048b08(unit, 1)`. It clears the status fields and `flags &= 0x007ef0f7`, which clears dead bit `0x8`. With argument 1 it does **not** heal.
2. **`8002f3b8`, the purge loop** (called once, from `80044920`): for each of the 32 slots, if `flags & 1` and `8004d850(unit)` (is dead) → `8002ed98(unit, (flags >> 12) & 1)`.
   - **`8004d850` (is dead):** returns 1 if the unit pointer is null, `flags & 0x8`, or HP ≤ 0. It's a general check used in many places, so don't patch it.
   - **`8002ed98` (remove member):** gives back or loses the equipment counts and clears the coin entries (depending on a1), then **flags = 0**. It's also used by the Dismiss menu (`8004b34c`) and by a story-event command (`800fa628`, battle overlay).
3. `80044938`: flags &= ~`0x1000` for all 32 slots.
4. **`80048ab4(0)`** heals every unit in use to effective max HP (`8004d168`), unless it has flag `0x2000`.

## Patch: `patches/permadeath-battle.js`

The purge loop is rewritten in place, in the same 32 instructions:
- s2 now holds the settings word.
- A dead unit gets **HP = 1**.
- When Permadeath is **OFF** (bit 14 of `80097540` is 0), the removal is skipped, and step 4 heals the unit to full.
- With Permadeath **ON** it's removed as before. Its leftover HP is 1 instead of 0, which nothing reads.

**Tested 28 Nov 2026** (LV65 save, Sandy killed by friendly fire, enemies then marked dead by hand to end the battle):
- **OFF:** Sandy stays in the party with flags `0x37` and 2948/2948 HP. Her equipment and coins are unchanged, and she's listed in Organize → Status.
- **ON:** Sandy's slot is freed (flags 0), as in the original game.
- **Fresh boot from the patched disc:** the new loop is in RAM.

## Other finds

- **`8004d834`** returns the Navigation setting (bit 8 of the settings word, 1 = ON). This is useful for goal 2.
- **Ending a battle by hand:** set each enemy's flags to `0x0d` and HP to 0, then end the turn. The game goes straight to the victory and BONUS screens.
- **World map:** the cursor is a free-moving quill. Holding a direction moves it about 0.3 px/ms. Put it on a connected location and press Cross to travel. Triangle opens the location's menu (Town / Tower / Organize / Data / Options).
- The game doesn't use the standard `rand()` (no `0x41c64e6d` constant in RAM).

## Not yet known

- Where "commander" is stored, and what the game-over check is.
- Which disc file the battle code (`800f…`, `8011…`) is loaded from. Probably GAME.BIN.
- Whether a story script ever relies on a member having died. If so, that's an edge case for Permadeath OFF.

## Save states (in states/, not committed)

| State | What it is |
|---|---|
| `tower1` / `lowhp` / `fazzturn` | early game, Tower floor 1 (Fazz + Leimrey) |
| `worldmap1` | world map after the opening |
| `lv65map` / `lv65aus` / `lv65tower` | LV65 save on the world map (Wind Tower, Aus, Tower of Trial) |
| `lv65battle` / `lv65fazz` | LV65 Tower floor 1 with Fazz + Sandy; Fazz's first turn |
| `sandydead` | Sandy just died (original code) |
| `sandywin` | the same, with the enemies marked dead: End turn → victory |
| `pd_off_after` | world map after the OFF test (patched RAM) |
| `seitan_wm` / `seitan_deploy` / `seitan_turn1` | Seitan Hills (first story battle): world map cursor on it; deployment; Fazz's first turn |

## Story events and deaths (goal 1's open check, 28 Nov 2026)

- **Story scripts** are plain text in **`DEMO.DAT`**, for example `(say "...")(wfg 127)`, `(sel ...)`, `(brn flag yes no)`, `(dac id keep)`, `(cac ...)`, `(end)`.
  - The interpreter is `800f9254` (GAME.BIN). Its 38 command names are at `801158c4`.
  - `brn` branches on a story flag (`8002f2fc`).
  - `dac id k` removes a character through `8002ed98`; its handler is `800fa5cc`.
- **No script command tests whether a unit is dead.** Story deaths are scripted removals (`dac`); they don't rely on the after-battle purge.
- **The only optional death in the guide:** Leia in the Leimrey battle (chapter 3). If she dies, her body becomes the Marselva of Water.
  - That scene (DEMO.DAT offset `0x270e556`) runs `(dac 11 0)` itself, removing Leia (character 11), and then hands over the Marselva.
  - So with Permadeath OFF there are two outcomes, and both are consistent:
    - the death scene plays: Leia is removed by the script, as in the original;
    - or she's revived first, the normal "Leia survived" scene plays, and the story goes on as if she had lived.
  - Neither path leaves you with both Leia and the Marselva.
  - **Not seen in play:** which of the two Permadeath OFF actually produces. That depends on when the game chooses the scene, which hasn't been found.
- Guests whose death means GAME OVER (for example Tinn later on) are handled inside the battle and aren't affected.
