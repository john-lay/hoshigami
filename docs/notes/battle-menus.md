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

## Prompts that remain with Navigation OFF (to look at next)

- **Attack:** after picking the target there is an **Attack / Cancel** box showing hit % and damage, then the RAP gauge.
- **RAP gauge:** the gauge always shows its help text ("Expend how much of the RAP meter? …").
- **Facing:** asked at the end of every turn.
- Still to check: Move, Item and CF (coin) flows.
