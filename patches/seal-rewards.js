// Goal 4A, part 2: seven rare seals as story-battle rewards in chapters 2-3, each about a chapter
// before the shops sell it (seal-stock.js). The seal fills the empty second bonus slot of the battle
// (shown on the victory screen), so no existing reward is removed. See docs/notes/coins.md
// ("Seal rewards from story battles"). Data from tools/gen-seal-rewards.js.
// STG.DAT is a data file: addresses = offset + 0x80000000.

const rewards = require("./data/seal-rewards.json");
const half = (n) => { const b = Buffer.alloc(2); b.writeInt16LE(n); return b; };

module.exports = {
  name: "seal-rewards",
  file: "STG.DAT",
  base: 0x80000000,
  ram: false,
  requires: ["seal-stock"],
  patches: rewards.map((r) => ({
    addr: r.addr,
    why: `${r.battle} (ch. ${r.chapter}, file ${r.file}): + ${r.sealName}`,
    from: half(-1),
    to: half(r.seal),
  })),
};
