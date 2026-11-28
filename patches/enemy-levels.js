// Goal 3, step 3d: enemies scale to the party's AVERAGE level, and none above average + 2.
// See docs/notes/exp.md ("Enemy levels").
//
// 80043f58 (SLUS_013.75) sets up a battle. In the original, its loop at 8004401c:
//   - finds the HIGHEST level among player units (flag 0x10, not 0x1000) in the whole
//     roster, and the LOWEST level among enemies;
//   - delta = highest - lowest, capped by the battle's own limit (halfword +16 of the
//     battle data *(80094e78); 0 on Tower floors, so Tower enemies never scale);
//   - gives every enemy delta forced level-ups (8003c778(unit, 1)), so they keep their spread.
// The rewrite (same 65 words):
//   - average = the mean level of the same player units;
//   - delta = (average - ENEMY_MARGIN) - lowest enemy level, capped as before;
//   - each enemy gets min(delta, average + BOSS_MARGIN - its level) level-ups, so no
//     enemy (bosses included) is raised above average + BOSS_MARGIN. An enemy whose base
//     level is already higher keeps it (levels can only go up).
// The ceiling is kept at 36(sp), the unused padding word of 80043f58's 40-byte frame,
// because the level-up calls clobber the temporary registers.

// SETTINGS
const ENEMY_MARGIN = 0; // ordinary enemies at average - this (0 or 1)
const BOSS_MARGIN = 2;  // no enemy raised above average + this

const { word } = require("../tools/patchlib.js");

const START = 0x8004401c;
const EXIT = 0x80044120; // li s1, 1: the original's next step (heal everyone)
const LEVEL_UP = 0x8003c778;

// A tiny assembler: lines are [label] or [word] or [fn(addr) -> word].
function assemble(lines) {
  const labels = {};
  let pc = START;
  for (const l of lines) { if (typeof l === "string") labels[l] = pc; else pc += 4; }
  labels.EXIT = EXIT;
  const out = [];
  pc = START;
  for (const l of lines) {
    if (typeof l === "string") continue;
    out.push(typeof l === "function" ? l(pc, labels) >>> 0 : l >>> 0);
    pc += 4;
  }
  return out;
}
const br = (op, label) => (pc, L) => op | (((L[label] - pc - 4) >> 2) & 0xffff);
const imm = (v) => v & 0xffff;

