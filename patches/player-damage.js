// Battle tuning: party members deal more damage with attacks (and counter-attacks).
// See docs/notes/damage.md.
//
// GAME.BIN 800ebd84(attacker, target, roll, flags) computes attack damage. It is used by the
// real hit (800ec278 / 800ec30c), the Attack / Cancel preview (8010101c, flag 4) and the
// enemy AI's target choice (800e436c), so the preview stays honest.
// Its tail (800ec098-800ec0e8, 21 words) is rewritten in the same space:
//   - target state check (8004dab0) halves the damage, now a plain `sra` (rounding differs
//     only for negative values, which the clamp turns into 1 either way, also after 800ef014);
//   - flag 0x10 still divides by 5 through 800ef014;
//   - NEW: if the attacker is on the player side (unit flags +24 & 0x10),
//     damage += damage >> DAMAGE_SHIFT;
//   - clamp to 1..9999 as before.

const { word } = require("../tools/patchlib.js");

// SETTING: player damage × (1 + 1/2^DAMAGE_SHIFT): 0 = ×2, 1 = ×1.5, 2 = ×1.25
const DAMAGE_SHIFT = 1;

const START = 0x800ec098;
const EXIT = 0x800ec0ec;
const b = (op, from, to) => (op | (((to - from - 4) >> 2) & 0xffff)) >>> 0;
const at = (i) => START + 4 * i;

const code = [
  0x0c0136ac,                     // 0  jal  8004dab0          target state
  0x02a02021,                     // 1  move a0, s5
  0x24030001,                     // 2  li   v1, 1
  b(0x14430000, at(3), at(6)),    // 3  bne  v0, v1, L1
  0x8e880018,                     // 4  lw   t0, 24(s4)        (delay) attacker flags
  0x00118843,                     // 5  sra  s1, s1, 1         halve
  0x32e20010,                     // 6  L1: andi v0, s7, 0x10
  b(0x10400000, at(7), at(12)),   // 7  beq  v0, zero, L2
  0x31080010,                     // 8  andi t0, t0, 0x10      (delay) player side?
  0x0c03bc05,                     // 9  jal  800ef014          /5, at least 1
  0x02202021,                     // 10 move a0, s1
  0x00408821,                     // 11 move s1, v0
  b(0x11000000, at(12), at(15)),  // 12 L2: beq t0, zero, L3
  (0x00111843 | (DAMAGE_SHIFT << 6)) >>> 0, // 13 sra v1, s1, DAMAGE_SHIFT (delay)
  0x02238821,                     // 14 addu s1, s1, v1        player bonus
  b(0x1e200000, at(15), at(18)),  // 15 L3: bgtz s1, L4
  0x2a222710,                     // 16 slti v0, s1, 10000     (delay)
  0x24110001,                     // 17 li   s1, 1
  b(0x14400000, at(18), EXIT),    // 18 L4: bne v0, zero, EXIT
  0x00000000,                     // 19 nop
  0x2411270f,                     // 20 li   s1, 9999
];

module.exports = {
  name: "player-damage",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: START, why: `player attack damage ×${1 + 1 / 2 ** DAMAGE_SHIFT}`,
      from: word(
        0x0c0136ac, 0x02a02021, 0x24030001, 0x14430005, 0x32e20010, 0x001117c2, 0x02221021,
        0x00028843, 0x32e20010, 0x10400004, 0x00000000, 0x0c03bc05, 0x02202021, 0x00408821,
        0x1e200003, 0x2a222710, 0x0803b03b, 0x24110001, 0x14400002, 0x00000000, 0x2411270f,
      ),
      to: word(...code),
    },
  ],
};
