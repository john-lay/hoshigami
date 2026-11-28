// Goal 3, step 3a (part 2): leftover EXP carries over on level-up.
// See docs/notes/exp.md.
//
// 8003c778(unit, force) (SLUS_013.75) is the level-up check. Unit +0x2c = EXP (word),
// +0x56 = level (halfword). Without force it returns 0 unless EXP >= 100. At level 99 it
// stops. Otherwise level + 1 and EXP = 0: the leftover was lost.
// The rewrite keeps the same logic but sets EXP = max(EXP - 100, 0). The max() matters
// for forced level-ups (force = 1, from events), where EXP can be below 100.
// The level-99 path no longer rewrites the level to 99 (it can't be above 99 anyway).
//
// DEV: 8003d144(unit) is the rank-up check. Unit +0x30 = DEV (word), rank = byte
// unit+0x58+deity (deity = unit+0x64), at most 16. At DEV >= 100: rank + 1, DEV = 0.
// The rewrite keeps DEV - 100 (never negative: this check is never forced).

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);
const DONE = 0x8003cbbc; // the function's exit (returns v0)
const b = (from, to, op) => op | (((to - from - 4) >> 2) & 0xffff);

module.exports = {
  name: "exp-carryover",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: 0x8003c79c, why: "level-up: keep leftover EXP (EXP - 100, not 0)",
      from: word(
        0x14a00006, // bne  a1, zero, 8003c7b8  forced: skip the EXP test
        0xafb10014, // sw   s1, 20(sp)
        0x8e02002c, // lw   v0, 44(s0)          EXP
        0x00000000, // nop
        0x28420064, // slti v0, v0, 100
        0x14400102, // bne  v0, zero, DONE       not enough EXP
        0x00001021, // move v0, zero
        0x86020056, // lh   v0, 86(s0)
        0x96030056, // lhu  v1, 86(s0)
        0x28420063, // slti v0, v0, 99
        0x14400005, // bne  v0, zero, 8003c7dc
        0x02002021, // move a0, s0
        0x24020063, // li   v0, 99
        0xa6020056, // sh   v0, 86(s0)          level = 99
        0x0800f2ef, // j    DONE
        0x00001021, // move v0, zero
        0x24620001, // addiu v0, v1, 1
        0xa6020056, // sh   v0, 86(s0)          level + 1
        jal(0x8004d338),
        0xae00002c, // sw   zero, 44(s0)        EXP = 0
      ),
      to: word(
        0x8e08002c, // lw   t0, 44(s0)          EXP
        0xafb10014, // sw   s1, 20(sp)
        0x38a90001, // xori t1, a1, 1           1 = not forced
        0x29020064, // slti v0, t0, 100
        0x00491024, // and  v0, v0, t1
        b(0x8003c7b0, DONE, 0x14400000), // bne v0, zero, DONE   not forced and EXP < 100
        0x00001021, // move v0, zero
        0x96030056, // lhu  v1, 86(s0)          level
        0x2508ff9c, // addiu t0, t0, -100       leftover
        0x28620063, // slti v0, v1, 99
        b(0x8003c7c4, DONE, 0x10400000), // beq v0, zero, DONE   level 99: stop
        0x00001021, // move v0, zero
        0x24620001, // addiu v0, v1, 1
        0xa6020056, // sh   v0, 86(s0)          level + 1
        0x0100482a, // slt  t1, t0, zero        leftover < 0 (forced level-up)?
        0x2529ffff, // addiu t1, t1, -1         0 -> all ones, 1 -> 0
        0x01094024, // and  t0, t0, t1          max(leftover, 0)
        0x02002021, // move a0, s0
        jal(0x8004d338),
        0xae08002c, // sw   t0, 44(s0)          EXP = leftover
      ),
    },
    {
      addr: 0x8003d168, why: "DEV rank-up: keep leftover DEV (DEV - 100, not 0)",
      from: word(
        0x8ca20030, // lw   v0, 48(a1)          DEV
        0x00000000, // nop
        0x28420064, // slti v0, v0, 100
        0x1440000b, // bne  v0, zero, 8003d1a4   not enough: return 0
        0x24020001, // li   v0, 1
        0xaca00030, // sw   zero, 48(a1)        DEV = 0
      ),
      to: word(
        0x8ca80030, // lw   t0, 48(a1)          DEV
        0x24020001, // li   v0, 1               (8003d1a4 sets 0 itself)
        0x29090064, // slti t1, t0, 100
        0x1520000b, // bne  t1, zero, 8003d1a4   not enough: return 0
        0x2508ff9c, // addiu t0, t0, -100
        0xaca80030, // sw   t0, 48(a1)          DEV = leftover
      ),
    },
  ],
};
