// Goal 10b, step 1: when Change Deity refuses a deity, say why. The original game only
// played an error sound. See docs/notes/deities.md.
//
// SHOP.BIN (the temple), loaded at 800da258.
// Change Deity's deity list is state 10, handler 800dda80 (s1 = screen struct 800fb250).
// On Cross it reads the deity's "allowed" word at s1 + 72 + deity*4 (set by 800df98c:
// all 0 while the unit's flag 0x4000 is set, i.e. it changed deity and hasn't gained a DEV
// level since; otherwise from the table at 800f6c70, 0 for the current deity and the two
// opposed ones). If 0, 800ddbe8 played sound 6 and stayed in state 10.
//
// Now it jumps to a cave that plays the same sound, opens window 0 with one line, as the
// "Learned X" pop-up does (800e03a8), and switches to a new state 25. State 25 (jump table
// 800da558 + 25*4, which pointed at the dispatcher's "do nothing" exit) waits for a button
// (80057884), closes the window (8005b120(0)) and goes back to state 10.
// The reason: unit flag 0x4000 -> "gain a level"; the deity is the current one
// (unit +100) -> "current"; otherwise -> "opposed".
//
// Space: 800ebb50-800ebc0f (48 words): two functions that nothing calls, branches to or
// points to (SHOP.BIN, SLUS), which never ran while using Shop, Coin and Recruit (execution
// breakpoints, 17 Dec 2026). The texts go in 800e51fc-800e5267, the unused end of the
// "Sell what?" function that seal-describe.js also uses for strings.

const { word } = require("../tools/patchlib.js");

// SETTINGS: the three messages (one line each)
const MSG_RANK = "Gain a DEV level first.";
const MSG_CURRENT = "This is the current deity.";
const MSG_OPPOSED = "Opposed to the current deity.";

const CAVE = 0x800ebb50, CAVE_WORDS = 48;
const TEXT = 0x800e51fc, TEXT_BYTES = 0x800e5268 - 0x800e51fc;
const HOOK = 0x800ddbe8;          // jal 80056af8 (error sound) / li a0, 6
const BACK = 0x800ddc80;          // state 10's common tail
const STATE_TABLE = 0x800da558, NEW_STATE = 25, LIST_STATE = 10;
const DISPATCH_EXIT = 0x800e0998; // the dispatcher's epilogue
const SOUND = 0x80056af8, WINDOW = 0x8005a97c, SHOW = 0x8005aa04, SHOW_ARG = 0x800cf450;
const PRESSED = 0x80057884, CLOSE = 0x8005b120;
const NEWLINE = 0x800da3a8;       // "\n": ends a window's line list

// --- tiny MIPS encoder (as in seal-suggest.js) ---
const R = { zero: 0, at: 1, v0: 2, v1: 3, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11,
  t4: 12, s0: 16, s1: 17, s2: 18, sp: 29, ra: 31 };
