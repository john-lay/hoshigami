// Goal 3, step 3a (part 1): battle EXP multiplier.
// See docs/notes/exp.md.
//
// Every battle EXP award goes through the unit's battle object (unit +0 points to it):
// the formula that made the award (attack, CF, item...) stores it at object+100, capped
// at 100. Then, in GAME.BIN:
//   800f6544  the pop-up task: if the amount > 0, it is set to 0 at level 99, and the
//             "N Exp" text is made from it (801135e4(object, amount, 2)).
//   800f709c  the award task: unit EXP (+0x2c) += amount, then the level-up check.
// The patch multiplies the amount in the pop-up task and stores it back, so the pop-up
// and the EXP actually added agree, and every source is covered.
//
// SETTING: EXP_SHIFT. 0 = x1 (original), 1 = x2, 2 = x4.

const EXP_SHIFT = 1;

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);

module.exports = {
  name: "exp-multiplier",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x800f6548, why: `battle EXP award x${1 << EXP_SHIFT}, before the pop-up text is made`,
      from: word(
        0x00000000, // nop                     (after lw v0, 100(s2): amount)
        0x184000b7, // blez v0, 800f682c        no EXP
        0x2e620022, // sltiu v0, s3, 34
        0x86220056, // lh   v0, 86(s1)          level
        0x00000000, // nop
        0x28420063, // slti v0, v0, 99
        0x14400002, // bne  v0, zero, 800f656c
        0x02402021, // move a0, s2
        0xae400064, // sw   zero, 100(s2)       level 99: no EXP
        0x8e450064, // lw   a1, 100(s2)
        jal(0x801135e4), //                     make the "N Exp" text
        0x24060002, // li   a2, 2
      ),
      to: word(
        0x86280056, // lh   t0, 86(s1)          level
        0x184000b7, // blez v0, 800f682c        no EXP
        0x2e620022, // sltiu v0, s3, 34         (as before)
        0x8e450064, // lw   a1, 100(s2)         amount
        0x29080063, // slti t0, t0, 99
        0x00052800 | (EXP_SHIFT << 6), // sll a1, a1, EXP_SHIFT
        0x15000002, // bne  t0, zero, 800f656c
        0x02402021, // move a0, s2
        0x00002821, // move a1, zero            level 99: no EXP
        0xae450064, // sw   a1, 100(s2)         store it back: the award task adds this
        jal(0x801135e4), //                     make the "N Exp" text
        0x24060002, // li   a2, 2
      ),
    },
  ],
};
