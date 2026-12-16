// Healing and cure items cost half the RAP (user's request, 16 Dec 2026), and their descriptions show
// the new heal amounts from patches/item-heal.js. See docs/notes/items.md.
//
// Item records (80010ef8 + 28 x ID, SLUS): +13 is the RAP cost (one byte), +24 points at the
// description. Each description string has a 16-byte slot, so "Restores 100 HP" fits where
// "Restores 50 HP" was. The cure items (Antidote ... Panacea) cost half the RAP too.

const { str } = require("../tools/patchlib.js");
const { HEAL_FACTOR, HEALS } = require("./item-heal.js");

// SETTINGS
const RAP_DIVISOR = 2;

const record = (id) => 0x80010ef8 + 28 * id;
const ITEMS = [
  { id: 193, name: "Recover Seed", rap: 40, desc: 0x80014bbc },
  { id: 194, name: "Healing Fruit", rap: 40, desc: 0x80014b9c },
  { id: 195, name: "Nut of Vigor", rap: 60, desc: 0x80014b7c },
  { id: 196, name: "Blessed Fruit", rap: 80 },
  // Cure items, halved too for consistency (user, 16 Dec 2026).
  { id: 197, name: "Antidote", rap: 60 },
  { id: 198, name: "Eyedrop", rap: 40 },
  { id: 199, name: "Unbind", rap: 40 },
  { id: 200, name: "Braven", rap: 40 },
  { id: 201, name: "Sedative", rap: 40 },
  { id: 202, name: "Awakener", rap: 60 },
  { id: 203, name: "Refeigm", rap: 60 },
  { id: 204, name: "Panacea", rap: 80 },
];

const patches = [];
for (const it of ITEMS) {
  patches.push({
    addr: record(it.id) + 13, why: `${it.name} RAP cost ${it.rap / RAP_DIVISOR} (was ${it.rap})`,
    from: Buffer.from([it.rap]), to: Buffer.from([it.rap / RAP_DIVISOR]),
  });
  const heal = HEALS.find((h) => h.item === it.name);
  if (heal) patches.push({
    addr: it.desc, why: `${it.name} description`,
    from: str(`Restores ${heal.hp} HP`, 16), to: str(`Restores ${heal.hp * HEAL_FACTOR} HP`, 16),
  });
}

module.exports = {
  name: "item-rap",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  requires: ["item-heal"],
  patches,
};
