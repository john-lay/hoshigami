// Goal 3, step 3e: a minimum for the EXP level-difference table.
// See docs/notes/exp.md ("The EXP formula").
//
// Base EXP comes from a 9-byte table at 80017738 (SLUS_013.75), indexed by
// attacker level - target level, clamped to -4..+4 (8003cc98 for attacks, and its twin
// 8003ced8 used by 8003ce08, which item and heal EXP uses):
//   -4: 100, -3: 80, -2: 60, -1: 40, 0: 20, +1: 10, +2: 8, +3: 6, +4: 4
// Characters above their target earned almost nothing. With enemies scaled to the party
// average (enemy-levels.js), stronger characters often are above their target.
// The patch raises every entry to at least EXP_MIN; the high end is unchanged.
// Decided 28 Nov 2026: minimum 10, i.e. never less than an even fight's half;
// with the x2 multiplier that is at least 20 per action, about 5 actions per level.

// SETTING
const EXP_MIN = 10; // lowest base EXP (original 4)

const ORIGINAL = [100, 80, 60, 40, 20, 10, 8, 6, 4];

module.exports = {
  name: "exp-table",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: 0x80017738, why: `EXP table: at least ${EXP_MIN} base EXP`,
      from: Buffer.from(ORIGINAL),
      to: Buffer.from(ORIGINAL.map((v) => Math.max(v, EXP_MIN))),
    },
  ],
};
