# Coins, seals, engraving and shops (goal 4): notes

Found 28 Nov 2026 with the LV65 save (Aus coin shop, states `coinshop`, `engrave1`–`engrave3`).

## Where things are

- **`SHOP.BIN`** (the town shops, including the coin shop and engraving) loads uncompressed at **`800da258`**, the same address as MAP.BIN and GAME.BIN.
  - Its messages are reached through a pointer table from `800f7c30`. For example, message 17 is "It turned out as expected." and message 18 is "Wow, I didn't expect this to happen."
- **Item master table:** in SLUS_013.75 at `80010efc`, 28 bytes per item, indexed by item ID.
  - +0 = name pointer, +4 = price (halfword).
  - Seals are a run of entries: Fire is at `80012568`, then Red, Flame… up to Tys Emblem.
  - Seals that are never sold (Night, Halo, the crests and emblems) have price 10.

## Coin records

- The owned coins are a 12-byte array at **`80098bc0`** (= `800988d0` + 0x2f0). Units point to them from their coin slots (unit +0x82…).

  | Byte | Meaning |
  |---|---|
  | 0 | in use |
  | 1 | element (1 = fire, …) |
  | 2 | level − 1 |
  | **3** | **potential MCP** (hidden ceiling) |
  | **4** | **MCP** |
  | 5 | current CP |
  | 6 | CPC |
  | 7 | RC |
  | 8 | RNG |
  | 9 | AOE code |
  | 10 | SR |
  | 11 | POT |

  Example: Gruned (record 16) = `01 01 02 78 5d 5d 30 3c 05 01 64 76`, i.e. potential 120, MCP 93, CPC 48, RC 60, POT 118.

## How MCP grows

- **Not through use.** Casting Gruned only spent CP (93 → 45). After the battle, CP refilled and MCP stayed at 93.
- **Through engraving:** Gruned + Fire seal gave MCP 93 → 98 (POT 118 → 116). MCP rises towards the potential (byte 3), which never changes. That matches the FAQ: "the coin's potential MCP will remain the same".
- **Casts per battle** ≈ MCP / CPC, plus slow regeneration. That's the lever for goal 4B. Shop coins' starting MCP and CPC still need checking.

## Engraving is random (goal 4C)

- **The game already shows a preview** (old and new stats with arrows) before "Engrave the coin?". Goal 4D step 3 ("preview before you commit") is already in the PS1 game.
- **After Yes**, the result depends on a flag at shop struct +256 (struct at `800fb588`):
  - flag 0: the coin becomes the **previewed result** (struct +124), with message 17;
  - flag 1: it becomes a **different, random result** (struct +260), with message 18.
- **The flag is set in `800e97ec` (SHOP.BIN):**
  - r = rand() % 256 + 1, where rand is `8006b2e4`.
  - The chance depends on a mode value at struct +240:

    | Mode | Chance |
    |---|---|
    | 0 | 16/256 ≈ 6% |
    | 1 | 24/256 ≈ 9% |
    | 2 | 32/256 = 12.5% |
    | 9 | 8/256 ≈ 3% |
    | other | none |

  - A plain 1-seal Fire on Gruned was mode 9.
  - When the flag is set, `800e9890` onwards picks a new coin type from a weighted table (rand % 1000, table `800f93c0`) and rolls new stats.
  - Some results clear the flag again (`800e9b10`, `800e9b90`; a check against 160 is involved), which may be the "MCP ≥ 160 → Forbidden coin" rule known from Remix.
- **So the PS1 version does have the random change**, for one seal as well as two, which settles the "disputed" point in the research doc.
- **Simplest fix for goal 4C:** never set the flag. At `800e988c`, change `sw a0, 256(s4)` to `sw zero, 256(s4)`.
  - Every engraving would then give its preview.
  - **Trade-off:** it also removes the lucky outcomes, and possibly the only way to get Forbidden coins. That needs checking before deciding.
- **Still to find out:** what the mode values mean (seal count? seal kind?).

### What the random result does, and Forbidden coins (checked 28 Nov 2026)

- **The random branch** (`800e9890`–`800e9b94`):
  1. copies the coin;
  2. picks a **new element** from a weighted table (`800f93c0`, rand % 1000);
  3. changes the **level**: +1 with a 50% chance, −1 with 20%, unchanged with 30%, kept within 0 and the element's top level (`800f6d3c`);
  4. if the new coin is at its **top level** (`80057450`, SLUS: level 5 for elemental coins, i.e. the Forbidden tier), sets CPC and POT equal to MCP, but only keeps the result when **MCP ≥ 160**; otherwise it re-initialises the stats (`800e96ac`);
  5. cancels the surprise if the new MCP would exceed the old coin's potential.
- So a lucky roll can turn a level 4 coin with MCP ≥ 160 into a Forbidden coin. That's the same rule Remix documents. But the roll is far more often a sideways move or a step down: a different element, or level −1.
- **Forbidden coins don't depend on the roll.** There are two other routes:
  - **Normal level-up through engraving.** `800e8f5c` (SHOP.BIN) allows elemental coins to go up to level 5. From level 4 it needs the thresholds for potential, MCP, RNG, AOE and POT from the level table, plus CPC and RC low enough (`800e9360`).
  - **Tower of Vugtis drops** (from the walkthrough): Galema on floors 16–20, Greamu on floors 81–85.
- **Conclusion:** turning the random result off (`800e988c` → `sw zero, 256(s4)`) makes every engraving match its preview. Forbidden coins stay reachable by levelling up and by Tower drops. What's lost is only the lucky shortcut, which skips the other thresholds when MCP is at least 160.

## Seal shop stock (goal 4A)

- **Built by `800e5e60` (SHOP.BIN)** from a table at **`800f6d54`**: one list per **tier** of 32 halfword item IDs (64 bytes each). The tier is at shop struct +120; this save is on tier 5.

  | Tier | Seals |
  |---|---|
  | 0 | Fire, Earth, Force, Ice, Lightning, Wind |
  | 1 | + Shadow |
  | 2 | + Inferno, Land, Impact, Glacier, Thunderclap, Mistral |
  | 3 | + White |
  | 4 | + Red, Brown, Yellow, Blue, Purple, Green |
  | 5 | + Flame, Russet, Brimstone, Frost, Spark, Breeze (26 in all) |

  (The tables after tier 5 are a different list: rings, claws.)
- **Never sold:** Light, Darkness, Black, Night, Halo, Purity, Harmony, Domination, Death, Life, the crests and the emblems.
- **For goal 4A:** add key seals to the lists, which is a data-only change. Tier 5 has room for 6 more; earlier tiers have more room. Their prices in the item table would need setting too, since unsold seals are priced 10.
- **Still to find out:** where the tier comes from (story progress?), and the coin stock table (probably next to this one).
