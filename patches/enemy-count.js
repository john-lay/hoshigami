// Goal 7b: fewer enemies per story battle (about 2/3 kept). The enemy list in each stage ends at
// the first record with flags 0, so zeroing the flags of record K leaves the first K enemies;
// only plain soldiers at the end of the list are cut, never leaders or named characters.
// Data from tools/gen-enemy-count.js (settings KEEP and MIN_KEEP there). See docs/notes/enemies.md.
// STG.DAT is a data file: addresses = offset + 0x80000000.

const cuts = require("./data/enemy-count.json");
const w = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };

module.exports = {
  name: "enemy-count",
  file: "STG.DAT",
  base: 0x80000000,
  ram: false,
  patches: cuts.map((c) => ({
    addr: c.addr,
    why: `stage file ${c.file}: ${c.before} -> ${c.after} enemies`,
    from: w(c.from),
    to: w(0),
  })),
};
