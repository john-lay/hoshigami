# Settings menu (Option → Settings): reverse-engineering notes

Found 28 Nov 2026 with `tools/ds.js` (RAM dumps, watchpoints, disassembly). All addresses are the US release (SLUS-01375).

## Where the code lives

- The menu code and data are in **`MAP.BIN`**, which is loaded **uncompressed** at **`0x800da258`** (to `0x800ffb20`).
- To convert: file offset = RAM address − `0x800da258`.
- 153,740 of its 153,800 bytes match RAM exactly. The other 60 are run-time data, such as the settings block, which is zero in the file.

## Settings block (RAM, run time)

| Address | Meaning |
|---|---|
| `800ff82c` + row | **Current setting**, one byte per row: Cursor Speed, Message Speed, Navigation, Vibration, Sound Output |
| `800ff831`–`800ff833` | Spare (always 0); candidate for a Permadeath byte |
| `800ff834` + row | Where the hand pointer is in the values column (copied to `800ff82c` on Cross) |
| `800ff828` | Copy of the Vibration setting, made when the hand is on row 3 (probably the setting the controller code actually uses) |

Values: Cursor/Message Speed are 0–4 (shown as 1–5). Navigation and Vibration: 0 = ON, 1 = OFF. Sound: 0 = Mono, 1 = Stereo.

## Per-row tables (in MAP.BIN)

Each table has 5 entries and 3 spare bytes after them:

