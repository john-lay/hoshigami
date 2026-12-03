# Battle menus and prompts (goal 2): notes

## Navigation setting

- Navigation is bit 8 of the settings word `80097540`: 1 = OFF.
  - `8004d834` (main program) returns 1 when it's ON. That's the likely check behind the prompts.
- **Where the default comes from:** `80010dfc` (SLUS_013.75) starts a 0x70-byte starting-state block. `8002e72c` copies that block to `80097540` at boot and for a new game. Set to Default reads the same first word.
- **`patches/navigation-default.js`** changes that word from `0x046c` to `0x056c`: Navigation OFF, everything else as the original.
- **Tested 28 Nov 2026 from a fresh boot:** the live word is `0x056c`, title Option → Settings shows Navigation OFF, and Set to Default gives OFF.

## Button presses to end a turn (Defend)

| Navigation | Presses |
|---|---|
| ON (original default) | End → Defend → "Proceed?" → RAP gauge → "Proceed?" → facing = **6 confirms** |
| OFF | End → Defend → RAP gauge → facing = **4 confirms** |

(Plus moving the cursor to End.)

## Every action with Navigation OFF (checked 28 Nov 2026, LV65 save, Tower floor 1)

| Action | Steps (each one is a press) | Prompt that could go |
|---|---|---|
| Move | Move → pick tile → **Move / Cancel** | the Move / Cancel box |
| Attack | Attack → pick target → **Attack / Cancel** (shows hit % and damage) → timing bar ("Shoot ON", press for a critical; Triangle seems to toggle it) | the Attack / Cancel box (but it's the only place hit % and damage are shown) |
| Item | Item → pick item → pick target → **Use Item / Cancel** (shows effect) | the Use Item / Cancel box |
| CF (coin spell) | CF → pick spell → pick target → **Cast CF / Cancel** (shows hit % and effect) | the Cast CF / Cancel box |
| End (Defend) | End → Defend → RAP gauge (always shows its help text) → facing | the help text; perhaps skip the gauge when nothing is left to spend |

- After Move, Item or CF the unit goes straight back to its action menu. There's no RAP gauge until End.
- Not enough RAP for a spell gives a message box ("You do not have sufficient RAP points.") that has to be dismissed.
- **Goal 2's "overspent RAP" idea:** when RAP runs out, the game still shows the full action menu, even though only End is useful. Skipping straight to End would save a cursor move and a press.

## Battle code (GAME.BIN)

- **`GAME.BIN` holds the battle code.** It's loaded uncompressed at `800da258`, the same address as `MAP.BIN`, so file offset = RAM address − `800da258`.
- Because the two files share addresses, `build.js --ram` writes a patch only where RAM already holds its original or patched bytes.
- **Action state:** the halfword at `8011e268`. The dispatcher at `80109864` jumps through a table at `800dbc38` (14 states).

  | State | Handler | What it is |
  |---|---|---|
  | 3 | | back to the action menu |
  | 5 | `80109d04` | Move: pick the tile |
  | 7 | `8010a448` | Move / Cancel box |
  | 8 | `80109ff8` | carry out the move |

- **Confirmation boxes:** `800584c8(type, x, y, slot)` (main program) opens a small menu window.
  - Its labels come from the table at `8008c7cc`, which holds one pointer per type to a label list at `8008c760`: Move / Cancel, Attack / Cancel, Cast CF / Cancel, Use Item / Cancel, and more.
  - Window settings are in a 32-byte-per-type table at `8008c870`.
  - `80058e40(slot)` starts closing the window and returns the chosen row (0 = the action, 1 = Cancel).
- Pad state: `80094ebc` (0x20 = Cross, 0x40 = Circle). The move's RAP cost: `801164be`, committed to `801164bc`.

## Step 2a: no Move / Cancel box (`patches/move-confirm.js`)

- On Cross over a reachable tile, state 5 used to open the box and go to state 7. On "Move", state 7 committed the RAP cost, set state 8 and called `8005ea58`.
- The patch rewrites state 5's Cross path (`80109dd0`, 20 words) to do state 7's "Move" steps itself and go straight to state 8.
- **Tested 28 Nov 2026 (LV65 save, Tower floor 1):**
  - Move → tile → Cross moves Fazz at once, then returns to the action menu.
  - The RAP gauge shows the move's cost.
  - The flag word `800969e0` and the RAP values match those of the unpatched game after a confirmed move.
  - Starting a Tower battle from the world map loads the patched bytes from the disc.
- **Presses for a move: 3 → 2** (Move, tile).

### Box types (`800584c8` first argument)

| Type | Labels | Opened from (GAME.BIN) |
|---|---|---|
| 0, 1, 2, 9 | Yes / No (different window sizes) | type 2 = "Proceed?" with Navigation ON (`8010c4b4`, `8010c72c`) |
| 3 | Move / Cancel | `80109de8` (removed by step 2a) |
| 4 | Attack / Cancel | `801010d4` |
| 5 | Cast CF / Cancel | `80103c64`, `8010434c` |
| 6 | Use Item / Cancel | `80108484` (removed by step 2b) |
| 7 | Session / Defend | |
| 8 | Use / Discard | |

## Step 2b: no Use Item / Cancel box (`patches/item-confirm.js`)

- Item actions have their own state halfword at `8011e25c`. The dispatcher is at `80107ec0` and the table at `800dbb78` (23 states).
  - **State 13** (`80108464`): the target has been chosen. It opens box type 6, sets up the HP preview windows, then sets state 14.
  - **State 14** (`801086f0`): waits for the box. Cross on row 0 closes the preview windows and goes to state 15 (use the item). Cancel goes to state 7.
- **The patch (3 words):**
  - State 13 no longer opens the box.
  - State 14 doesn't wait for Cross.
  - State 14 takes row 0 as the answer.
- **Tested 28 Nov 2026 (LV65 save):**
  - Item → Healing Fruit → target Fazz → Cross uses it at once: 4 → 3 fruits, and the RAP gauge is charged.
  - No windows are left on screen.
  - Circle still backs out of the target picker.
- **Presses for an item: 4 → 3** (Item, item, target).

## RAP

- **Unit +0x7a = RAP used this turn** (a halfword). An action is allowed only while used + cost ≤ 100 (`slti …, 101` in many places).
- Several checks refuse an action outright once used ≥ 100. For example, Move at `8010ab24` just plays the error sound (`8005ede8`).
- While the gauge is being set, `801164bc`–`801164c2` hold copies of the RAP used, including the pending cost.
- With RAP used at 100, End → Defend skips the RAP gauge and goes straight to the facing.

## Step 2c: the menu opens on End when RAP is spent (`patches/rap-spent-end.js`)

- **The action menu:** its struct is `*(80097548)`, with +12 = state and +16 = cursor. The order is Move, Attack, Item, CF, Status, End (0–5).
  - The handler is `8010a9ac`. The menu code at `800f8xxx` moves the cursor.
  - The acting unit is `*(80097544)`.
- **`8010b798` opens the menu,** at the start of a turn and after every action. It used to put the cursor on Move.
  - The rewrite is a leaf of the same length (it inlines `800f8bf4`, which sets menu+68 = 1).
  - It puts the cursor on **End** when RAP used ≥ 100, and on Move otherwise.
- **It doesn't skip the menu.** Status and the other entries can still be reached, and Circle behaves as before.
- **Tested 28 Nov 2026 (LV65 save):**
  - With RAP used set to 100, the menu opened on End. End → Defend → facing ended the turn; the gauge step was skipped.
  - Sandy's turn then opened on Move.
- **Limit:** the check is "≥ 100", the same as the game's own. If a character has, say, 95 used and nothing costs 5 or less, the menu still opens on Move.

## Turn order bar (3 Dec 2026)

- The order is a list of roster pointers at **`80116428`** (8 entries, next to act first).
- The bar's 8 icon entries are at **`80116348`**, 28 bytes each: +0/+4 sprite and animation data, +8 state, +12 roster slot, +20/+22 x, y (icons 26 px apart). GAME.BIN `800e8xxx` updates them; `800eaba8(entry)` steps the animation and calls SLUS **`8002734c`**, which builds the portrait primitive. The bar is its only caller.
- `8002734c` takes the colour from the unit's map object (`*(roster+0)`, bytes +88/+89/+90, normally 80 80 80) and the roster record back from the object at +40.
- **`patches/turn-bar-sides.js`** (first version tinted enemy portraits red; replaced the same day at the user's request with something subtler): a 2-pixel line under each portrait, **cyan-blue for the party, red for enemies**.
  - The bar's call `800eac0c` (`jal 8002734c`) goes to a cave, **GAME.BIN `800f84c4`**: an 84-word function that nothing calls or points to (checked: no jal/j, no stored pointer, no lui+addiu/ori pair in SLUS, GAME, MAP, SHOP, HELPER, OPENING). The patch uses 55 of those words.
  - The cave draws the portrait as before (5th argument 64 = ordering-table slot), then takes a primitive from the same allocator (`800389a8`), turns it into a TILE (code 0x60, 3 words) at the entry's x − 9, y + 8, 18 × 2 px, coloured by the roster flag 0x10, and links it into slot 64 (ordering table pointer at `80094dfc`), as `8002734c` does.
  - Settings at the top of the patch: `LINE` (offset, size), `ALLY`, `ENEMY` colours. Plain blue (40 80 ff) vanished against the blue panel of outdoor battles, hence cyan-blue (60 e0 ff).
- Tested in Seitan Hills (Fazz + 7 enemies; blue panel) and the LV65 Tower floor (Fazz, Sandy + 3 enemies; dark panel). Screenshots `turn-bar-sides.png`, `turn-bar-sides-tower.png`.
