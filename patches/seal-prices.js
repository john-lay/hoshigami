// Goals 4A and 13 (halved 30 Dec 2026): real prices for the rare seals that seal-stock.js puts on sale.
// See docs/notes/coins.md ("Seal shop stock" and "What sets the shop tier").
//
// The item master table is in SLUS_013.75 at 80010efc, 28 bytes per item, price = 32-bit word
// at +4. Seals that were never sold mostly have the placeholder price 10. Item IDs are the
// seal's index in the table (Fire = 205 … Tys Emblem = 268).

const ITEMS = 0x80010efc;
const priceAddr = (id) => ITEMS + id * 28 + 4;
const word = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };

// [id, name, original price, new price]
const PRICES = [
  [260, "Ell Emblem", 88000, 3000],  // RNG +1 on any coin
  [268, "Tys Emblem", 199998, 3000],   // AOE +1 on any coin
  [255, "Purity", 10, 4000],         // boost seals: with the matching basic seal,
  [256, "Ell Crest", 10, 4000],      // MCP +10, CPC -5, RC -5, RNG +1, AOE +1, POT +10
  [257, "Harmony", 10, 4000],
  [259, "Life", 4600, 4000],
  [263, "Night", 10, 4000],
  [264, "Tys Crest", 10, 4000],
  [265, "Domination", 10, 4000],
  [267, "Death", 4800, 4000],
  [258, "Halo", 10, 5000],          // instant level-up
];

module.exports = {
  name: "seal-prices",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: PRICES.map(([id, name, from, to]) => ({
    addr: priceAddr(id),
    why: `${name} price ${from} -> ${to}`,
    from: word(from),
    to: word(to),
  })),
};
