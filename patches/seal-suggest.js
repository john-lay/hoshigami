// Goal 8a: suggested seals on the engrave screen. In "2 seals" mode, once an elemental coin
// is picked, each empty Seal slot shows (dimmed) a seal of the level-up pair: the plain
// level-1 seals of the other two elements in the coin's triangle (Fire / Wind / Earth,
// Ice / Force / Lightning). A chosen seal replaces the suggestion; if the first slot holds
// one of the pair, the second slot suggests the other. See docs/notes/coins.md
// ("Suggested seals").
//
// 800e9ea0 (SHOP.BIN) draws the engrave panel every frame. a0 = s3 = the shop struct
// (800fb588): +200 the coin (-1 = none yet), +208 / +212 the two seals (list index; -1 =
// empty, -2 in the second = "1 seal" mode), +192 / +196 the text record handles of the two
// seal names, +20 the layer. s4 = 800cefb0, the text records (20 bytes each). s1 = the
// coin's record (+1 element, +2 level - 1) once a coin is picked. A seal name is drawn at
// x 182, y 151 / 189 (VRAM 987, 388 / 400) through 8005a0f0(record, redraw).
//
// An empty first slot branched (800ea1ac) straight to the second slot's code (800ea30c);
// an empty second slot (-1) branched (800ea3e8) to the end (800ea4e0). Both branches now
// go to the cave, which draws the suggestion and jumps on to where the branch went.
// Text is dimmed through record +16 (patches/text-dim.js).
//
// The cave is 800f2584, an 87-word function that nothing calls or points to (SHOP.BIN,
// MAP.BIN, SLUS; the previous function ends right before it), and that never ran while
// buying, selling and engraving (execution breakpoint, 15 Dec 2026).

const { word } = require("../tools/patchlib.js");
const { dimCode } = require("./text-dim.js");

// SETTINGS
const DIM = 0x50; // colour of the suggested names (normal text is 0x75)

const CAVE = 0x800f2584, CAVE_WORDS = 87;
const BR_SLOT1 = 0x800ea1ac, BR_SLOT2 = 0x800ea3e8;
const AFTER_SLOT1 = 0x800ea30c, AFTER_SLOT2 = 0x800ea4e0;
const DRAW_TEXT = 0x8005a0f0;
const SEAL_NAMES = 0x80095ea8; // name pointer of each seal in the shown list

// Names of the plain level-1 seals (item records 205 + 8 * element, +4 = name; SLUS data).
const NAME = { Fire: 0x800949e0, Earth: 0x800949b0, Force: 0x80094980, Ice: 0x80094960,
  Lightning: 0x80014a20, Wind: 0x8009491c };
// Coin element codes 0-5: the two seals that level it up (in seal-shop order).
const PAIR = [
  ["Ice", "Lightning"], // 0 Force
  ["Earth", "Wind"],    // 1 Fire
  ["Fire", "Wind"],     // 2 Earth
  ["Force", "Lightning"], // 3 Ice
  ["Force", "Ice"],     // 4 Lightning
  ["Fire", "Earth"],    // 5 Wind
];

// --- tiny MIPS encoder (as in turn-bar-sides.js) ---
const R = { zero: 0, at: 1, v0: 2, v1: 3, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11,
  t4: 12, t5: 13, s0: 16, s1: 17, s3: 19, s4: 20, sp: 29, ra: 31 };
