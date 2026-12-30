# Battle items (healing and cures)

Checked 16 Dec 2026. **Goal 9 (built the same day):** healing items heal ×2, and healing and cure items cost half the RAP (`patches/item-heal.js`, `patches/item-rap.js`). **Goal 13 (30 Dec 2026):** healing and cure items also cost half the money (`patches/item-prices.js`; prices in [money.md](money.md)).

- **Item records** (`80010ef8` + 28 × ID, SLUS): +8 price, **+13 RAP cost** (one byte), +23 effect number, +24 description pointer.

  | ID | Item | Heals | RAP | Effect |
  |---|---|---|---|---|
  | 193 | Recover Seed | 50 HP | 40 | 0 |
  | 194 | Healing Fruit | 100 HP | 40 | 1 |
  | 195 | Nut of Vigor | 300 HP | 60 | 2 |
  | 196 | Blessed Fruit | full | 80 | 3 |
  | 197–204 | Antidote … Panacea (cures) | – | 40–80 | 4–11 |

- **Item effect** (`80108bac`, GAME.BIN, loaded at `800da258`): jumps through a table on the effect number. The heal amounts are immediates: `li a1, 50` at `80108c34`, `li a1, 100` at `80108c48`, `li a1, 300` at `80108c5c`, each passed to `8010971c` (heal). Blessed Fruit heals by the target's max HP (`8004d168`). The count in the save block (`800988d4` + ID) drops by 1 at `80108e18`.
- **Enemies don't use items.** The current item (`8011e258`) is written in one place only, `80108240`, in the player's item menu (`801081f8`). It takes the item under the menu cursor (`801156a0`), reads its RAP cost (+13) and checks the ✕ button (`80094ebc` & 0x20). The item effect has one caller (`80108030`). Enemy records (STG.DAT) carry no items, and items are one shared party bag. So changing item strength affects only the player.
- **Description slots:** each healing description has a 16-byte slot (`80014bbc` Recover Seed, `80014b9c` Healing Fruit, `80014b7c` Nut of Vigor), so "Restores 100 HP" fits where "Restores 50 HP" was. The item shop's info panel shows the description and "Cost" = the RAP byte.
