// Goals 7b and 12: fewer enemies per story battle, keeping each battle's mix of units.
// The enemy list in each stage ends at the first record with flags 0. The records to keep move
// up, in order, over the removed ones, and the record after the last gets flags 0. A record
// carries its unit's map position, gear, coins and AI, so a moved soldier is unchanged; story
// scripts name units by character id, not by place in the list.
// Which enemies stay: tools/gen-enemy-count.js (settings KEEP, MAX_KEEP, MIN_KEEP there).
// See docs/notes/enemies.md. STG.DAT is a data file: addresses = offset + 0x80000000.

const { stage, stg } = require("../tools/stg-enemies.js");
const battles = require("./data/enemy-count.json");
const REC = 0x98, FLAGS = 24;

module.exports = {
  name: "enemy-count",
  file: "STG.DAT",
  base: 0x80000000,
  ram: false,
  patches: battles.flatMap(({ file, before, keep }) => {
    const { units } = stage(file);
    if (units.length !== before) throw new Error(`stage ${file}: ${units.length} enemies, expected ${before}`);
    const rec = (i) => stg.subarray(units[i].addr, units[i].addr + REC);
    const moves = keep.flatMap((from, to) => (from === to ? [] : [{
      addr: 0x80000000 + units[to].addr, why: `stage file ${file}: enemy ${from} moves to place ${to}`,
      from: rec(to), to: rec(from),
    }]));
    const end = units[keep.length].addr + FLAGS;
    return [...moves, {
      addr: 0x80000000 + end, why: `stage file ${file}: ${before} -> ${keep.length} enemies`,
      from: stg.subarray(end, end + 4), to: Buffer.alloc(4),
    }];
  }),
};
