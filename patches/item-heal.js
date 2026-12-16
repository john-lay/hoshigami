// Stronger healing items (user's request, 16 Dec 2026): Recover Seed, Healing Fruit and Nut of
// Vigor heal twice as much. Blessed Fruit already heals fully. See docs/notes/items.md.
// patches/item-rap.js halves their RAP cost and updates the descriptions.
//
// The item effect (80108bac, GAME.BIN) passes the heal amount as an immediate to 8010971c.
// Enemies don't use items, so this only helps the player.

const { word } = require("../tools/patchlib.js");

// SETTINGS
const HEAL_FACTOR = 2;

const li_a1 = (n) => 0x24050000 | n; // addiu a1, zero, n
const HEALS = [
  { addr: 0x80108c34, item: "Recover Seed", hp: 50 },
  { addr: 0x80108c48, item: "Healing Fruit", hp: 100 },
  { addr: 0x80108c5c, item: "Nut of Vigor", hp: 300 },
];

module.exports = {
  name: "item-heal",
  file: "GAME.BIN",
  base: 0x800da258,
  HEAL_FACTOR,
  HEALS,
  patches: HEALS.map(({ addr, item, hp }) => ({
    addr, why: `${item} heals ${hp * HEAL_FACTOR} HP (was ${hp})`,
    from: word(li_a1(hp)),
    to: word(li_a1(hp * HEAL_FACTOR)),
  })),
};
