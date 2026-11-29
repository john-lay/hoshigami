// Goal 4A: sell the rare seals, introduced in stages through the story (option 2, "staggered").
// See docs/notes/coins.md ("Seal shop stock" and "What sets the shop tier").
//
// SHOP.BIN 800f6d54 holds one 32-slot list of halfword item IDs per tier (64 bytes each).
// 800e5e60 copies the non-zero entries, in order, into the shop's list. The tier is global:
// the number of story flags 36-40 set (chapter 2, chapter 3 start, chapter 3 middle,
// chapter 4, chapter 6). Each list is rewritten here in item order, without gaps.
//
//   tier 2 (chapter 3 start):  + Ell Emblem, Tys Emblem (RNG / AOE +1)
//   tier 3 (chapter 3 middle): + the eight boost seals (Purity, Ell Crest, Harmony, Life,
//                                Night, Tys Crest, Domination, Death)
//   tier 4 (chapters 4-5):     + Halo
//   tier 5 (chapter 6):        same as tier 4, but the six level-1 seals (Fire, Earth, Force,
//                                Ice, Lightning, Wind) make room: 31 seals.
// Tiers 0 and 1 are unchanged. Prices are set by seal-prices.js.

const TABLE = 0x800f6d54;

const half32 = (ids) => {
  if (ids.length > 32) throw new Error(`${ids.length} seals don't fit in 32 slots`);
  const b = Buffer.alloc(64);
  ids.forEach((id, i) => b.writeUInt16LE(id, 2 * i));
  return b;
};
// The original lists (8 groups of 4 slots: Fire, Earth, Force, Ice, Lightning, Wind, Light, Dark).
const slots = (groups) => half32(groups.flatMap((g) => [...g, 0, 0, 0, 0].slice(0, 4)));

const ORIGINAL = {
  2: slots([[205, 210], [213, 218], [221, 226], [229, 234], [237, 242], [245, 250], [], [266]]),
  3: slots([[205, 210], [213, 218], [221, 226], [229, 234], [237, 242], [245, 250], [254], [266]]),
  4: slots([[205, 206, 210], [213, 214, 218], [221, 222, 226], [229, 230, 234], [237, 238, 242], [245, 246, 250], [254], [266]]),
  5: slots([[205, 206, 207, 210], [213, 214, 215, 218], [221, 222, 223, 226], [229, 230, 231, 234], [237, 238, 239, 242], [245, 246, 247, 250], [254], [266]]),
};

const EMBLEMS = [260, 268];                          // Ell Emblem, Tys Emblem
const BOOST = [255, 256, 257, 259, 263, 264, 265, 267];
const HALO = [258];

const elems = (lv) => [205, 213, 221, 229, 237, 245].flatMap((e) => lv.map((d) => e + d));
const sorted = (...lists) => [...new Set(lists.flat())].sort((a, b) => a - b);
// Element seals stay grouped by element; Light/Dark seals follow in item order.
const list = (elementLevels, lightDark) => half32([...elems(elementLevels), ...sorted(lightDark)]);

const NEW = {
  2: list([0, 5], [266, ...EMBLEMS]),
  3: list([0, 5], [254, 266, ...EMBLEMS, ...BOOST]),
  4: list([0, 1, 5], [254, 266, ...EMBLEMS, ...BOOST, ...HALO]),
  5: list([1, 2, 5], [254, 266, ...EMBLEMS, ...BOOST, ...HALO]),
};

module.exports = {
  name: "seal-stock",
  file: "SHOP.BIN",
  base: 0x800da258,
  requires: ["seal-prices"],
  patches: [2, 3, 4, 5].map((t) => ({
    addr: TABLE + 64 * t,
    why: `seal stock tier ${t}`,
    from: ORIGINAL[t],
    to: NEW[t],
  })),
};
