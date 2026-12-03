// Battle readability: the turn order bar shows enemies with a red tint, allies as before.
// See docs/notes/battle-menus.md ("Turn order bar").
//
// The bar (GAME.BIN 800e8xxx, 8 icon entries of 28 bytes at 80116348, +12 = roster slot) draws
// each portrait through SLUS 8002734c, whose only caller is the bar (800eac0c). That routine
// copies the unit's map-object colour (object +88/+89/+90, normally 80 80 80) into the
// primitive's RGB at +4/+5/+6. The rewrite (same 17 words, 80027464-800274a4) reads the unit's
// roster record (object +40) and, if it is not on the player side (flags +24 & 0x10), shifts
// green and blue right by TINT_SHIFT, so the icon is tinted red. Blue now copies green
// (they are equal in normal play).

const { word } = require("../tools/patchlib.js");

const TINT_SHIFT = 1; // enemy green/blue = 0x80 >> TINT_SHIFT (1 = strong red, 2 = stronger)

const START = 0x80027464;
const code = [
  0x8ea90028,                          //  0 lw   t1, 40(s5)     roster unit
  0x92a20058,                          //  1 lbu  v0, 88(s5)     R
  0x92a30059,                          //  2 lbu  v1, 89(s5)     G
  0x8d290018,                          //  3 lw   t1, 24(t1)     flags
  0xa2020004,                          //  4 sb   v0, 4(s0)      R
  0x92220000,                          //  5 lbu  v0, 0(s1)      (moved from below)
  0x31290010,                          //  6 andi t1, t1, 0x10   player side?
  0x15200002,                          //  7 bne  t1, zero, +2   -> 10
  0xa202000c,                          //  8 sb   v0, 12(s0)     (delay; moved from below)
  (0x00031802 | (TINT_SHIFT << 6)) >>> 0, // 9 srl v1, v1, TINT_SHIFT   enemy: less green/blue
  0xa2030005,                          // 10 sb   v1, 5(s0)      G
  0xa2030006,                          // 11 sb   v1, 6(s0)      B
  0x92220001,                          // 12 lbu  v0, 1(s1)      (as before)
  0x9243000a,                          // 13 lbu  v1, 10(s2)
  0x00000000,                          // 14 nop
  0x00431021,                          // 15 addu v0, v0, v1
  0xa202000d,                          // 16 sb   v0, 13(s0)
];

module.exports = {
  name: "turn-bar-sides",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: START, why: "turn order bar: enemy portraits tinted red",
      from: word(
        0x92a20058, 0x00000000, 0xa2020004, 0x92a30059, 0x00000000, 0xa2030005, 0x92a2005a, 0x00000000,
        0xa2020006, 0x92230000, 0x00000000, 0xa203000c, 0x92220001, 0x9243000a, 0x00000000, 0x00431021,
        0xa202000d,
      ),
      to: word(...code),
    },
  ],
};