const code = assemble([
  0x24050064, //            li   a1, 100            lowest enemy level so far
  0x3c028009, //            lui  v0, 0x8009
  0x244475d0, //            addiu a0, v0, 0x75d0    roster
  0x3c028011, //            lui  v0, 0x8011
  0x3c018009, //            lui  at, 0x8009
  0xac204e80, //            sw   zero, 0x4e80(at)   (as before)
  0xa4405af4, //            sh   zero, 0x5af4(v0)   (as before)
  0x00005021, //            move t2, zero           sum of party levels
  0x00005821, //            move t3, zero           party count
  "L1",
  0x8c830018, //            lw   v1, 24(a0)         flags (s2 = 31 from the prologue)
  0x84880056, //            lh   t0, 86(a0)         level
  0x30621011, //            andi v0, v1, 0x1011
  0x38420011, //            xori v0, v0, 0x11       0 = in use, player side, not 0x1000
  br(0x14400000, "E1"), //  bne  v0, zero, E1
  0x30620011, //            andi v0, v1, 0x11       (delay, for E1)
  0x01485021, //            addu t2, t2, t0
  br(0x10000000, "N1"), //  b    N1
  0x256b0001, //            addiu t3, t3, 1
  "E1",
  0x38420001, //            xori v0, v0, 1          0 = in use, enemy
  br(0x14400000, "N1"), //  bne  v0, zero, N1
  0x0105102a, //            slt  v0, t0, a1         (delay)
  br(0x10400000, "N1"), //  beq  v0, zero, N1
  0x00000000, //            nop
  0x01002821, //            move a1, t0             new lowest
  "N1",
  0x2652ffff, //            addiu s2, s2, -1
  br(0x0641ffff & 0xffff0000, "L1"), // bgez s2, L1
  0x24840098, //            addiu a0, a0, 0x98
  br(0x11600000, "EXIT"), // beq  t3, zero, EXIT     no party
  0x014b001b, //            divu t2, t3             (delay; harmless when skipped)
  0x00005012, //            mflo t2                 average
  0x25530000 | imm(-ENEMY_MARGIN), // addiu s3, t2, -ENEMY_MARGIN
  0x02659823, //            subu s3, s3, a1         delta
  br(0x1a600000, "EXIT"), // blez s3, EXIT
  0x254a0000 | imm(BOSS_MARGIN), // addiu t2, t2, BOSS_MARGIN   (delay) ceiling
  0xafaa0024, //            sw   t2, 36(sp)
  0x3c028009, //            lui  v0, 0x8009
  0x8c424e78, //            lw   v0, 0x4e78(v0)     battle data
  0x3c038009, //            lui  v1, 0x8009
  0x84420010, //            lh   v0, 16(v0)         this battle's cap
  0x2412001f, //            li   s2, 31
  0x0053402a, //            slt  t0, v0, s3
  br(0x11000000, "L2"), //  beq  t0, zero, L2
  0x247175d0, //            addiu s1, v1, 0x75d0    (delay) roster
  0x00409821, //            move s3, v0             delta = cap
  "L2",
  0x8fb00024, //            lw   s0, 36(sp)         ceiling
  0x8e230018, //            lw   v1, 24(s1)         flags
  0x86280056, //            lh   t0, 86(s1)         level
  0x30630011, //            andi v1, v1, 0x11
  0x38630001, //            xori v1, v1, 1          0 = in use, enemy
  br(0x14600000, "N2"), //  bne  v1, zero, N2
  0x02088023, //            subu s0, s0, t0         (delay) room below the ceiling
  0x0270102a, //            slt  v0, s3, s0
  br(0x10400000, "X"), //   beq  v0, zero, X
  0x00000000, //            nop
  0x02608021, //            move s0, s3             level-ups = min(delta, room)
  "X",
  br(0x1a000000, "N2"), //  blez s0, N2
  0x02202021, //            move a0, s1
  "LU",
  0x0c000000 | ((LEVEL_UP >>> 2) & 0x03ffffff), // jal 8003c778
  0x24050001, //            li   a1, 1              forced level-up
  0x2610ffff, //            addiu s0, s0, -1
  br(0x1e000000, "LU"), //  bgtz s0, LU
  0x02202021, //            move a0, s1
  "N2",
  0x2652ffff, //            addiu s2, s2, -1
  br(0x06410000, "L2"), //  bgez s2, L2
  0x26310098, //            addiu s1, s1, 0x98
]);

module.exports = {
  name: "enemy-levels",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: START, why: "enemies scale to the party average, none above average + 2",
      from: word(
        0x24050064, 0x3c028009, 0x244475d0, 0x3c028011, 0x3c018009, 0xac204e80, 0xa4405af4, 0x8c830018,
        0x00000000, 0x30620001, 0x10400012, 0x30620010, 0x1040000a, 0x30621000, 0x1440000e, 0x00000000,
        0x84830056, 0x00000000, 0x0263102a, 0x10400009, 0x00000000, 0x08011024, 0x00609821, 0x84830056,
        0x00000000, 0x0065102a, 0x10400002, 0x00000000, 0x00602821, 0x2652ffff, 0x0641ffe8, 0x24840098,
        0x02659823, 0x1a600020, 0x24110001, 0x3c028009, 0x8c424e78, 0x00000000, 0x84420010, 0x00000000,
        0x0053182a, 0x10600002, 0x00000000, 0x00409821, 0x3c028009, 0x245175d0, 0x2412001f, 0x8e230018,
        0x00000000, 0x30620001, 0x1040000b, 0x30620010, 0x14400009, 0x00000000, 0x1a600007, 0x02202021,
        0x02608021, 0x0c00f1de, 0x24050001, 0x2610ffff, 0x1600fffc, 0x02202021, 0x2652ffff, 0x0641ffef,
        0x26310098,
      ),
      to: word(...code),
    },
  ],
};