const I = (op, rs, rt, imm) => ((op << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xffff)) >>> 0;
const Rt = (fn, rs, rt, rd, sh = 0) => ((R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | (sh << 6) | fn) >>> 0;
const A = {
  addiu: (rt, rs, imm) => I(9, rs, rt, imm),
  andi: (rt, rs, imm) => I(12, rs, rt, imm),
  lui: (rt, imm) => I(15, "zero", rt, imm),
  lh: (rt, off, rs) => I(33, rs, rt, off),
  lw: (rt, off, rs) => I(35, rs, rt, off),
  sw: (rt, off, rs) => I(43, rs, rt, off),
  addu: (rd, rs, rt) => Rt(33, rs, rt, rd),
  subu: (rd, rs, rt) => Rt(35, rs, rt, rd),
  sll: (rd, rt, sh) => Rt(0, "zero", rt, rd, sh),
  j: (t) => ((2 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
  jal: (t) => ((3 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
  nop: () => 0,
};
const move = (rd, rs) => A.addu(rd, rs, "zero");
const br = (op, rs, rt, label) => (pc, L) => I(op, rs, rt, (L[label] - pc - 4) >> 2);
const beq = (rs, rt, l) => br(4, rs, rt, l);
const bne = (rs, rt, l) => br(5, rs, rt, l);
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

// --- texts: three 2-word line lists [line, "\n"], then the lines ---
const LISTS = TEXT;
const lines = [MSG_RANK, MSG_CURRENT, MSG_OPPOSED];
const text = Buffer.alloc(TEXT_BYTES);
let at = 24;
lines.forEach((s, i) => {
  text.writeUInt32LE(TEXT + at, 8 * i);
  text.writeUInt32LE(NEWLINE, 8 * i + 4);
  text.write(s + "\0", at, "latin1");
  at += s.length + 1;
});
if (at > TEXT_BYTES) throw new Error(`deity-refuse: texts need ${at} bytes, ${TEXT_BYTES} free`);
const textBytes = text.subarray(0, (at + 3) & ~3);

// --- code ---
// At HOOK: s1 = screen, v0 = s1 + deity*4 (the refused deity's "allowed" word, which is 0).
const program = [
  "refuse",
  A.lw("t0", 32, "s1"),                // the character
  A.subu("t3", "v0", "s1"),            // deity*4
  A.lw("t1", 24, "t0"),                // flags
  A.lh("t2", 100, "t0"),               // current deity
  A.lui("t4", hi(LISTS)),
  A.andi("t1", "t1", 0x4000),          // changed deity, no DEV level since
  A.sll("t2", "t2", 2),
  bne("t1", "zero", "set"),
  A.addiu("t4", "t4", lo(LISTS)),      // list 0: gain a level
  beq("t2", "t3", "set"),
  A.addiu("t4", "t4", 8),              // list 1: current deity
  A.addiu("t4", "t4", 8),              // list 2: opposed
  "set",
  move("s2", "t4"),                    // s2 isn't used again before 800dda80 returns
  A.jal(SOUND),
  A.addiu("a0", "zero", 6),            // the error sound, as before
  A.jal(WINDOW),
  move("a0", "zero"),                  // window 0, as 800e03a8 sets it up
  A.addiu("t0", "zero", 1),
  A.sw("t0", 12, "v0"),
  A.sw("s2", 36, "v0"),                // the line list
  A.sw("zero", 16, "v0"),
  A.sw("zero", 20, "v0"),
  A.sw("zero", 24, "v0"),
  A.sw("zero", 28, "v0"),
  A.sw("zero", 116, "v0"),
  A.lw("t0", 16, "s1"),
  A.nop(),
  A.addiu("t0", "t0", -10),
  A.sw("t0", 112, "v0"),
  A.lui("a0", hi(SHOW_ARG)),
  A.jal(SHOW),
  A.addiu("a0", "a0", lo(SHOW_ARG)),
  A.addiu("v0", "zero", NEW_STATE),
  A.sw("v0", 12, "s1"),
  A.j(BACK),
  A.lui("a1", 0x8009),                 // as the original delay slot

  // State NEW_STATE, entered by the dispatcher's jr (a1 = screen; its frame has ra at 16).
  "wait",
  A.sw("a1", 20, "sp"),
  A.jal(PRESSED),
  A.nop(),
  beq("v0", "zero", "out"),
  A.nop(),
  A.jal(CLOSE),
  move("a0", "zero"),
  A.lw("a1", 20, "sp"),
  A.addiu("v0", "zero", LIST_STATE),
  A.sw("v0", 12, "a1"),
  "out",
  A.j(DISPATCH_EXIT),
  A.nop(),
];
const { out: code, labels } = assemble(CAVE, program);
if (code.length > CAVE_WORDS) throw new Error(`deity-refuse: code is ${code.length} words, cave ${CAVE_WORDS}`);

const shopBin = require("fs").readFileSync(require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN"));
const orig = (addr, n) => Buffer.from(shopBin.subarray(addr - 0x800da258, addr - 0x800da258 + n));

module.exports = {
  name: "deity-refuse",
  file: "SHOP.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: HOOK, why: "Change Deity: a refused deity goes to the cave (sound + reason pop-up)",
      from: word(A.jal(SOUND), 0x24040006), //  jal 80056af8 / li a0, 6
      to: word(A.j(labels.refuse), A.nop()),
    },
    {
      addr: STATE_TABLE + 4 * NEW_STATE, why: "state 25: wait for the pop-up to be dismissed",
      from: word(DISPATCH_EXIT),
      to: word(labels.wait),
    },
    {
      addr: CAVE, why: "refusal pop-up and state 25 (in two unused functions)",
      from: orig(CAVE, 4 * code.length),
      to: word(...code),
    },
    {
      addr: TEXT, why: "the three refusal messages",
      from: orig(TEXT, textBytes.length),
      to: Buffer.from(textBytes),
    },
  ],
};
