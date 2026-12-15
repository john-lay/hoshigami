// Dimmed text: lets a text record ask for a darker colour. Used by patches/seal-suggest.js
// (goal 8a) for the suggested seals. See docs/notes/coins.md ("Suggested seals").
//
// 80059920 (SLUS_013.75) draws a text record (s2 = the record, 20 bytes: +0 x, +2 y,
// +4 string, +12 length, +14 state, +16 palette flag, +18 layer). For Latin text it builds
// one sprite per letter and gives each the colour 117 (0x75) for red, green and blue
// (`li v0, 117` at 80059a0c). Record +16 is read only by the Japanese-text path, as a
// 0/1 palette flag, so Latin text never used it.
//
// The `li` now calls a 5-word function that returns 117 - (+16 >> 1): records with 0 or 1
// there still get 117, and a record with +16 = 2 * (117 - colour) gets that colour.
// The call's delay slot is the original next instruction (sb v1, 7(s0)), so nothing moves.
//
// The function sits in the last 6 words of coin-potential's cave (8003c394 + 30 words).

const { word } = require("../tools/patchlib.js");

const HOOK = 0x80059a0c;
const FN = 0x8003c394 + 30 * 4; // 8003c40c

const R = { zero: 0, at: 1, v0: 2, s2: 18, ra: 31 };
const I = (op, rs, rt, imm) => ((op << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xffff)) >>> 0;
const Rt = (fn, rs, rt, rd, sh = 0) => ((R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | (sh << 6) | fn) >>> 0;
const jal = (t) => ((3 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0;

const fn = [
  I(37, "s2", "v0", 16),        // lhu v0, 16(s2)
  I(9, "zero", "at", 117),      // addiu at, zero, 117
  Rt(2, "zero", "v0", "v0", 1), // srl v0, v0, 1
  Rt(8, "ra", "zero", "zero"),  // jr ra
  Rt(35, "at", "v0", "v0"),     // subu v0, at, v0
  0,                            // nop (spare)
];

// Value for record +16 that draws Latin text in `colour` (0-117).
const dimCode = (colour) => 2 * (117 - colour);

module.exports = {
  name: "text-dim",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  requires: ["coin-potential"],
  dimCode,
  patches: [
    {
      addr: HOOK, why: "Latin text colour: ask the dim function instead of a fixed 117",
      from: word(0x24020075), // li v0, 117
      to: word(jal(FN)),
    },
    {
      addr: FN, why: "dim function (spare words of coin-potential's cave): 117 - (record +16 >> 1)",
      from: word(0xae000054, 0x00001021, 0x8fbf0014, 0x8fb00010, 0x03e00008, 0x27bd0018),
      to: word(...fn),
    },
  ],
};
