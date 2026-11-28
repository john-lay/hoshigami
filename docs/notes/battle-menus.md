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
