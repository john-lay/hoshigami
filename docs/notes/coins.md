# Coins, seals, engraving and shops (goal 4): notes

Found 28 Nov 2026 with the LV65 save (Aus coin shop, states `coinshop`, `engrave1`–`engrave3`).

## Glossary: what the coin stats mean (29 Nov 2026)

Coins are the game's spells. A character equips coins (usually 2; it depends on their deity) and casts one as an action.

| Term | Stands for | What it means | Better is |
|---|---|---|---|
| **MCP** | Max Coinfeigm Points | The coin's fuel tank. It starts each battle full. Shown in the game. | higher |
| **CP** | Coinfeigm Points | Fuel left right now. Each cast spends some; it refills slowly during the battle and fully afterwards. | — |
| **CPC** | CP Cost | Fuel spent per cast. | lower |
| **RC** | RAP Cost | Action points a cast costs. RAP is the per-turn action budget, and spending more of it delays your next turn, so a high RC makes casting slow. | lower |
| **RNG** | Range | How many squares away you can target. | higher |
| **AOE** | Area of effect | 1 square, a 5-square cross, a 13-square diamond, or a 25-square diamond. | bigger |
| **POT** | Potency | Base power of damage or healing (elemental and cure coins). | higher |
| **SR** | Success rate | Chance that a status effect lands (black coins only). | higher |
| **Potential** | *(hidden, never shown)* | The ceiling MCP can grow to. Fixed when the coin is made; nothing ever changes it. | higher |

### How they work together

- **Casts per battle ≈ MCP ÷ CPC**, plus a little from slow refilling.
  - A fresh shop coin has MCP 20 and CPC 20, so 1 cast.
  - Gruned in the LV65 save has MCP 93 and CPC 48, so about 2 casts. That's after a lot of engraving.
- **Engraving a seal** shifts a coin's stats: more MCP or POT, less CPC or RC, more range or area. Each seal does something different.
  - MCP can only rise up to the coin's hidden **potential**.
  - CPC and RC can only drop to half their starting values (from the coin FAQ).
- **Levelling a coin up** (e.g. Grulla → Greis → Gruned → Gren → Greamu) happens through engraving once its stats pass the thresholds (table below, under "Can a story-only player get a Forbidden coin?").
  - The next level hits harder and has better range and area.
  - **The catch: a level-up resets the stats to the new level's starting values.** A level-3 coin starts at MCP 60 and CPC 60, which is 1 cast again. Each level-up trades casts for power until you engrave the coin back up.
  - The MCP thresholds are 30 → 50 → 70 → **160** (Forbidden).
- **Potential is a coin's true quality.** Two coins with the same name can have different potentials, and the game never shows it. A coin with potential 80 can never have more than 80 MCP, so it can never reach level 5 (that needs 160), and never as many casts per battle as a coin with higher potential.

### What we can set, and what it changes

