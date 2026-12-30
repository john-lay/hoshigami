# Money: notes

Found 29 Nov 2026.

## Where it is

- **Money:** the word at **`800988d0`**, the first word of the save block. It's 188 in the LV65 save (the shop shows "188 G").
  - **Correction:** an earlier version of this note said `80099668`. That came from diffing the dumps `shop2` and `buyseal`, but the seal was never bought (188 G is less than its 1,040 price), so the word that dropped by 1,040 is something else.
- Capped at **9,999,999** in several places (SHOP.BIN, MAP.BIN, GAME.BIN).

## Money from battles (GAME.BIN)

- **A battle's money pot** is the word at **`80094e80`**. SLUS clears it at `80044030` and `80044264`.
- **Per kill:** when an enemy is removed, `80114b10` adds `801137e0(unit)` to the pot.
  - The base is 500, or 1000 when unit +24 has flag 0x8000 (probably leaders or bosses).
  - It's then adjusted using rand() and a table at `800dc2c0`, picked by a value 0–4 from `8004d338`. The details haven't been read yet.
  - The reviews say a session kill pays extra. Not checked in the code.
- **At the end of the battle** (`8010cef4`): pot = `80114b6c(pot)`, which is then shown and paid out.
  - `80114b6c` multiplies by a halfword at (`80094e78`) +12 and divides by 256 (**`sra a0, a0, 8` at `80114bc4`**). Then it multiplies by (`80094e78`) +20 and divides by the word at `8011da80`. The result is at least 1 and at most 9,999,999.
  - The +12 factor is probably where the Dealer skill ("bonus money increases") comes in. Not checked.

## The easy lever (built: `patches/battle-money.js`)

- **More money per battle:** change `sra a0, a0, 8` (`0x00042203`) at `80114bc4` to `sra a0, a0, 7` (`0x000421c3`) for ×2, or `sra a0, a0, 6` (`0x00042183`) for ×4.
  - It applies to every battle, the Tower included.
  - The multiply before it is guarded against overflow, and the 9,999,999 cap still applies afterwards.
  - Other multipliers (×3, ×1.5) would need a few more instructions.

## Tested 29 Nov 2026 (`battle-money.js`, ×2)

- State `sandywin`: halted on the pot read at `8010cef8`, fed the scaling call 5,000 through its delay slot.
  - Original (`sra 8`): paid 5,000, so in this battle the multiplying factors come to 1.0.
  - Patched (`sra 7`): paid 10,000. On the world map afterwards, money was 188 → **10,188**.

## Money per kill (30 Dec 2026, goal 12)

- `801137e0` starts from `li s1, 500` (`8011380c`) or `li s1, 1000` for flag 0x8000 (`80113810`), and everything after scales it. `battle-money.js` (`KILL_MONEY`) makes them 570 / 1140, to make up for fewer enemies. Seen in RAM after loading from the disc; the payout itself wasn't measured.

## The payout depends on time (found 30 Dec 2026)

- **payout = pot × 2 (our patch) × the battle's money value ÷ steps.** The money value is the word at +20 of the stage header (file 44 = 1600, file 19 = 2000; story battles 800–2700; −1 = not applied). Steps = the "Step" counter shown at the top right (`8011da80`), the battle clock.
- `800f3d64` adds 1 per tick while everyone waits. Seen waits after a full turn: up to 100, so a round is very roughly 90 steps. A battle that takes twice as long pays half.
- The pot per kill is random, 80–150% (average 100%), and higher with the "Bonus money" skills.
- **Measured** (file 19, pot 5,000, 200 steps, won): paid 100,000 = 5,000 × 2 × 2000 / 200.
- Original healing prices (item table +4): Recover Seed 500, Healing Fruit 2,000, Nut of Vigor 5,000, Blessed Fruit 50,000; Antidote 2,000, Panacea 20,000.

## History of money and prices

| | Original | 29 Nov 2026 | 30 Dec 2026 (goal 12) | 30 Dec 2026, current (goal 13) |
|---|---|---|---|---|
| Battle payout | ×1 | ×2 | ×2 | ×2 |
| Money per kill | 500 | 500 | 570 | 570 |
| Slow battles | pay less without limit | same | same | only the first 720 steps count |
| Recover Seed / Healing Fruit / Nut of Vigor | 500 / 2,000 / 5,000 | same | same | 250 / 1,000 / 2,500 |
| Blessed Fruit / Panacea | 50,000 / 20,000 | same | same | 25,000 / 10,000 |
| Other cures | 700–2,000 | same | same | 350–1,000 |
| Ell / Tys Emblem | 88,000 / 199,998, never sold | 6,000 | 6,000 | 3,000 |
| Boost seals | mostly 10 (placeholder), never sold | 8,000 | 8,000 | 4,000 |
| Halo | 10 (placeholder), never sold | 10,000 | 10,000 | 5,000 |

Coins (about 1,000–4,200) and the basic seals (800–1,800) keep their original prices.

**Why goal 13:** at Lake Ecroga the user spent most of the battle money on healing items and had little left for seals and coins.

**Estimates** (9 kills with one leader, a round = 90 steps, 10 Healing Fruits used):

| Lake Ecroga | Payout before | Left before | Payout now | Left now |
|---|---|---|---|---|
| 8 rounds | 31,700 | 11,700 | 31,700 | 21,700 |
| 12 rounds | 21,100 | 1,100 | 31,700 | 21,700 |
| 20 rounds | 12,700 | −7,300 | 31,700 | 21,700 |

**Settings:** `STEP_CAP`, `KILL_MONEY`, `MONEY_SHIFT` in `patches/battle-money.js`; `PRICE_DIVISOR` in `patches/item-prices.js`; the list in `patches/seal-prices.js`.

**Tested (30 Dec 2026, DuckStation):** pot 5,000 at Lake Ecroga paid 100,000 at 200 steps (unchanged) and 27,777 at 2,000 steps (10,000 before). The item shop shows the new prices and one Healing Fruit took 1,000. The seal shop shows the new prices. A fresh boot of the release disc has them. Tower battles use the same payout code; not tested there.

**Testing trap:** `build.js --ram` skips a patch when RAM holds an *older patched* value, so old save states keep the old seal prices. Write them by hand or boot fresh.
