// Goal 10c: say what the six "Aid" skills do. The game only said "Amu grants divine
// protection". See docs/notes/deities.md ("What Aid does").
//
// What they do (found 17 Dec 2026): in the level-up code (SLUS 8003c778, the part at
// 8003ca0c-8003cb48), each equipped Aid adds 1 more point to one stat on every level-up,
// on top of the usual random gain (8003d068: about 3 for a deity's best stat, 1-2 for the
// others), up to 999. Amu's Aid -> STR (unit +110), Ema's -> SPI (+112), Sonova's -> CON
// (+114), Gote's -> DEX (+116), Kashis' -> AGL (+118), Zeneth's -> LUK (+120). Nothing else
// checks them except the ritual checks for Elvilla and Vugtis.
//
// The descriptions are shared by the skill (temple, skill lists) and its Codex manual.
// SLUS data; each string has room for 31 characters.

const { str } = require("../tools/patchlib.js");

const ROOM = 32; // 31 characters + the terminator
const AIDS = [
  // [address, deity, original text, stat]
  [0x800138c8, "Amu", "Amu grants divine protection", "STR"],
  [0x8001389c, "Ema", "Ema grants divine protection", "SPI"],
  [0x8001386c, "Sonova", "Sonova grants divine protection", "CON"],
  [0x8001383c, "Zeneth", "Zeneth grants divine protection", "LUK"],
  [0x80013810, "Gote", "Gote grants divine protection", "DEX"],
  [0x800137e0, "Kashis", "Kashis grants divine protection", "AGL"],
];

module.exports = {
  name: "aid-describe",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: AIDS.map(([addr, deity, text, stat]) => ({
    addr, why: `${deity}'s Aid description: +1 ${stat} at every level-up`,
    from: str(text, ROOM),
    to: str(`+1 extra ${stat} at every level-up`, ROOM),
  })),
};
