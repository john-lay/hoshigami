// Goal 6: more money at the end of each battle.
// See docs/notes/money.md.
//
// At the end of a battle (GAME.BIN 8010cef4) the pot at 80094e80 (about 500 per kill) goes
// through 80114b6c, which multiplies it by a halfword factor and divides by 256 with
// `sra a0, a0, 8` at 80114bc4. A smaller shift multiplies the payout. The overflow guard
// before it and the 9,999,999 cap after it still apply.

const { word } = require("../tools/patchlib.js");

const MONEY_SHIFT = 1; // payout × 2^MONEY_SHIFT: 1 = ×2, 2 = ×4 (0 = original)

const sra_a0 = (sh) => (0x00042003 | (sh << 6)) >>> 0; // sra a0, a0, sh

module.exports = {
  name: "battle-money",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x80114bc4, why: `battle money ×${2 ** MONEY_SHIFT}`,
      from: word(sra_a0(8)),
      to: word(sra_a0(8 - MONEY_SHIFT)),
    },
  ],
};
