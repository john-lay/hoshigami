// Goal 6: more money at the end of each battle.
// See docs/notes/money.md.
//
// At the end of a battle (GAME.BIN 8010cef4) the pot at 80094e80 (about 500 per kill) goes
// through 80114b6c, which multiplies it by a halfword factor and divides by 256 with
// `sra a0, a0, 8` at 80114bc4. A smaller shift multiplies the payout. The overflow guard
// before it and the 9,999,999 cap after it still apply.
//
// Goal 12: story battles have fewer enemies, so each kill adds more to the pot (801137e0):
// 698 enemies x 570 is about what 796 x 500 paid before that change.

//
// Goal 13: the payout is divided by the battle's Step counter (8011da80, top right of the screen),
// so slow battles paid very little. Only the first STEP_CAP steps count now; the counter on screen
// is unchanged. The new code replaces a divide-by-zero check (the counter is at least 1 here).

const { word } = require("../tools/patchlib.js");

const MONEY_SHIFT = 1; // payout × 2^MONEY_SHIFT: 1 = ×2, 2 = ×4 (0 = original)

const KILL_MONEY = 570; // pot per kill; leaders give twice this (original 500 / 1000)

const STEP_CAP = 720; // steps after which the payout stops shrinking (about 8 rounds)

const li_s1 = (n) => (0x24110000 | n) >>> 0; // li s1, n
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
    {
      addr: 0x8011380c, why: `money per kill: ${KILL_MONEY}, leaders ${2 * KILL_MONEY}`,
      from: word(li_s1(500), li_s1(1000)),
      to: word(li_s1(KILL_MONEY), li_s1(2 * KILL_MONEY)),
    },
    {
      addr: 0x80114c30, why: `payout: at most ${STEP_CAP} steps count`,
      from: word(0x8cc2da80, 0x00000000, 0x0082001a, 0x00001812, 0x14400002, 0x00000000, 0x000001cd, 0x00602021),
      to: word(
        0x8cc2da80,            // lw   v0, -9600(a2)     steps
        0x00000000,            // nop
        0x28430000 | STEP_CAP, // slti v1, v0, STEP_CAP
        0x14600002,            // bne  v1, zero, D
        0x00000000,            // nop
        0x24020000 | STEP_CAP, // li   v0, STEP_CAP
        0x0082001a,            // D: div a0, v0
        0x00002012,            // mflo a0
      ),
    },
  ],
};
