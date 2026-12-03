// Battle readability: in the turn order bar, a thin coloured line under each portrait shows its
// side: blue for the party, red for enemies. See docs/notes/battle-menus.md ("Turn order bar").
//
// The bar (GAME.BIN) keeps 8 icon entries of 28 bytes at 80116348 (+12 roster slot, +20/+22 x, y)
// and draws each through SLUS 8002734c (call at 800eac0c, its only caller), which links the
// portrait's primitives into ordering-table slot 64 (5th argument).
// The call now goes to CAVE, an unused GAME.BIN function (800f84c4, 84 words, never called or
// pointed to), which draws the portrait as before and then adds one flat rectangle (a TILE
// primitive, from the same allocator 800389a8 the portrait uses) under it, linked into slot 64.

const { word } = require("../tools/patchlib.js");

// SETTINGS (screen pixels, 320x240; the entry's x, y is the portrait's centre)
const LINE = { dx: -9, dy: 8, w: 18, h: 2 };
const ALLY = [0x60, 0xe0, 0xff]; // RGB
const ENEMY = [0xff, 0x40, 0x40];

const CAVE = 0x800f84c4;
const CALL = 0x800eac0c;
const DRAW_PORTRAIT = 0x8002734c;
const ALLOC_PRIM = 0x800389a8;

// --- tiny MIPS encoder ---
const R = { zero: 0, at: 1, v0: 2, v1: 3, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11, t4: 12,
  t5: 13, s0: 16, sp: 29, ra: 31 };
const I = (op, rs, rt, imm) => ((op << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xffff)) >>> 0;
const Rt = (fn, rs, rt, rd, sh = 0) => ((R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | (sh << 6) | fn) >>> 0;
const asm = {
  addiu: (rt, rs, imm) => I(9, rs, rt, imm),
  ori: (rt, rs, imm) => I(13, rs, rt, imm),
  andi: (rt, rs, imm) => I(12, rs, rt, imm),
  lui: (rt, imm) => I(15, "zero", rt, imm),
  lw: (rt, off, rs) => I(35, rs, rt, off),
  lh: (rt, off, rs) => I(33, rs, rt, off),
  sw: (rt, off, rs) => I(43, rs, rt, off),
  sh: (rt, off, rs) => I(41, rs, rt, off),
  sb: (rt, off, rs) => I(40, rs, rt, off),
  addu: (rd, rs, rt) => Rt(33, rs, rt, rd),
  and: (rd, rs, rt) => Rt(36, rs, rt, rd),
  or: (rd, rs, rt) => Rt(37, rs, rt, rd),
  sll: (rd, rt, sh) => Rt(0, "zero", rt, rd, sh),
  jr: (rs) => Rt(8, rs, "zero", "zero"),
  jal: (t) => ((3 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
  nop: () => 0,
};
function assemble(start, lines) {
  const labels = {};
  let pc = start;
  for (const l of lines) { if (typeof l === "string") labels[l] = pc; else pc += 4; }
  const out = [];
  pc = start;
  for (const l of lines) {
    if (typeof l === "string") continue;
    out.push(typeof l === "function" ? l(pc, labels) >>> 0 : l >>> 0);
    pc += 4;
  }
  return out;
}
const br = (op, rs, rt, label) => (pc, L) => I(op, rs, rt, (L[label] - pc - 4) >> 2);
const rgbWord = ([r, g, b]) => ((0x60 << 24) | (b << 16) | (g << 8) | r) >>> 0; // TILE code 0x60
const hi = (w) => w >>> 16, lo = (w) => w & 0xffff;
const A = asm;

const code = assemble(CAVE, [
  A.addiu("sp", "sp", -32),
  A.sw("ra", 28, "sp"),
  A.sw("s0", 24, "sp"),
  A.addu("s0", "a0", "zero"),          // entry
  A.addiu("v0", "zero", 64),
  A.jal(DRAW_PORTRAIT),                // the portrait, as before
  A.sw("v0", 16, "sp"),                // (delay) 5th argument: OT slot 64
  A.jal(ALLOC_PRIM),                   // (uses only v0, v1, a0-a3)
  A.lh("t0", 12, "s0"),                // (delay) roster slot
  br(4, "v0", "zero", "DONE"),         // beq v0, zero, DONE  (primitive buffer full)
  A.nop(),
  // flags = *(800975d0 + slot * 0x98 + 24)
  A.sll("t1", "t0", 7),
  A.sll("t2", "t0", 4),
  A.addu("t1", "t1", "t2"),
  A.sll("t2", "t0", 3),
  A.addu("t1", "t1", "t2"),
  A.lui("t2", 0x8009),
  A.addu("t1", "t1", "t2"),
  A.lw("t1", 0x75d0 + 24, "t1"),
  A.lui("t2", hi(rgbWord(ALLY))),
  A.andi("t1", "t1", 0x10),            // player side?
  br(5, "t1", "zero", "COL"),          // bne t1, zero, COL
  A.ori("t2", "t2", lo(rgbWord(ALLY))), // (delay)
  A.lui("t2", hi(rgbWord(ENEMY))),
  A.ori("t2", "t2", lo(rgbWord(ENEMY))),
  "COL",
  A.sw("t2", 4, "v0"),                 // RGB + code 0x60 (TILE)
  A.lh("t1", 20, "s0"),
  A.lh("t2", 22, "s0"),
  A.addiu("t1", "t1", LINE.dx),
  A.addiu("t2", "t2", LINE.dy),
  A.sh("t1", 8, "v0"),                 // x
  A.sh("t2", 10, "v0"),                // y
  A.addiu("t1", "zero", LINE.w),
  A.sh("t1", 12, "v0"),                // w
  A.addiu("t1", "zero", LINE.h),
  A.sh("t1", 14, "v0"),                // h
  // link into OT slot 64, as 8002734c does: prim.tag = len 3 | next; ot = prim
  A.lui("t1", 0x8009),
  A.lw("t1", 0x4dfc, "t1"),            // ordering table
  A.lui("t3", 0x00ff),
  A.addiu("t1", "t1", 64 * 4),
  A.lw("t2", 0, "t1"),
  A.ori("t3", "t3", 0xffff),           // address mask
  A.and("t4", "t2", "t3"),
  A.lui("t5", 0x0300),                 // 3 words
  A.or("t4", "t4", "t5"),
  A.sw("t4", 0, "v0"),
  A.and("t4", "v0", "t3"),
  A.lui("t5", 0xff00),
  A.and("t2", "t2", "t5"),
  A.or("t2", "t2", "t4"),
  A.sw("t2", 0, "t1"),
  "DONE",
  A.lw("ra", 28, "sp"),
  A.lw("s0", 24, "sp"),
  A.jr("ra"),
  A.addiu("sp", "sp", 32),
]);
if (code.length > 84) throw new Error(`cave overflow: ${code.length} words`);

const fs = require("fs");
const game = fs.readFileSync(__dirname + "/../out/disc/GAME.BIN");
const orig = (addr, n) => game.slice(addr - 0x800da258, addr - 0x800da258 + 4 * n);

module.exports = {
  name: "turn-bar-sides",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: CALL, why: "turn order bar: draw each portrait through the cave",
      from: word(asm.jal(DRAW_PORTRAIT)),
      to: word(asm.jal(CAVE)),
    },
    {
      addr: CAVE, why: "cave (unused function): portrait, then a blue/red line under it",
      from: orig(CAVE, code.length),
      to: word(...code),
    },
  ],
};
