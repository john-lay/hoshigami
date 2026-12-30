// Goal 13: healing and cure items cost half as much, because restocking them ate most of the
// battle money. See docs/notes/money.md. Item records: 80010ef8 + 28 x ID (SLUS), +8 = price
// (32-bit word).

// SETTINGS
const PRICE_DIVISOR = 2;

const word = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const ITEMS = [
  [193, "Recover Seed", 500],
  [194, "Healing Fruit", 2000],
  [195, "Nut of Vigor", 5000],
  [196, "Blessed Fruit", 50000],
  [197, "Antidote", 2000],
  [198, "Eyedrop", 700],
  [199, "Unbind", 1000],
  [200, "Braven", 1000],
  [201, "Sedative", 2000],
  [202, "Awakener", 1500],
  [203, "Refeigm", 1500],
  [204, "Panacea", 20000],
];

module.exports = {
  name: "item-prices",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: ITEMS.map(([id, name, price]) => ({
    addr: 0x80010ef8 + 28 * id + 8,
    why: `${name} price ${price} -> ${Math.round(price / PRICE_DIVISOR)}`,
    from: word(price), to: word(Math.round(price / PRICE_DIVISOR)),
  })),
};
