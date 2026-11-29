# Money: notes

Found 29 Nov 2026 from the RAM dumps `shop2` and `buyseal` (LV65 save, one seal bought for 1,040).

## Where it is

- **Money:** the word at **`80099668`** (= `800988d0` + 0xd98). It was 671,700 in the LV65 save. There's a copy at `8009b668`.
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

## The easy lever

- **More money per battle:** change `sra a0, a0, 8` (`0x00042203`) at `80114bc4` to `sra a0, a0, 7` (`0x000421c3`) for ×2, or `sra a0, a0, 6` (`0x00042183`) for ×4.
  - It applies to every battle, the Tower included.
  - The multiply before it is guarded against overflow, and the 9,999,999 cap still applies afterwards.
  - Other multipliers (×3, ×1.5) would need a few more instructions.