const I = (op, rs, rt, imm) => ((op << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xffff)) >>> 0;
const Rt = (fn, rs, rt, rd, sh = 0) => ((R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | (sh << 6) | fn) >>> 0;
const A = {
  addiu: (rt, rs, imm) => I(9, rs, rt, imm),
  sltiu: (rt, rs, imm) => I(11, rs, rt, imm),
  andi: (rt, rs, imm) => I(12, rs, rt, imm),
  ori: (rt, rs, imm) => I(13, rs, rt, imm),
  lui: (rt, imm) => I(15, "zero", rt, imm),
  lw: (rt, off, rs) => I(35, rs, rt, off),
  lbu: (rt, off, rs) => I(36, rs, rt, off),
  lhu: (rt, off, rs) => I(37, rs, rt, off),
  sh: (rt, off, rs) => I(41, rs, rt, off),
  sw: (rt, off, rs) => I(43, rs, rt, off),
  addu: (rd, rs, rt) => Rt(33, rs, rt, rd),
  subu: (rd, rs, rt) => Rt(35, rs, rt, rd),
  xor: (rd, rs, rt) => Rt(38, rs, rt, rd),
  sltu: (rd, rs, rt) => Rt(43, rs, rt, rd),
  sll: (rd, rt, sh) => Rt(0, "zero", rt, rd, sh),
  jr: (rs) => Rt(8, rs, "zero", "zero"),
  jal: (t) => ((3 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
  nop: () => 0,
};
const move = (rd, rs) => A.addu(rd, rs, "zero");
const br = (op, rs, rt, label) => (pc, L) => I(op, rs, rt, (L[label] - pc - 4) >> 2);
const beq = (rs, rt, l) => br(4, rs, rt, l);
const bne = (rs, rt, l) => br(5, rs, rt, l);
const bltz = (rs, l) => (pc, L) => I(1, rs, "zero", (L[l] - pc - 4) >> 2);
const hi = (a) => ((a + 0x8000) >>> 16) & 0xffff, lo = (a) => a & 0xffff;
function assemble(start, lines) {
  const labels = {};
  let pc = start;
  for (const l of lines) { if (typeof l === "string") labels[l] = pc; else pc += 4; }
  const out = [];
  pc = start;
  for (const l of lines) {
    if (typeof l === "string") continue;
    out.push((typeof l === "function" ? l(pc, labels) : l) >>> 0);
    pc += 4;
  }
  return { out, labels };
}

// Label addresses depend only on instruction counts, so a first pass finds TABLE.
const program = (TABLE) => [
  "S1",                                 // first slot empty
  A.lw("v0", 212, "s3"),
  A.addiu("at", "zero", -2),
  beq("v0", "at", "back1"),             // "1 seal" mode: nothing
  A.addiu("t0", "zero", 0),             // slot 0
  A.lui("t1", hi(AFTER_SLOT1)),
  beq("zero", "zero", "common"),
  A.addiu("t1", "t1", lo(AFTER_SLOT1)),
  "back1",
  A.lui("t1", hi(AFTER_SLOT1)),
  A.addiu("t1", "t1", lo(AFTER_SLOT1)),
  A.jr("t1"),
  A.nop(),

  "S2",                                 // second slot empty (-1)
  A.addiu("t0", "zero", 1),             // slot 1
  A.lui("t1", hi(AFTER_SLOT2)),
  A.addiu("t1", "t1", lo(AFTER_SLOT2)),

  "common",                             // t0 = slot, t1 = where to go on
  A.lw("v0", 200, "s3"),                // coin picked?
  A.nop(),
  bltz("v0", "out"),
  A.nop(),
  A.lbu("v1", 1, "s1"),                 // element
  A.lbu("a2", 2, "s1"),                 // level - 1
  A.sltiu("at", "v1", 6),
  beq("at", "zero", "out"),             // not an elemental coin
  A.sltiu("at", "a2", 4),
  beq("at", "zero", "out"),             // level 5: nothing above it
  A.sll("v1", "v1", 3),
  A.lui("a0", hi(TABLE)),
  A.addu("a0", "a0", "v1"),
  A.lw("a2", lo(TABLE), "a0"),          // seal A's name
  A.lw("a3", lo(TABLE + 4), "a0"),      // seal B's name
  beq("t0", "zero", "have"),
  move("a1", "a2"),                     // first slot: A
  A.lw("v0", 208, "s3"),                // second slot: B, or A if the first holds B
  A.lui("at", hi(SEAL_NAMES)),
  A.sll("v0", "v0", 2),
  A.addu("at", "at", "v0"),
  A.lw("v0", lo(SEAL_NAMES), "at"),
  move("a1", "a3"),
  bne("v0", "a3", "have"),
  A.nop(),
  move("a1", "a2"),

  "have",                               // a1 = name to show
  A.sll("t2", "t0", 2),
  A.addu("t2", "t2", "s3"),
  A.lw("v0", 192, "t2"),                // this slot's text record
  A.subu("t4", "zero", "t0"),           // 0 or -1
  A.sll("a0", "v0", 2),
  A.addu("a0", "a0", "v0"),
  A.sll("a0", "a0", 2),
  A.addu("a0", "a0", "s4"),
  A.lw("t3", 4, "a0"),                  // the string it showed last
  A.addiu("v1", "zero", 182),
  A.sh("v1", 0, "a0"),                  // x
  A.andi("t5", "t4", 38),
  A.addiu("v1", "t5", 151),
  A.sh("v1", 2, "a0"),                  // y: 151 or 189
  A.sw("a1", 4, "a0"),                  // string
  A.addiu("v1", "zero", 987),
  A.sh("v1", 8, "a0"),
  A.andi("t5", "t4", 12),
  A.addiu("v1", "t5", 388),
  A.sh("v1", 10, "a0"),                 // VRAM y: 388 or 400
  A.addiu("v1", "zero", dimCode(DIM)),
  A.sh("v1", 16, "a0"),                 // dimmed (text-dim.js)
  A.lhu("v1", 20, "s3"),
  A.xor("t3", "t3", "a1"),
  A.sh("v1", 18, "a0"),                 // layer
  A.sltu("a1", "zero", "t3"),           // redraw if the string changed
  A.jal(DRAW_TEXT),
  move("s0", "t1"),                     // s0 is free here; keeps t1 across the call
  A.jr("s0"),
  A.nop(),

  "out",
  A.jr("t1"),
  A.nop(),
  "TABLE",
];

let pass = assemble(CAVE, program(CAVE));
const TABLE = pass.labels.TABLE;
pass = assemble(CAVE, program(TABLE));
const table = PAIR.flatMap(([a, b]) => [NAME[a], NAME[b]]);
const code = [...pass.out, ...table];
if (code.length > CAVE_WORDS) throw new Error(`cave overflow: ${code.length} words`);
const L = pass.labels;

const branchTo = (op, rs, rt, from, to) => I(op, rs, rt, (to - from - 4) >> 2);
const fs = require("fs");
const orig = (() => {
  // The cave's original words, for the build's check (read from the extracted SHOP.BIN).
  const p = require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN");
  const b = fs.readFileSync(p);
  return word(...Array.from({ length: code.length }, (_, i) => b.readUInt32LE(CAVE - 0x800da258 + 4 * i)));
})();

module.exports = {
  name: "seal-suggest",
  file: "SHOP.BIN",
  base: 0x800da258,
  requires: ["text-dim"],
  patches: [
    {
      addr: BR_SLOT1, why: "engrave panel: empty first seal slot goes through the cave",
      from: word(0x04a00057), // bltz a1, 800ea30c
      to: word(branchTo(1, "a1", "zero", BR_SLOT1, L.S1)),
    },
    {
      addr: BR_SLOT2, why: "engrave panel: empty second seal slot goes through the cave",
      from: word(0x14a2003d), // bne a1, v0, 800ea4e0
      to: word(branchTo(5, "a1", "v0", BR_SLOT2, L.S2)),
    },
    {
      addr: CAVE, why: "cave (unused function): draw the suggested seal, dimmed",
      from: orig,
      to: word(...code),
    },
  ],
};
