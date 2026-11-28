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

## Adding a 6th row (Permadeath): what's known

- The settings byte, choices, spacing and width all have spare slots.
- The string pointer table doesn't. A code change is needed, for example making row 5 use the ON/OFF pointer.
- Row limits to change so far: the draw loop (5 → 6), and the handler (4 → 5, 5 → 6).
- Not yet checked:
  - the left-hand menu's code and its label list
  - the panel sizes
  - the memory card save
  - where the settings get their default values