| Address | Contents |
|---|---|
| `800fbc48` | 5 pointers to the value strings (5 × 4 bytes; there's no spare slot, the next table follows straight after) |
| `800fbc5c` | choices per row: `05 05 02 02 02` |
| `800fbc64` | spacing between choices: `0b 0b 2e 2e 2e` |
| `800fbc6c` | highlight box width: `08 08 08 08 08` |

## Strings (in MAP.BIN, plain ASCII drawn with the game font)

`800db584` "Set to Default", `800db594` "Sound Output", `800db5a4` "Vibration" (12-byte slot), `800db5b0` "Navigation", `800db5bc` "Message Speed", `800db5cc` "Cursor Speed", `800db5dc` " Mono   Stereo", `800db5ec` "  ON      OFF", `800db5fc` "1  2  3  4  5", `800db60c` "Slow", `800db614` "Fast".

## Code

- **`800f2804`: draws the values panel's highlight boxes.**
  - Loops over rows with a fixed limit: `slti v0, s0, 5` at `800f2a7c`.
  - Rows are 15 px apart.
- **`800f2be0`: input handler for the values column.** The menu state struct is at `800ff7d8`; the row is at +64 and the direction at +68.
  - Cross (pad bit 0x20) commits the hand position to the setting. Circle (0x40) resets the hand.
  - Left and Right wrap using the choices-per-row table.
  - Up wraps to row **4** (`li a2, 4`). Down wraps at **5** (`slti v0, v0, 5` at `800f2ef8`).
  - Row 3 (Vibration) has special handling at the start (copies to `800ff828`).
- Pad state read from `80094ebc`.

## Left-hand menu (row labels)

- **It's a general menu object** in an array at `800c41c0`, 0x49c bytes each. The Settings list is object 0:

  | Field | Meaning |
  |---|---|
  | +0x404 | row count |
  | +0x408 | visible rows |
  | +0x40c | 10 |
  | +0x410…+0x41c | selected row |
  | +0x430 | label list pointer |
  | +0x438/+0x43c | x/y |
  | +0x490 | row height (15) |

- **`800f2534`** (in MAP.BIN) sets the object up:
  - `li v1, 6` at `800f2670` → +0x404.
  - The label list pointer is `lui v1, 0x8010` at `800f26a4` plus `addiu v1, v1, -17364` at `800f26ac` (= `800fbc2c`) → +0x430.
  - Then it calls the general menu routine `80043650` → `8003e034` (main program).
- **Visible rows (+0x408) are counted from the label list.** `80043670` walks it until it reaches a string whose first byte is `\n`. The list at `800fbc2c` is 6 pointers followed by the end marker at `800fbc44` (→ `800db580`, "\n"). There's no spare room, because the value-string table starts at `800fbc48`.
- **Live test (28 Nov 2026): it works.**
  1. I wrote "Permadeath" at `800fd000` and a new list at `800fd010` (5 settings, Permadeath, Set to Default, end marker).
  2. I patched `800f26ac` to `addiu v1, v1, -12272` and `800f2670` to `li v1, 7`, then re-entered the menu.
  3. Result: 7 rows drawn, and the cursor moves through all 7. **The box did not grow**, so "Set to Default" hangs off the bottom. The box size is set elsewhere.
- **Not free space (found 28 Nov 2026):** `800fc4f8`–`800ff1ac` is zero in the MAP.BIN file but is a work and load buffer at run time.
  - Version 1 of the patch put its code at `800fd000`. After loading a late-game save, the world map overwrote `800fd088`, and leaving Settings then hung the game.
  - No CPU watchpoint caught the write, so it was probably a DMA transfer.
  - **Don't put patch code or data in zero areas of a file.** Rewrite existing functions to make room instead.

## Boxes and screen setup

- **`800f35f4` sets up the Settings screen.** It calls, in order:
  1. `800f36d4` (left box)
  2. `800f2534` (left menu)
  3. `800f3730` (right box)
  4. `800f3794` (highlight sprite slots)
  5. `800f37f4`
- **Left box `800f36d4`:** a rectangle at the parent's x/y, width 124 (`li v0, 124` at `800f36d8`), **height 94** (`li v0, 94` at `800f36e8`). It's passed to the general window routine `8003c614`.
- **Right box `800f3730`:** parent + (140, −14), width 120 (`li v0, 120` at `800f3734`), **height 108** (`li v1, 108` at `800f3738`).
- **`800f3794`** creates the 5 highlight sprite slots for the values rows (`li s1, 4`, counting down to 0). It stores them at parent +0x28…+0x38. **+0x3c is already used by something else**, so a 6th slot needs to go somewhere else.
- The parent screen object is at `800ff7d8`: +16/+18 = x/y (20, 50); +0x40 = values-column row; +0x44 = direction.
- **Live test (28 Nov 2026):** the 7-row label list, plus heights 94 → 109 and 108 → 123. Both boxes grew by one row, "Set to Default" fits, and the values panel shows an empty line level with Permadeath. Screenshot: `out/shots/x7f.png` (not committed).

## Saved settings word and defaults

- **`80097540` holds the settings packed into one word** (in the main program's data):

  | Bits | Setting |
  |---|---|
  | 2–4 | Cursor Speed (stored as 5 − value) |
  | 5–7 | Message Speed |
  | 8 | Navigation |
  | 9 | Vibration |
  | 10 | Sound |

  Other bits are used elsewhere (0, 1, 11 and 13 by GAME.BIN). **Permadeath uses bit 14**, with 1 = ON. Confirmed in battle (28 Nov 2026): `patches/permadeath-battle.js` reads it, and the OFF/ON tests behaved as expected (battle-death.md).
- **`800f34a0`** packs the menu into the word when you leave. **`800f37f4`** unpacks it when the menu opens.
- **`800f3428` (Set to Default)** copies the defaults from **`80010dfc`** (`0x046c`, in SLUS_013.75).
- **Cross on the left menu** is handled at `800f2150`: row == 5 (now 6) opens the "Proceed?" Set to Default prompt; any other row moves into the values column.
- **`800f2234`** applies side effects after a change: row 3 calls the vibration code; row 4 calls the sound mode code.

## Status: Permadeath row done (patches/permadeath-row.js)

Tested on a fresh boot from the patched disc (28 Nov 2026):
- 7 rows, with taller boxes.
- ON/OFF for Permadeath, using Vibration's text slot.
- The cursor wraps correctly in both columns, and Set to Default is on row 6.
- The setting survives leaving and re-entering the menu (bit 14).
- Set to Default sets it to OFF, and a new game starts with it OFF.

**Version 2 (28 Nov 2026): rebuilt without the "free" buffer.** All new code and data now live inside three rewritten Settings functions:

| Address | Was | Now holds |
|---|---|---|
| `800f3428` | Set to Default | Loads the defaults word, then a **shared unpack body** at `800f3434` |
| `800f34a0` | pack | A compact pack that includes bit 14, then the end of the unpack body at `800f3514` |
| `800f37f4` | unpack | Loads the settings word and jumps to the shared body, then the row-5 helper (`800f3800`), the label (`800f3818`), the label list (`800f3824`) and the value table (`800f3844`) |

- The two table loads that used `lui …, 0x8010` now use `0x800f`.
- The shared body also writes the Vibration copy at `800ff828`, which the original unpack didn't. That's harmless, because it's the same value.
- **Tested from a fresh boot with the LV65 save:**
  - Settings opens from the world map and draws correctly.
  - Permadeath ON → leaving the menu → no hang.
  - Saved to the card, rebooted, loaded: the word is `0x4784` and the menu shows ON.
  - Set to Default gives the original defaults with Permadeath OFF (`0x046c`).
  - All patched bytes are still intact in RAM afterwards.

**Battles read it too:** `patches/permadeath-battle.js` keeps fallen members when it's OFF. See battle-death.md.

**Workflow note:** save states hold RAM, including `MAP.BIN`'s code. After rebuilding, either boot fresh, or load a state and run `node tools/build.js --ram`.

## Adding a 6th row (Permadeath): early plan

*Historical: written before the row was built. The "Not yet checked" items below were all answered in the sections above (label list, box sizes, saved word and defaults); the row is done.*

- The settings byte, choices, spacing and width all have spare slots.
- The string pointer table doesn't. A code change is needed, for example making row 5 use the ON/OFF pointer.
- Row limits to change so far: the draw loop (5 → 6), and the handler (4 → 5, 5 → 6).
- Not yet checked:
  - the left-hand menu's code and its label list
  - the panel sizes
  - the memory card save
  - where the settings get their default values

## Parked idea: more of the hack as in-game settings (discussed 5 Dec 2026)

The user asked whether more changes could become Settings options. **Decision: keep things as they are for now and come back to it later.**

**Why space is the problem (recap):** version 1 of the Permadeath row put its code at `800fd000`, in a zero area of `MAP.BIN`. A new game was fine, but after loading the LV65 save the world map used that area as a load buffer and Settings hung on exit. Version 2 fits everything inside three rewritten Settings functions (`800f3428`, `800f34a0`, `800f37f4`). Only about **6 spare instructions** are left (3 NOPs after the pack/unpack tail, 3 after the value table). Each extra row needs roughly 15–25 instructions plus a 12-byte label:
- a label pointer in the list (the list would grow and move);
- a value-table entry, the choices/spacing/width bytes (spare slots exist for up to 8 rows);
- the row limits in the draw loop and the input handler, plus the left menu's row count;
- taller boxes (heights 109/123 now, +15 per row);
- a highlight sprite slot (only 5; row 5 already borrows Vibration's, +0x3c is taken);
- pack/unpack code for its bit in `80097540` (bits 0, 1, 11, 13 are used elsewhere; 14 is Permadeath; 12 and 15+ not yet checked).

**Which changes could be switches:**

| Change | As a setting? |
|---|---|
| Damage ×1.5 (player-damage.js), EXP/DEV ×2 (exp-awards.js), money ×2 (battle-money.js), enemy level scaling (enemy-levels.js) | Possible: the code runs during play, so it can test a bit in `80097540`. Each reader needs a few more instructions in its own code cave. |
| Fewer enemies (enemy-count.js), seal prices/stock, EXP table, tutorial text | Hard: these rewrite data files on disc; no code runs that could switch them off. |
| Navigation Off, Permadeath | Already settings. |

**Ways to get room, cheapest first:**
1. **Repurpose the Vibration row** (the original fallback for Permadeath). The row, its bit (9) and its sprite slot already exist, so it costs almost nothing. The Vita's PS1 mode probably has no vibration (unconfirmed). The vibration side-effect call at `800f2234` (row 3) would need removing.
2. **One "Reforged" row** that turns all code-side changes on or off together: about the same cost as the Permadeath row, so some Settings code must be compacted first.
3. **One row per change:** the most compaction and the most risk.

**Suggested first step when picked up:** option 1 or 2 with a single change (e.g. damage ×1.5), tested with the **LV65 save** (the case that broke version 1) before adding more.
