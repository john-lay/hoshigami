# Attack damage (GAME.BIN)

## The damage function: `800ebd84(attacker, target, roll, flags)`

Returns the damage of one attack. The units are roster records (`800975d0` + 0x98 × slot; flags at +24, HP at +96, pending damage at +66).

Callers:

| Call | What | Flags |
|---|---|---|
| `800ec278`, `800ec30c` | the real hit, from the attack routine `800ec1xx`; the result goes to the target's +66 through `800ee264` | `0x10` on one branch (damage / 5 through `800ef014`) |
| `8010101c` | the **Attack / Cancel preview** (hit % and damage) | 4 (roll fixed at 95) |
| `800e436c` | enemy AI choosing a target (is 2 × damage < target HP?) | 8 |
| `800ed880` | unknown | 4 |

A counter-attack goes through the same function with the counter-attacker as `attacker`.

Order of the tail (`800ec098`–`800ec0e8`):
1. `8004dab0(target)` = 1 (a status with id 112–127 at target +60) → damage halved.
2. Flag 0x10 → `800ef014`: damage / 5, at least 1.
3. Clamp to 1..9999.
4. Unless flag 8, clamp to the target's HP (that's why the preview never shows more than the target's HP).

The pending damage is subtracted at `800f6490` (`hp -= dmg`, then the death check `80114abc`; see battle-death.md).

## Patch: `patches/player-damage.js` (goal 7, 3 Dec 2026)

- The tail is rewritten in the same 21 words. When the attacker is on the player side (flags & 0x10), damage += damage >> `DAMAGE_SHIFT` before the clamp. Setting: `DAMAGE_SHIFT` 1 = ×1.5 (0 = ×2, 2 = ×1.25).
- Space was found by making the halving a plain `sra`. That only rounds differently for negative values, and those become 1 either way (also through `800ef014`, which has a minimum of 1).
- Enemy attacks, the enemy AI's own estimates and CF (coin spells) are unchanged. CF damage is a separate code path, not looked at yet.

**Tested** (state `attacksandy`, LV65 save, Fazz attacking Sandy with her HP set to full):
- Breakpoints before and after the bonus: forced 100 → 150; Fazz's real value 1456 → 2184.
- The preview box reads 2184 (original 1456). Screenshot `screenshots/player-damage-preview.png`.
- The real hit: 1915 damage patched, 1289 original (×1.49; the timing-bar roll differs from the preview's fixed one).
