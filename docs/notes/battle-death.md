# Battle deaths and the party roster: reverse-engineering notes

Found 28 Nov 2026 (Tower of Trial floor 1, first visit; party Fazz + Leimrey). US release.

## Party roster (main program data)

- **One record per character, 0x98 (152) bytes each**, starting with Fazz at `800975d0`. Seen so far: Fazz `800975d0`, Leimrey `80097668`, Chester `80097700`, Esab `80097798`, …
- **The battle works on these records directly.** Setting Leimrey's HP here changed his battle panel at once.

| Offset | Meaning |
|---|---|
| +0x00 | pointer (to the unit's sprite or battle object; +12 = animation, +84 cleared on death) |
| +0x04 | name (ASCII) |
| +0x18 | flags (see below) |
| +0x60 | **current HP** (16-bit) |
| +0x6c | max HP (16-bit) |
| +0x6e… | stats (Leimrey: 24, 20, 18, 24, 23, 60) |

**Flags (+0x18):**
- Fazz and Leimrey: `0x15`. Chester and Esab (not available to deploy): `0x31`.
- **`0x4` = deployed in this battle.** Clearing it removed Leimrey from the turn order and from targeting.
- `0x10`: set for all four. In the death handler, when it's clear, a reward is added (probably enemies).
- `0x2`: picks which of two routines runs on death.

## Death handler: `80114abc(unit)` (battle code, RAM)

It's called straight after damage is subtracted. The damage code at `800f6490`: `hp -= dmg; jal 80114abc` with the store in the delay slot.

1. If HP > 0, return 0.
2. Otherwise:
   - sprite +12 = 40 (death animation), sprite +84 = 0
   - **HP = 0**
   - flags &= `0x007ef0f7` (clears bits 3, 8–11, 16, 23–31)
3. If `!(flags & 0x10)`: `v0 = 801137e0(unit)`, and add it to the word at `80094e80`.
4. If `flags & 0x2`: call `8005f048`, else call `8005efb0`. Both are in the main program.
5. Return 1.

## Observations

- **Leimrey's death ended the battle (GAME OVER).** The briefing says the battle ends if a commander ("right now it's you and me") is defeated. So early on, Leimrey is a commander. A permadeath test needs an ordinary party member, who will join later in the story (or be hired in town).
- The game doesn't use the standard `rand()` (no `0x41c64e6d` constant in RAM).
- **Friendly fire:** Fazz (level 1) attacking Leimrey (level 2, Defend stance) had an 18% hit chance for 1 damage. The result depends on input timing to the frame.

## Not yet known

- Where "commander" is stored, and what the game-over check is.
- **What happens to a dead ordinary member after the battle.** Are they removed from the roster, and by which code? That's where the Permadeath OFF patch goes.
- Which disc file the battle code (`800f…`, `8011…`) is loaded from. Probably GAME.BIN.

## Save states (in states/, not committed)

| State | What it is |
|---|---|
| `tower1` | start of Tower floor 1 |
| `lowhp` | Leimrey's first turn, HP set to 1 |
| `fazzturn` | Fazz's turn after that |
| `worldmap1` | world map after the opening, before the tower |
