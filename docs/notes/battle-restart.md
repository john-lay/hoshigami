# Restarting a battle (goal 11)

**In game:** in a battle, close the unit's menu (Circle) so the cursor is free, then press **Select**: "Restart?" Yes / No. Yes goes back to the deployment screen of the same battle, with the party as it was when the battle began. It works wherever Start shows every unit's HP, in story battles and Tower floors. Select did nothing there in the original.

## How battles run

- The main program is a mode machine: the mode is `1288(gp)` (gp = `80094624`), the handlers are in the table at `80017d10`. **15 = battle**, 11 = world map, 17 = after-battle scene, 18 = the scene before a battle, 22 = clean-up, then the mode in `2104(gp)`.
- **`800447cc`** runs a whole battle: set-up (`80043f58`, which loads the stage file from STG.DAT and levels the enemies), the frame loop, the purge of fallen units, then it returns the next mode. The scene before the battle is a separate mode, so a restart doesn't replay it.
- **`80094868` = the battle's result:** 0 running, −1 game over, −2 lost without game over, anything else won.
- **`8002e564`** runs one battle frame. It calls `8002ef08`, the Start button's check: turn state `80097598` = 3 and `8011e210` not 2–5.
- **What the memory card save holds:** `80097540`–`80098f1f` (settings, story flags, party, money, items, coins), 37 × 8 bytes at `8008c3b4` (world map locations), and the map cursor.

## Patch: `patches/battle-restart.js` + `patches/game-size.js`

- **Battle start:** those two ranges (6.9 KB) are copied to `80121410`, before the set-up changes anything.
- **Every frame:** Select opens Yes / No box type 9 (its text pointer is swapped for "Restart?" and put back on close). While it's open the battle's frame function is skipped, so nothing moves and the battle doesn't see the buttons.
- **Yes:** the result becomes −3, a new value. For −3 the end of `800447cc` fades the battle music, resets the battle variables (`8002e96c`), restores the copy, marks no overlay as loaded (`2084(gp)` = −1, so GAME.BIN is read again) and returns mode 15.
- **Two crashes found while testing, both fixed:**
  - The battle-end music fade uses sound slot +6 (the victory tune). In mid-battle that's −1, and the fade then overwrites the exception handler at `80000084`. A restart fades slot +2, the battle music.
  - Winning after a restart crashed in the next scene, because GAME.BIN's variables were left over from the first try. Fixed by the reset and the reload.
- **Space:** the code is in GAME.BIN's last sector (`80120fbc`–`80121257`, `game-size.js`, same trick as SHOP.BIN; 3 words left). The copy is in the gap after it, up to `80128000`: zero in all 64 RAM dumps, and no code file refers to it.
- `tools/asm.js` is a small assembler for caves. A patch file may now export several sets (`build.js`).

## Tested (30 Dec 2026, DuckStation)

- Seitan Hills: level, HP and money changed by hand, then restart: all restored (only the play-time counter and sound IDs differ). Restarted several times in a row: no memory growth. Two restarts, then a win: the story goes on to the same scene as without a restart.
- Tower floor 1, LV65 party: money, HP, an item count and a coin's MCP / CP changed, restarted twice: restored. "No" and Circle close the box.
- The release disc boots with the new GAME.BIN size and the hooks in place.
- **Not tested:** the Vita; a restart after real fighting (deaths, spells, a picked-up item); guests or scripted arrivals; how the music sounds.