| What to set | Effect on play | Where |
|---|---|---|
| **Starting MCP vs CPC** of shop coins | Casts per battle with a fresh coin (goal 4B). E.g. MCP 40, CPC 20 = 2 casts at once. | Shop catalogue, per tier |
| **Potential** of shop coins | How far a coin can grow, in casts and in levels. 160 or more makes the Forbidden level reachable. | Shop catalogue |
| **Shop tier** (what's on sale when) | How early good coins appear in the story. | Global, by story progress (see "What sets the shop tier") |
| **Price** | How soon you can afford them. More money per battle (goal 6) covers this from the other side. | Shop catalogue |
| **Seal availability** | How quickly you can raise MCP, cut CPC and level up (goal 4A). | Seal shop lists |
| **Enemy drops** | Not researched yet. | — |

What the shop sells now:

| Tier | Best potential | Typical new coin |
|---|---|---|
| 0 | 60 | level 1, MCP 20–30, CPC 20 (1 cast), about 1,000–1,300 money |
| 3 | 120 | level 2, MCP 60–80, CPC 40 (1–2 casts), about 1,800–2,000 money |
| 5 | 140 (elemental coins 120) | level 2–3, MCP 80–120, CPC 40–60, about 1,800–2,700 money |

A battle pays a few thousand money (about 500 per kill, see [money.md](money.md)), so a new coin costs roughly one battle's pay.

## Where things are

- **`SHOP.BIN`** (the town shops, including the coin shop and engraving) loads uncompressed at **`800da258`**, the same address as MAP.BIN and GAME.BIN.
  - Its messages are reached through a pointer table from `800f7c30`. For example, message 17 is "It turned out as expected." and message 18 is "Wow, I didn't expect this to happen."
- **Item master table:** in SLUS_013.75 at `80010efc`, 28 bytes per item, indexed by item ID.
  - +0 = name pointer, +4 = price (**32-bit word**; e.g. Ell Emblem 88,000, Tys Emblem 199,998).
  - Seals are a run of entries: Fire is at `80012568`, then Red, Flame… up to Tys Emblem.
  - Most seals that were never sold (Night, Halo, Purity, Harmony, Domination, Tys Crest, Ell Crest, Amu…Kashis Emblem) have the placeholder price 10. Crests 8,130, weapon seals 22,300 and power seals 28,310 already have real prices.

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
- ~~So the PS1 version does have the random change, for one seal as well as two.~~ **Corrected 29 Nov 2026: the code exists, but ordinary one-seal engraving never reaches it.** See "When does the roll run?" below.
- **Simplest fix for goal 4C:** never set the flag. At `800e988c`, change `sw a0, 256(s4)` to `sw zero, 256(s4)`.
  - Every engraving would then give its preview.
  - **Trade-off:** it also removes the lucky outcomes. Checked: those need MCP 160 too, so a story player loses almost nothing. **Built and tested** (see "Two-seal engraving and the random result").
- **Still to find out:** what the mode values mean (one-seal engraving used mode 9).

### When does the roll run? (tested 29 Nov 2026)

- With execution breakpoints (GDB `Z0`, which DuckStation supports) on `800e97ec`, `800e988c` and `800e9890`, engraving Gruned with **Fire** and then with **Ice** (states `engrave1`/`engrave2`) **never called the roll**. "It turned out as expected." both times.
- **The only call is at `800e8030`**, inside `800e7e90(struct, coin, a2)`. That function runs **every frame** while the preview is up. It sets mode 9 at +240, then:
  - `a2 == 0`: preview only;
  - `a2 != 0`: goes to `800e7f98`, which applies seals (`800eb748`, the seal list table `800f6d0c`) and then calls the roll.
- **`a2` is a menu cursor:** the word at +1048 of a menu object at `800c41c0` + n × 1180 (n = caller's s3 +104), loaded at `800e7c88`. It was 0 in all 279 calls during the tests.
- **Answered later the same day:** it's the "How many at a time? 1 seal / 2 seals" choice at the start of Engrave. The roll runs only for 2 seals.
- The result is decided at `800e2868` (`lw v1, 256(s1)`); the flag is also read each frame at `800e2a40` and at `800e2acc`.
- **`patches/engrave-no-random.js`** (`800e988c` → `sw zero`) stops the random result if the roll ever runs. **Changed 29 Dec 2026:** the roll function `800e97ec` now only clears the flag (`sw zero, 256(a0); jr ra`); its only caller (`800e8030`) ignores the return value. That frees `800e97f8`–`800e989f` (42 words) and `800e9b98`–`800e9bbb` (9 words) for code (`FREE` in the patch). It no longer calls rand(), so later random numbers shift slightly. Tested: two-seal Gruned + Fire + Ice previewed and engraved, "It turned out as expected." Tested on the two-seal path with a forced lucky roll (see "Two-seal engraving and the random result").

### What the random result does, and Forbidden coins (checked 28 Nov 2026)

- **The random branch** (`800e9890`–`800e9b94`):
  1. copies the coin;
  2. picks a **new element** from a weighted table (`800f93c0`, rand % 1000);
  3. changes the **level**: +1 with a 50% chance, −1 with 20%, unchanged with 30%, kept within 0 and the element's top level (`800f6d3c`);
  4. if the new coin is at its **top level** (`80057450`, SLUS: level 5 for elemental coins, i.e. the Forbidden tier), sets CPC and POT equal to MCP, but only keeps the result when **MCP ≥ 160**; otherwise it re-initialises the stats (`800e96ac`);
  5. cancels the surprise if the new MCP would exceed the old coin's potential.
- So a lucky roll can turn a level 4 coin with MCP ≥ 160 into a Forbidden coin. That's the same rule Remix documents. But the roll is far more often a sideways move or a step down: a different element, or level −1.
  - The MCP check is on the copied coin's own MCP (`800e9af8`: struct +264 = new coin +4), and MCP can never be above potential.

### Can a story-only player get a Forbidden coin? (checked 29 Nov 2026)

**Short answer: no, not from coins the shop sells.** Both routes need a hidden potential of at least 160, and nothing the shop sells has one.

- **Normal level-up** (`800e8f5c`, SHOP.BIN). The rule table is in SLUS at **`8008af7c`**: one pointer per element, then 8 bytes for each current level: min potential, min MCP, max CPC, max RC, min RNG, min AOE, min SR, min POT. CPC and RC are checked only for level 4 → 5 (`800e9360`). Elemental coins (elements 0–5):

  | Level up | Potential | MCP | CPC | RC | RNG | AOE | POT |
  |---|---|---|---|---|---|---|---|
  | 1 → 2 | 40 | 30 | – | – | 6 | 0 | 30 |
  | 2 → 3 | 60 | 50 | – | – | 6 | 1 | 60 |
  | 3 → 4 | 80 | 70 | – | – | 6 | 2 | 110 |
  | **4 → 5 (Forbidden)** | **160** | **160** | ≤ 60 | ≤ 60 | 8 | 2 | 160 |

- **The random roll** keeps a Forbidden result only if MCP ≥ 160, so it also needs potential ≥ 160.
- **Potential never changes.** The level-up (`800eba98`) resets MCP, CPC, RC, RNG, AOE, SR and POT to the new level's base stats (table at `8008b078`, 7 bytes per level; level 1 is at `800106f4`), but never byte 3. At 4 → 5 it keeps MCP and sets CPC = POT = MCP.
- **Coin shop catalogue:** SHOP.BIN **`800f6ed4`**, 6 tiers × 35 coins × 16 bytes. Same tier index as the seal shop (struct +120). Each coin: +0 price (halfword), +4 element, +5 level − 1, +6 potential, +7 MCP, +8 CPC, +9 RC, +10 RNG, +11 AOE, +12 SR, +13 POT. Copied into the shop struct by `800eb650`.
  - **Highest potential per tier:** 60, 80, 80, 120, 120, 140. Elemental coins stop at **120**; the 140 is a non-elemental coin.
  - **Fresh coins are weak:** a tier 0 coin has MCP 20–30 and CPC 20, so 1 cast. That's the starting point for 4B.
- **The LV65 save agrees:** 38 coins, highest potential 140, none ≥ 160.
- **Story battle item coins:** see "Coins from story battles" below. Only the Temple of Earth Gain coin (in two of its three stage versions) reaches potential 160. Coins dropped by session kills are not checked yet.
- **Tower of Vugtis drops** (from the walkthrough): Galema on floors 16–20, Greamu on floors 81–85. The Tower is optional, so this doesn't count for our main test.
- **Conclusion (updated 29 Nov 2026):** in the unmodified game, the story offers exactly one coin that can become Forbidden: the hidden Gain coin in the Temple of Earth (chapter 6, potential 160), and only if the story loads one of the two stage versions that contain it. Everything else is Tower-only. Turning the random result off (`800e988c` → `sw zero, 256(s4)`) costs a story player almost nothing: the lucky shortcut needs MCP 160 too, which only that Gain coin can reach. To make Forbidden coins part of the story, we'd have to raise potentials, for example by selling some top-tier coins with potential 160.

## Coins from story battles (checked 29 Nov 2026)

**Every battle carries its coins as ready-made 12-byte records, potential included.** Nothing is rolled or built from the element and level.

- **Where:** `STG.DAT` (187 MB), the battle stages. One file per stage, each 0x80000 bytes (512 KB) apart, 357 in all, Tower floors included.
  - Each file starts with a word `0x430000NN` (NN = number of sections), then NN offsets from the file start.
  - Section 0 is the **battle header**, which the battle reaches through the pointer at **`80094e78`**. Halfwords **+0x18, +0x1A** are visible items and **+0x1C, +0x1E** hidden items, with the hidden items' squares at +0x20 / +0x28 (x, y words). −1 means no item.
  - The **last section is the coin table**: the 12-byte coin records of everything in the battle, enemies' equipped coins included.
  - **Item IDs from 1000 up are coins:** 1000 + index into that table. Below 1000 they index the item master table (e.g. 0xC2 Healing Fruit, 0xC6 Eyedrop).
- **At battle start** GAME.BIN `8010f7bc(…, coin table)` (called from `800dc7c8`) copies each coin item's record into a holding array at **`80099210`** (= `800988d0` + 0x940, 72 × 12 bytes) and rewrites the item ID to 1000 + holding slot.
- **Picking up a hidden item:** GAME.BIN `8010a148` checks the unit's square against the two hidden squares (`8004cf5c`), puts the ID in the found list at `80094de0` and sets the map slot to −1. The battle-end screen (`8010d040`) lists IDs ≥ 1000 as coins from `80099210`.
- **Tested** (state `seitan_turn1`, Seitan Hills): the hidden item is ID 1002, and holding slot 2 is `01 01 00 28 14 14 14 36 06 00 64 14`, a Grulla with **potential 40**, MCP 20. The same record is in STG.DAT file 0.
- **Item coins the story hands out** (STG.DAT, matched to the walkthrough's item lists):

  | Battle | File | Coin | Level | Potential | MCP |
  |---|---|---|---|---|---|
  | Seitan Hills (hidden) | 0 | Grulla | 1 | 40 | 20 |
  | Tower of Wind | 1 | Cure | 1 | 60 | 40 |
  | Aus | 6 | Cure Re | 2 | 80 | 80 |
  | Aus (hidden) | 6 | Zepherd | 2 | 80 | 40 |
  | Queld (hidden) | 11 | Blista | 2 | 80 | 60 |
  | Temple of Water | 21 | Blista | 2 | 120 | 100 |
  | Kamdell Desert | 23 | Re Tein (element 8) | 3 | 100 | 80 |
  | Sonti Plateau | 27 | Cure Zu | 3 | 120 | 100 |
  | Marfa | 28 | Re Lake (element 7) | 3 | 100 | 80 |
  | Fort Sappharl (hidden) | 44 | Gaiz | 2 | 100 | 80 |
  | Outside Temple of Fire | 46 | Gruned | 3 | 120 | 100 |
  | **Inside Temple of Earth (hidden)** | 33 | **none: index 14 is past the end of the table (14 records)** | | | |
  | **Inside Temple of Earth (hidden)** | 293, 315 | **Gain** | 4 | **160** | 100 |

  Other coin items not in the walkthrough's lists: files 26 / 51 / 286 (element 6, level 5, potential 100) and 35 / 296 (element 6, level 4, potential 120).
- **So the Gain coin report is right, for files 293 and 315:** its potential is exactly 160, the minimum for Forbidden. Its stats are `01 02 03 a0 64 64 50 50 06 01 64 82`: MCP 100, CPC 80, RC 80, RNG 6, AOE 1, POT 130. Getting there needs MCP +60, CPC and RC down to 60, RNG 8, AOE 2 and POT 160, all by engraving, so it takes many seals.
- **Open: which of the three Temple of Earth files the story loads.** Files 270–297 look like a second copy of stages 25–52 (identical coin tables), probably for a story route (the walkthrough's "Alternate Routes" section has forks from chapter 4). In file 33 the hidden coin points past the table, so that version would give an empty coin.
- **The walkthrough puts the Temple of Earth in chapter 6** (its chapter index), not chapter 5.
- **Element numbers** (from the name table at `8009468c`): 0 Force (Bonga…), 1 Fire (Grulla…), 2 Earth (Gaiga, Gaiz, Galfo, Gain, Galema), 3 Blisu…, 4 Laira…, 5 Zel…, 6 Cure family.
- **What it means for the hack:** story coins are data we can change in STG.DAT, per battle. We could raise pickup potentials, or put a potential-160 coin in an earlier battle, without touching code.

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
- **Goal 4A built (29 Nov 2026), option 2 "staggered":** `patches/seal-stock.js` rewrites tiers 2–5 (in item order, no gaps) and `patches/seal-prices.js` sets prices.
  | Tier (chapter) | Added | Seals in list |
  |---|---|---|
  | 2 (ch. 3 start) | Ell Emblem, Tys Emblem (RNG / AOE +1), 6,000 each (3,000 since 30 Dec 2026) | 15 |
  | 3 (ch. 3 middle) | + the eight boost seals (Purity, Ell Crest, Harmony, Life, Night, Tys Crest, Domination, Death), 8,000 each (now 4,000) | 24 |
  | 4 (ch. 4–5) | + Halo (level up), 10,000 (now 5,000) | 31 |
  | 5 (ch. 6) | the same, minus the six level-1 seals (Fire, Earth, Force, Ice, Lightning, Wind) to make room | 31 |
  - **Tested** (state `aus_townmenu`, LV65 save on tier 5, prices poked into RAM, SHOP.BIN from the patched disc): the list shows all 31 from Red to Tys Emblem with the new prices; buying Halo took 10,000 (200,000 → 190,000) and the owned count went to 1. Screenshot `screenshots/rare-seals-shop.png`.
  - Not yet seen in a running story: tiers 2–4 (only tier 5 was tested), and engraving with the new seals.
- **Still to find out:** whether the shop menu can show more than 32 rows.

### What sets the shop tier (checked 29 Nov 2026)

- **One tier for the whole game, set by story progress; the town doesn't matter.** Every town's shop shows the same stock at any one time.
- The coin shop calls SLUS **`800570fc()`**, which returns **how many of story flags 36–40 are set** (0–5). It runs when the shop opens (SHOP.BIN `800e1818` stores it at struct +120 = `800fb600`; also `800efc30`). The seal list and the coin catalogue both use it.
  - Story flags are a bitfield at **`80097560`**: SLUS `8002f2ac` sets flag n, `8002f2d4` clears it, `8002f2fc` tests it. Flags 36–40 are word `80097564`, bits 4–8.
  - Checked: the Seitan Hills dump has none of them set (tier 0); the LV65 save has all five (tier 5, matching what the shop showed).
- **Who sets flags 36–40:** the **world-map event script** in MAP.BIN at `800db674` (file offset 0x141c), run by `800e89b8`. 16 opcodes, lengths in SLUS `80017cb0`. `5(n)` shows location n, `6(n)` hides it, `7(a,b)` opens a road, `11(n)` sets flag n, `14` ends a stage. Location names are in the table at `8008c3b4` (8 bytes each, +0 name pointer).
- **When each flag is set** (decoded from the script, matched to the walkthrough's chapter lists; not play-tested):

  | Flag | Set just before the map reveals | Tier afterwards | Chapter |
  |---|---|---|---|
  | — | Seitan Hills, Tower of Wind, Dissoal, Widden… | 0 | 1 |
  | 36 | Clair Mountains, Savah Canal, Carmwell, Fort Yugo, Queld | 1 | 2 |
  | 37 | Echo Forest, Mount Tesina, Fort Sappharl, Tus | 2 | 3 (start) |
  | 38 | Lake Ecroga, Temple of Water (chapter 1–2 areas hidden) | 3 | 3 (middle) |
  | 39 | Kamdell Desert, Temple of Fire (after Kamdell) | 4 | 4 and 5 |
  | 40 | Temple of Earth, Fort La Sulle, Aus Plains | 5 | 6 |

  This agrees with the walkthrough ("level 6 seals from chapter 3": tier 2 adds Inferno, Land and the rest).
- **Room in each seal list** (32 slots, empty entries skipped): tier 0 has 6 seals, then 7, 13, 14, 20 and 26, so the free slots are 26, 25, 19, 18, **12** and **6**. The lists only happen to repeat the earlier tiers; each one can hold any 32 seals.
- **Making a list longer than 32** would need changing the builder `800e5e60` (loop bound 32, 64-byte stride) and moving the table. The arrays it fills (`80095898`, `80095c98`) have room for 256. The menu's own limit isn't checked yet.

## Showing potential (goal 4D step 1, built 29 Nov 2026)

- **The stats row** (MCP CPC RC RNG AOE SR POT) is drawn by **`80053278`** (SLUS). It's called from the shop (`800e7cdc`), the world-map menu (MAP.BIN `800e7090`) and twice from SLUS (`80039c8c`, `80039cdc`).
  - In it, fp = the coin record and s0 = the parameter block for the number routine. The MCP is drawn at `80053558`; the columns are 26 px apart.
- **The number routine `8004df0c(block)`:** +0 x, +4 y, +12 value, +16 width in digits (right-aligned), +20 style.
  - It pads with the string at `80094bec` (" ").
  - Each glyph is '0' + n × 8 px in a strip. **Glyph 10 (character ':') is a slash**; the slot before '0' is a piece of window border.
- **`patches/coin-potential.js`:** the MCP call goes to a cave that draws MCP 18 px further left, then the potential padded with ':', which gives "100/120".
  - **The cave is `8003c394`**, a 36-word function (it sets up an object of type 42). Nothing references it in any code file (SLUS, GAME, MAP, SHOP, OPENING, HELPER): no jal/j, no pointer, no lui+addiu pair. **It's the first SLUS cave; 6 words are still free.**
  - Not usable as caves: `80092358`–`800933c0` (the graphics library's queue buffer; it's pointed to from `800933dc`) and the end of SLUS from `80094f38` (a live array).
- **Tested 29 Nov 2026** with `build.js --ram` on the shop's Buy list (Greis `100/120`, Gruned `80/120`, Cure Re `120/120`) and on the engraving coin picker.
  - An 18 px shift leaves a small gap on each side for a 7-letter name plus a 3-digit MCP. 24 px ran into the name.
  - A 3-digit CPC would leave only 2 px before it.
- **Later checks:** the world-map menu's coin screen (Organize → Coin) shows it too (`screenshots/coin-potential-party-menu.png`), and it works from a fresh boot of the patched disc. One more SLUS caller's screen hasn't been identified.

## From the strategy guides (29 Nov 2026)

Sources: `docs/sources/gamefaqs/ps1-coin-seal-faq-glaziusfalconar.txt` (the coin FAQ) and `ps1-walkthrough-boko.txt` (the walkthrough).

### One seal or two
- The coin shop's Engrave option asks whether to engrave **one seal or two** at a time (walkthrough). That fits the code: the random roll only runs when a menu cursor is non-zero (see "When does the roll run?"). **So the random result is most likely a two-seal-only thing**, which matches what's documented for Remix. **Confirmed later the same day:** Engrave asks "How many at a time?" first, and only "2 seals" can roll (see "Two-seal engraving and the random result").
- Two-seal combinations are where the power is. Some do far more than either seal alone (coin FAQ section 5):
  - **Level up for cheap:** the level-1 seals of the two elements that "assist the strong" and "assist the weak" element (e.g. two plain level-1 seals) level a coin up, as do two level-2s, two level-3s or two level-4s of that pair, provided the coin meets the stat thresholds.
  - **Big stat boosts:** two level-7 ("Power") seals of the coin's own element: MCP +10, CPC −2, RC −2, AOE +1 step, POT +4 (walkthrough). One level-1 seal of the coin's element plus a level-7 of the same: MCP +10, AOE up.
  - **Change the coin's type on purpose:** assist emblem + assist power → the assisting element's coin at the same level, etc.
  - **Halo** (single) = level up; same emblem + Halo = forced level up; **Shadow** = back to level 1.

### Seal levels (walkthrough's numbering), e.g. for Ice/Zeneth
| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Kind | basic | colour | level 4 (FAQ) | crest | weapon | level 3 (FAQ) | power | emblem |
| Ice | Ice | Blue | Glacier | Zeneth Crest | Spear | Frost | Tundra | Zeneth Emblem |

- **Shops sell levels 1, 2, 3 and 6 only** (the six tiers in "Seal shop stock" above; level 6 from chapter 3, per the walkthrough), plus Shadow and White. **Never sold:** crests, weapon seals, power seals (level 7), emblems, and the Light/Dark family except Shadow/White. The strongest recipes need level-7 seals.

### Where seals come from without the Towers
- **Mostly the Towers:** "Most of the seals you'll find in the various towers, and rarely elsewhere" (coin FAQ); the Tower of Trial "gives a rare seal you normally couldn't buy at shops" (walkthrough). The Towers are optional, so a story-only player gets very few.
- **Story battle pickups** (mostly hidden on the map), about 20 in the whole game, usually one of each:
  - Ch. 1: Tempest, Blue, Ema Crest, Entity
  - Ch. 2: Sonova Emblem, Green, White, Tundra
  - Ch. 3: Spirit, Zeneth Emblem, Blue, Spear, Glacier
  - Ch. 4: Sword, Amu Emblem, Gote Emblem
  - Ch. 5: Mirage, Tys Emblem, Ema Emblem, Spirit, Chaos, Black, White
- That's strong support for goal 4A: without the Towers, the key seals (level 7, emblems, Halo, Night) are one-offs or absent.

### Level-up thresholds (walkthrough) vs the code
- The walkthrough's thresholds match the table at `8008af7c` (AOE 5 / 13 = codes 1 / 2), except it says POT 40 for level 1 → 2 where the code says 30.
- **Forbidden coin report:** a reader told the walkthrough author they levelled a **Gain coin found at the Temple of Earth (hidden, chapter 6)** to Forbidden with MCP 160, CPC 60, RC 60, RNG 8, AOE 25, POT 150. Untested by the author. **Checked 29 Nov 2026:** that Gain coin has potential exactly 160 in two of the three stage versions, so the report holds. See "Coins from story battles".

## Starting casts (goal 4B, built 29 Nov 2026)

- **`patches/coin-casts.js`:** each shop coin's starting MCP (catalogue byte +7) becomes **2 × CPC**, capped at its potential and never lowered. 81 of 187 catalogue coins change (`tools/gen-coin-casts.js` → `patches/data/coin-casts.json`). Only 2 coins can't reach 2 casts within their potential (element 8, price 0, probably unsold); they go up to their potential.
- Buying copies MCP into CP, so the coin starts full.
- **Tested** (Aus, tier 5): the list shows Gruned as MCP `120/120`, CPC 60 (was 80/120). Bought: the record is `01 01 02 78 78 78 3c 46 …` = potential 120, MCP 120, CP 120, CPC 60. Screenshot `screenshots/coin-two-casts.png`.
- **Level-ups still reset to 1 cast:** the level base table (`8008b078`, level 1 at `800106f4`) has MCP = CPC at every level (elemental: 40/40, 60/60, 80/80). Raising the base MCP could exceed a coin's potential (the level-up only needs potential 40/60/80). The safe lever would be halving the base CPC; not done, waiting on a decision.

## A Forbidden coin in the story (built 29 Nov 2026)

- **`patches/forbidden-gain.js`:** the hidden coin in "Inside Temple of Earth" (chapter 6) becomes **Galema** (Earth, level 5): `01 02 04 a0 a0 a0 a0 64 00 00 64 a0` = potential 160, MCP = CP = CPC = POT = 160, RC 100, RNG 0, AOE 0, SR 100. That's exactly what a level-up to Forbidden produces (level-5 base stats at SLUS `8008afa8` + 4 × 7 = 160 0 100 0 0 100 255; the level-up then sets CPC and POT to MCP).
- All three stage versions are patched: files 293 and 315 had the Gain at table index 14; file 33's table ended at index 13 (no coin). **File 315 is file 33 plus exactly that 12-byte record**, so adding it to file 33 repeats the developers' own fix.
- **RNG 0 and AOE 0 display as ALL:** a Forbidden coin hits the whole map, once per battle (CPC = MCP), using the whole turn (RC 100).
- **Tested:** a Galema record written into the LV65 save's coin bag shows correctly in Organize → Coin (screenshot `screenshots/forbidden-galema.png`). The pickup itself (chapter 6) isn't reachable from any save; the battle copies item coins verbatim (`8010f7bc`), as tested in Seitan Hills.

## Two-seal engraving and the random result (tested 29 Nov 2026)

- Engrave asks **"How many at a time? 1 seal / 2 seals"** (state `engrave_howmany`; `engrave_2seal` = Gruned + Fire chosen, at "Which seal next?").
- **The roll (`800e97ec`) runs only in two-seal mode** (breakpoints: entry hit when the second seal was chosen; never in one-seal mode).
- **Forced test** (branch at `800e9884` nopped so the roll "succeeds"), Gruned + Fire + Amu Crest:
  - **Original** (`sw a0,256(s4)`): flag 800fb688 → 1, "Wow, I didn't expect this to happen.", Gruned became **Gain** (Earth, MCP 80/120, CPC 80).
  - **Patched** (`engrave-no-random.js`, `sw zero`): flag stays 0, "It turned out as expected.", Gruned keeps Fire with the recipe's change (MCP 93 → 98, CPC 48 → 50, RC 60 → 62, POT 118 → 111). Screenshot `screenshots/engrave-no-random.png`.
- So goal 4C is **built and tested**: two-seal engraving is now always predictable.

## Seal rewards from story battles (goal 4A part 2, built 29 Nov 2026)

- Battle header (STG.DAT section 0): **+0x18 and +0x1a are the victory bonus items**, +0x1c/+0x1e the hidden pickups. Every story battle leaves +0x1a empty (-1), so a seal goes there and nothing is removed.
- `patches/seal-rewards.js` (data from `tools/gen-seal-rewards.js`, which matches battles by their four item IDs, so every copy on the disc is patched; each of these has one copy):

  | Ch. | Battle (file) | Added | Use |
  |---|---|---|---|
  | 2 | Clair Mountains (7) | Ell Emblem | RNG +1 |
  | 2 | Savah Canal (8) | Harmony | Zepherd + Green + Harmony |
  | 2 | Fort Yugo (10) | Tys Emblem | AOE +1 |
  | 2 | Queld (11) | Death | Blista + Blue + Death |
  | 3 | Echo Forest (42) | Tys Crest | Greis + Red + Tys Crest |
  | 3 | Mount Tesina (43) | Life | Gaiz + Brown + Life |
  | 3 | Inside Temple of Water (21) | Halo | level up |

- **Tested** in `sandywin` (Tower floor, bonus Flame in slot 1) by writing Ell Emblem / Halo into slot 2 in RAM: the victory screen lists both items, and the seal count in the save block went 0 → 1 (`800989a3`/`800989d6`). Screenshot `screenshots/seal-reward-bonus.png`. The story battles themselves weren't played.

## Suggested seals (goal 8a, built 15 Dec 2026)

**The level-up pair, confirmed in game:** two equal-level seals of the other two elements in an elemental coin's triangle (Fire / Wind / Earth, Ice / Force / Lightning). Gruned (Fire, level 3) + Wind + Earth previewed as **Gren, "LEVEL UP"** once the coin met the 3 → 4 thresholds (RNG 6 and AOE 13 set in RAM). With RNG 5 the same pair previewed **no change at all**: an unready coin gains nothing, and the two seals would be used up for nothing.

**Engrave panel** (`800e9ea0`, SHOP.BIN, drawn every frame; a0 = s3 = shop struct `800fb588`):
- +200 coin (-1 until picked), +208 / +212 the two seals as list indexes (-1 = empty; +212 = -2 from the start in "1 seal" mode), +192 / +196 the text record handles of the two seal names, +220 / +224 their "redraw" flags (set by the input code when a seal is chosen).
- s4 = `800cefb0`, the text records (20 bytes: +0 x, +2 y, +4 string, +8 / +10 VRAM x, y, +12 length, +14 state, +16 palette flag, +18 layer). Seal names go at x 182, y 151 / 189, VRAM 987, 388 / 400, through `8005a0f0(record, redraw)`.
- s1 = the coin's record (+1 element, +2 level − 1). The shown seal list: item IDs at `800964a8` (halfwords), name pointers at `80095ea8`.
- An empty slot draws nothing: the first branches (`800ea1ac`) to the second slot's code (`800ea30c`), the second (`800ea3e8`) to the end (`800ea4e0`).
- **Element codes** (coin name table `8008acc0`, 5 levels × 8 bytes each): 0 Force, 1 Fire, 2 Earth, 3 Ice, 4 Lightning, 5 Wind.
- **Seal item IDs**: 8 per element in FAQ order (Fire, Earth, Force, Ice, Lightning, Wind, Light, Darkness), level-1 first: Fire 205, Earth 213, Force 221, Ice 229, Lightning 237, Wind 245; Halo = 258. Item records: `80010ef8` + 28 × ID (+4 name pointer, +15 icon).
- **Seal counts** (one byte per item ID): `800988d4` + ID in the save block, `800fe858` + ID in the shop's copy.

**Text colour** (`80059920`, SLUS): Latin text is one sprite per letter, colour 117 for R, G and B (`li v0, 117` at `80059a0c`), one font palette. Record +16 is read only by the Japanese-text path (0/1 palette). `patches/text-dim.js` makes that colour 117 − (+16 >> 1), so 0/1 still mean 117. Checked unchanged: shop, battle, world-map and town menus, Settings.

**`patches/seal-suggest.js`:** both "empty" branches go to a cave (800f2584) that, in "2 seals" mode with an elemental coin below level 5, writes the suggested name into that slot's text record, dimmed (colour 0x50), and redraws only when the string changes. The second slot suggests the pair's other seal if the first slot holds the one it would have suggested.

**"Not ready" (goal 8d step 1, built 29 Dec 2026):** before choosing the name, the cave calls the game's level-up check **`800e8f5c(coin)`**: v0 = 1 if the coin meets the next level's thresholds (table `8008af7c`), else 0. It only reads the coin and the table and uses a0–a3, v0, v1 and t0, so the cave keeps the slot in t6 and the slot offset in t2 across the call. The game calls it at `800e8b84`, `800eb8b4` and `800eb8f8` with an owned-coin record (`80098bc0` + 12 × index), the same record as s1 on the engrave panel. Not ready → both empty slots show "Not ready" (text at `800da52c`, the 16-byte "??????????????" string freed by goal 10a). To make room, the two entry blocks were reordered so the first-slot entry falls through into the shared code (4 words saved); the cave is now 86 of 87 words.
- **What's missing (goal 8d step 3, built 29 Dec 2026):** the second slot's "Not ready" became the first failing stat. All six elemental coins share one threshold table (`8008aea4`, pointed to from `8008af7c`; elements 6 and 7 have their own). The routine `NEEDS(coin)` at `800fb8d4` (SHOP.BIN's new slack space, see workflow.md "Sector slack") walks [coin byte, table byte] pairs (+3/0 potential, +4/1 MCP, +8/4 RNG, +9/5 AOE code, +11/7 POT) and returns one of 13 prebuilt strings, indexed by check × level. Each message is its own string, so the slot's "redraw if the pointer changed" test also catches a change of message. Level 4 → 5 also needs CPC ≤ 60 and RC ≤ 60; those fall back to "Not ready".
- **"1 seal" mode (built 29 Dec 2026):** the cave's "1 seal" branch goes to `ONESEAL` (`800e97f8`, in the freed roll function). For an unready elemental coin below level 5 it calls `NEEDS` (with t6 = 1) and maps the failing check to a seal item ID: MCP → own level-1 (205 + 8 × group), RNG → Ell Emblem (260), AOE → Tys Emblem (268), POT → own level-4 (210 + 8 × group), potential → the "Low potential" message. Seal group per coin element (Force, Fire, Earth, Ice, Lightning, Wind) = 2, 0, 1, 3, 4, 5. The name comes from the item record (`80010ef8` + 28 × ID, +4). Data (5 IDs, 6 groups) at `800e9b98`.
- **Testing tip:** `build.js --ram` only rewrites a patch where RAM holds its original or patched bytes, so after changing an existing cave, restart DuckStation (the PPF is applied at boot) and enter a town from the world map.
- **Testing tip:** `build.js --ram` on a state from before text-dim (e.g. `engrave_2seal`, 29 Nov) draws the shop's text as black boxes. Use `temple_aus` (16 Dec) and walk to the coin shop instead, which loads SHOP.BIN from the patched disc. State `nr_2seal` (29 Dec) stops at Engrave's "How many at a time?".

**Finding a cave:** a function whose `addiu sp` prologue nothing references can still be called: several SHOP.BIN functions start a few instructions *before* their prologue (`jal 800e1b7c` → prologue at 800e1b84). Check that the word before the prologue ends the previous function (`jr ra` + delay), then confirm with an execution breakpoint (GDB `Z0`, which DuckStation supports) while using the screens. 800f2584 passed both (buy, sell, engrave). 800ef974, which the static scan also flagged, is a state dispatcher (a `jr` through a jump table), so clearly live.

## Seal descriptions (goal 8b, built 16 Dec 2026)

**Same rank, confirmed in game:** a ready Gruned (Fire, RNG 6 and AOE code 2 set in RAM) levels up with **Brown + Green** (rank 2) as with Earth + Wind, but **Earth + Green** only changes stats (MCP 93, CPC 50, RC 62, RNG 7, POT 113). In the shop each rank has one price (800 / 1,000 / 1,700 / 1,800), so "same price" is the rule a player can see.

**Item descriptions:** item records have a description pointer at +24 (`80010ef8` + 28 × ID). All 64 seals point at one empty string (`800949dc`), and the coin shop never reads it (no read of that string while browsing the seal list). The item shop's info panel shows +24 ("Restores 50 HP").

**Seal Buy list** (`800e32a4`, SHOP.BIN, every frame; s0 = shop struct): +172 cursor, +136 highlighted item ID, +140 its price. With no button pressed it calls `800e5268(shop, 0)`, which writes the prompt (message table `800f7c20`; entry `800f7c38` = "Which would you like to buy?") into text record shop +112 at x 54, y 38, VRAM 960 / 268, and draws it with redraw 0. A shorter string drawn with redraw 0 leaves the old tail on screen. The box fits about 40 characters at x 54; 38 is safe.

**`patches/seal-describe.js`:** the call at `800e3574` goes to DESC, which shows the element's line for ranks 0, 1, 2 and 5 (item ID − 205: element = ÷ 8, rank = remainder) and the usual line otherwise, redrawing whenever the string changes, then joins `800e5268` after its string load (`800e52cc`).

**Space:** `800e98a0`–`800e9b94` (190 words) is the engraving's random-result code. It runs only when the flag at shop +256 is set, which `engrave-no-random.js` stopped; the branch over it (`800e9898`) is now unconditional. A scan found no branch, jump or pointer into it from elsewhere in SHOP.BIN. Engraving tested afterwards ("It turned out as expected."). Also found: `800e5160` (66 words) sets "Sell what?" and is never called (breakpoint while using Sell); still free.

### Light / Dark seals (checked in the engrave preview, 16 Dec 2026)

On Gruned (Fire, level 3) unless noted; one seal unless noted.
- **Shadow:** "LEVEL DOWN" to Grulla (level 1) with level-1 base stats (MCP 20, CPC 20, RC 54, RNG 6, AOE 1, POT 20).
- **Halo:** levels up a *ready* coin on its own (Gruned → Gren, "LEVEL UP"); no change on an unready one.
- **Ell Emblem:** RNG +1. **Tys Emblem:** AOE one step up (5 → 13).
- **White:** on an Earth coin (Gaiz) MCP +3, RC +1, POT +3; on Gruned (Fire) MCP −2, RC −1, POT −2. Matches the FAQ: Light-side seals boost Earth / Wind / Lightning coins, Dark-side seals Fire / Force / Ice.
- **Boost seals:** Domination alone does nothing on Gruned; **Gruned + Flame + Domination** gives MCP +10, CPC −5, RC −5, RNG +1, AOE +1, POT +10 (as the FAQ says), but **Gruned + Fire + Domination** gives only Fire's own effect. So each boost seal needs one exact coin plus that coin's own-element seal of its rank. FAQ pairs: Night: Grulla + Fire, Bolunga + Impact, Blen + Frost. Tys Crest: Greis + Red, Bonga + Force, Bleeya + Glacier. Domination: Gruned + Flame, Bondes + Yellow, Blisu + Ice. Death: Gren + Inferno, Bondeo + Brimstone, Blista + Blue. Harmony: Gaiga + Earth, Laizon + Spark, Zepherd + Green. Life: Gaiz + Brown, Laineed + Thunderclap, Zephin + Breeze. Purity: Galfo + Russet, Laira + Lightning, Zeno + Mistral. Ell Crest: Gain + Land, Laicle + Purple, Zel + Wind.
- `seal-describe.js` shows a line for White, Halo, Ell Emblem, Tys Emblem, Shadow and the eight boost seals (table for item IDs 253–268; boost lines name the three coins). The first block is full (189 of 190 words); the remaining strings go in `800e5160` (39 of its 66 words), the unused "Sell what?" function. Sell checked afterwards.

## Area of effect (AOE) and range (RNG), for players (16 Dec 2026)

Written up after the user asked how some spells hit several tiles.
- **AOE** is how many tiles a cast hits, centred on the target tile: **1** (that tile only), **5** (a plus: the tile and its 4 neighbours), **13** (a diamond 2 tiles out), **25** (a diamond 3 tiles out), **ALL** (the whole map, e.g. Forbidden coins such as Galema). One "step" of AOE is one row of this list. In the coin record AOE is stored as a step code (code 1 = 5, code 2 = 13); the menus show the tile count.
- **RNG** is how far away the target tile can be (5 to 8; the coin FAQ says it can't drop below 5 or rise more than 3 points).
- **Ways to raise AOE:**
  - **Tys Emblem**: one step (checked: Gruned AOE 5 → 13).
  - **Boost combos**: one step (checked: Gruned + Flame + Domination).
  - **Some two-seal recipes** that aren't a level-up give AOE +1 but cost POT (coin FAQ).
  - **Higher coin levels** have bigger base areas.
- **Catch:** a level-up resets AOE with the other stats to the new level's base (checked: Gruned AOE 13 → Gren AOE 5). So level a coin up first, then use a Tys Emblem.
- Sources: coin FAQ (terminology section and its AOE diagram) plus the checks above. Possible player help later: an AOE line in the tutorial pages or a seal description.
