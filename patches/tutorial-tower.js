// Tutorial, Tower of Trial page: "rare seals that cannot be purchased from engravers" becomes "rare seals
// that engravers sell only at a high price" (seal-stock.js now sells them). See docs/notes/tutorial.md.
// Made by tools/tutorial/make_tower_text.py. TU/T4.CAT is a data file: addresses = offset + 0x80000000.

const runs = require("./data/tutorial-tower.json");

module.exports = {
  name: "tutorial-tower",
  file: "TU/T4.CAT",
  base: 0x80000000,
  ram: false,
  patches: runs.map((r, i) => ({
    addr: r.addr,
    why: `tutorial Tower of Trial run ${i + 1}/${runs.length}`,
    from: Buffer.from(r.from, "hex"),
    to: Buffer.from(r.to, "hex"),
  })),
};
