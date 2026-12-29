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
// Step 1 towards "say what's missing": if the coin isn't ready to level up (the game's own
// check, 800e8f5c(coin), which only reads the coin and the threshold table 8008af7c), both
// empty slots show "Not ready" instead of the pair, because the pair would change nothing
// and the seals would be wasted. The text is in 800da52c (16 bytes, the old "??????????????"
// string that goal 10a stopped using).
//
// Step 3 (goal 8d): the second slot says which stat is short, e.g. "Needs AOE 5". The cave
// calls NEEDS(coin), a routine in SHOP.BIN's last-sector slack (800fb8d4, loaded since
// patches/shop-size.js). It walks the game's own checks in the game's order (potential, MCP,
// RNG, AOE, POT) against the elemental threshold table (8008aea4, shared by all six
// elements) and returns the message for the first one that fails. The messages are built
// here from that table, one string per (check, level), so a change of message is a change of
// pointer and the slot redraws. Slot 1 keeps "Not ready"; anything else (e.g. CPC / RC at
// level 4 -> 5) falls back to "Not ready" too. The cave is now full (87 of 87 words).
//
// "1 seal" mode (29 Dec 2026): the empty Seal slot shows, dimmed, the seal to engrave next:
// MCP short -> the coin's own level-1 seal (MCP +5, POT -2), RNG -> Ell Emblem (+1),
// AOE -> Tys Emblem (+1 step), POT -> the coin's own level-4 seal (POT +5, checked in game),
// potential -> "Low potential". A ready coin shows nothing there (the level-up takes two
// seals). The code, ONESEAL, is in the engraving roll function that engrave-no-random.js
// freed; the cave's "1 seal" branch now goes there. Seal names are read from the game's
// item records (80010ef8 + 28 * ID, +4 = name) at run time.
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
const IS_READY = 0x800e8f5c; // the game's level-up check: v0 = 1 if the coin meets the thresholds
const NOT_READY = 0x800da52c; // 16 bytes, the old "??????????????" string (unused since goal 10a)
const NOT_READY_TEXT = "Not ready";
const NEEDS = 0x800da258 + 136828; // SHOP.BIN's slack: 800fb8d4-800fba57 (388 bytes)
const NEEDS_BYTES = 388;
const THRESHOLDS = 0x8008af7c; // per-element pointers to 8 bytes per level (SLUS)
const { FREE } = require("./engrave-no-random.js");
const ONESEAL = FREE[0].start, ONESEAL_WORDS = FREE[0].words; // 800e97f8, 42 words
const SELDATA = FREE[1].start, SELDATA_BYTES = FREE[1].words * 4; // 800e9b98, 36 bytes
const ITEMS = 0x80010ef8; // item records, 28 bytes each; +4 = name pointer (SLUS)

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
  t4: 12, t5: 13, t6: 14, t7: 15, s0: 16, s1: 17, s3: 19, s4: 20, t8: 24, t9: 25, sp: 29, ra: 31 };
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
  j: (t) => ((2 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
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
  "S2",                                 // second slot empty (-1)
  A.addiu("t6", "zero", 1),             // slot 1
  A.lui("t1", hi(AFTER_SLOT2)),
  beq("zero", "zero", "common"),
  A.addiu("t1", "t1", lo(AFTER_SLOT2)),

  "S1",                                 // first slot empty
  A.lw("v0", 212, "s3"),
  A.addiu("at", "zero", -2),
  A.lui("t1", hi(AFTER_SLOT1)),
  A.addiu("t1", "t1", lo(AFTER_SLOT1)),
  (pc) => I(4, "v0", "at", (ONESEAL - pc - 4) >> 2), // "1 seal" mode: ONESEAL
  A.addiu("t6", "zero", 0),             // slot 0

  "common",                             // t6 = slot, t1 = where to go on
  A.lw("v0", 200, "s3"),                // coin picked?
  move("a0", "s1"),                     // (for the ready check)
  bltz("v0", "out"),
  A.lbu("v1", 1, "s1"),                 // element
  A.lbu("a2", 2, "s1"),                 // level - 1
  A.sltiu("at", "v1", 6),
  beq("at", "zero", "out"),             // not an elemental coin
  A.sltiu("at", "a2", 4),
  beq("at", "zero", "out"),             // level 5: nothing above it
  A.sll("t2", "t6", 2),                 // slot * 4 (the check keeps t2)
  A.jal(IS_READY),                      // ready to level up? (uses a0-a3, v0, v1, t0)
  A.nop(),
  beq("v0", "zero", "notready"),
  A.lbu("v1", 1, "s1"),                 // element again
  A.lui("a0", hi(TABLE)),
  A.sll("v1", "v1", 3),
  A.addu("a0", "a0", "v1"),
  A.lw("a2", lo(TABLE), "a0"),          // seal A's name
  A.lw("a3", lo(TABLE + 4), "a0"),      // seal B's name
  beq("t6", "zero", "have"),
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

  "have",                               // a1 = name to show, t2 = slot * 4
  A.addu("t2", "t2", "s3"),
  A.lw("v0", 192, "t2"),                // this slot's text record
  A.subu("t4", "zero", "t6"),           // 0 or -1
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

  "notready",                           // not ready: the pair would be wasted
  A.jal(NEEDS),                         // a1 = "Not ready" (slot 1) or what's missing (slot 2)
  move("a0", "s1"),
  beq("zero", "zero", "have"),
  move("a1", "v0"),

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
// --- NEEDS(a0 = coin): what the coin is missing (goal 8d step 3), in the slack ---
// Keeps t1, t2, t6 and the s registers for the cave; uses a3, v0, at, t0, t3-t5, t7, t8.
const slus = require("fs").readFileSync(require("path").join(__dirname, "..", "out", "disc", "SLUS_013.75"));
const slusAt = (a) => a - 0x80010000 + 0x800;
const thrPtr = slus.readUInt32LE(slusAt(THRESHOLDS));
for (let e = 1; e < 6; e++) {
  if (slus.readUInt32LE(slusAt(THRESHOLDS + 4 * e)) !== thrPtr) throw new Error("seal-suggest: elemental threshold tables differ");
}
// The game's checks for levels 1-4 (8 bytes per level: potential, MCP, CPC, RC, RNG, AOE, SR, POT).
const CHECKS = [ // [coin byte, table byte, message]
  [3, 0, () => "Low potential"],
  [4, 1, (v) => `Needs MCP ${v}`],
  [8, 4, (v) => `Needs RNG ${v}`],
  [9, 5, (v) => `Needs AOE ${[1, 5, 13, 25][v]}`],
  [11, 7, (v) => `Needs POT ${v}`],
];
const msgs = [], msgIndex = [];
for (const [, t, text] of CHECKS) {
  for (let level = 0; level < 4; level++) {
    const m = text(slus[slusAt(thrPtr + 8 * level + t)]);
    if (m.length > 13) throw new Error(`seal-suggest: "${m}" is longer than a seal name`);
    let i = msgs.indexOf(m);
    if (i < 0) { msgs.push(m); i = msgs.length - 1; }
    msgIndex.push(i);
  }
}
const needsProgram = (D) => [
  A.lui("v0", hi(NOT_READY)),
  beq("t6", "zero", "nret"),            // first slot: "Not ready"
  A.addiu("v0", "v0", lo(NOT_READY)),
  A.lbu("t8", 2, "a0"),                 // level - 1 (0-3)
  A.lui("t0", hi(D.CHECKS)),
  A.addiu("t0", "t0", lo(D.CHECKS)),
  A.sll("a3", "t8", 3),
  A.lui("at", hi(thrPtr)),
  A.addu("a3", "a3", "at"),
  A.addiu("a3", "a3", lo(thrPtr)),      // a3 = this level's thresholds
  "nloop",
  A.lbu("t3", 0, "t0"),                 // coin byte (0xff = end)
  A.lbu("t4", 1, "t0"),                 // table byte
  A.sltiu("at", "t3", 16),
  beq("at", "zero", "nret"),            // none failed (e.g. CPC / RC): "Not ready"
  A.addu("t5", "a0", "t3"),
  A.lbu("t5", 0, "t5"),                 // coin's value
  A.addu("t7", "a3", "t4"),
  A.lbu("t7", 0, "t7"),                 // threshold
  A.addiu("t0", "t0", 2),
  A.sltu("at", "t5", "t7"),
  beq("at", "zero", "nloop"),           // this one is met
  A.addiu("t8", "t8", 4),               // message index + 4
  A.lui("at", hi(D.IDX - 4)),
  A.addu("at", "at", "t8"),
  A.lbu("t3", lo(D.IDX - 4), "at"),     // message offset
  A.lui("v0", hi(D.MSGS)),
  A.addiu("v0", "v0", lo(D.MSGS)),
  A.jr("ra"),
  A.addu("v0", "v0", "t3"),
  "nret",
  A.jr("ra"),
  A.nop(),
];
const needsData = (() => {
  const checks = Buffer.from([...CHECKS.flatMap(([c, t]) => [c, t]), 0xff, 0]);
  const parts = [], offs = [];
  let o = 0;
  for (const m of msgs) { offs.push(o); const b = Buffer.from(m + "\0", "latin1"); parts.push(b); o += b.length; }
  if (o > 255) throw new Error("seal-suggest: messages need more than 255 bytes");
  return { checks, idx: Buffer.from(msgIndex.map((i) => offs[i])), msgs: Buffer.concat(parts) };
})();
const needsLen = assemble(NEEDS, needsProgram({ CHECKS: NEEDS, IDX: NEEDS, MSGS: NEEDS })).out.length * 4;
const D = { CHECKS: NEEDS + needsLen };
D.IDX = D.CHECKS + needsData.checks.length;
D.MSGS = D.IDX + needsData.idx.length;
const needsBlob = Buffer.concat([word(...assemble(NEEDS, needsProgram(D)).out), needsData.checks, needsData.idx, needsData.msgs]);
if (needsBlob.length > NEEDS_BYTES) throw new Error(`seal-suggest: NEEDS is ${needsBlob.length} bytes, slack ${NEEDS_BYTES}`);

// --- ONESEAL: "1 seal" mode, the seal to engrave next (t1 = where to go on, t6 = 0) ---
const SEAL_ELEM = [2, 0, 1, 3, 4, 5]; // coin element (Force, Fire, Earth, Ice, Lightning, Wind) -> seal group
const ELL_EMBLEM = 260, TYS_EMBLEM = 268, OWN_L1 = 205, OWN_L4 = 210; // item IDs (own: + 8 * group)
const itemName = (id) => { const p = slus.readUInt32LE(slusAt(ITEMS + 28 * id + 4)); return slus.subarray(slusAt(p), slus.indexOf(0, slusAt(p))).toString("latin1"); };
for (const [id, want] of [[ELL_EMBLEM, "Ell Emblem"], [TYS_EMBLEM, "Tys Emblem"], [OWN_L1, "Fire"], [OWN_L4, "Inferno"], [OWN_L4 + 8 * 2, "Impact"], [OWN_L4 + 8 * 3, "Glacier"]]) {
  if (itemName(id) !== want) throw new Error(`seal-suggest: item ${id} is "${itemName(id)}", expected "${want}"`);
}
const SEL = [0, OWN_L1, ELL_EMBLEM, TYS_EMBLEM, OWN_L4]; // per check: potential, MCP, RNG, AOE, POT (0 = show the message)
const selData = Buffer.alloc(16);
SEL.forEach((id, k) => selData.writeUInt16LE(id, 2 * k));
SEAL_ELEM.forEach((g, e) => { selData[10 + e] = g; });
if (selData.length > SELDATA_BYTES) throw new Error("seal-suggest: ONESEAL data too big");
const SEL_AT = SELDATA, ELEM_AT = SELDATA + 10;
const onesealProgram = (HAVE) => [
  A.lw("v0", 200, "s3"),                // coin picked?
  move("a0", "s1"),
  bltz("v0", "o_out"),
  A.lbu("v1", 1, "s1"),                 // element
  A.lbu("a2", 2, "s1"),                 // level - 1
  A.sltiu("at", "v1", 6),
  beq("at", "zero", "o_out"),           // not an elemental coin
  A.sltiu("at", "a2", 4),
  beq("at", "zero", "o_out"),           // level 5
  A.addiu("t6", "zero", 1),             // (NEEDS: not the "Not ready" slot)
  A.jal(IS_READY),                      // (keeps t6 and t9)
  A.lui("t9", hi(NOT_READY)),
  bne("v0", "zero", "o_out"),           // ready: the level-up takes two seals
  A.addiu("t9", "t9", lo(NOT_READY)),
  A.jal(NEEDS),                         // v0 = message, t0 = CHECKS + 2 * (check + 1)
  move("a0", "s1"),
  beq("v0", "t9", "o_show"),            // nothing found (e.g. CPC / RC): "Not ready"
  move("a1", "v0"),
  A.lui("at", hi(SEL_AT - 2 - D.CHECKS)),
  A.addu("at", "at", "t0"),
  A.lhu("t3", lo(SEL_AT - 2 - D.CHECKS), "at"), // seal ID for this check (0 = keep the message)
  A.lbu("v1", 1, "s1"),                 // element
  beq("t3", "zero", "o_show"),
  A.sltiu("at", "t3", ELL_EMBLEM),
  beq("at", "zero", "o_id"),            // an emblem: fixed ID
  A.lui("at", hi(ELEM_AT)),
  A.addu("at", "at", "v1"),
  A.lbu("v1", lo(ELEM_AT), "at"),       // seal group
  A.nop(),
  A.sll("v1", "v1", 3),
  A.addu("t3", "t3", "v1"),             // the coin's own seal
  "o_id",
  A.sll("at", "t3", 5),
  A.sll("t4", "t3", 2),
  A.subu("at", "at", "t4"),             // 28 * ID
  A.lui("t4", hi(ITEMS + 4)),
  A.addu("at", "at", "t4"),
  A.lw("a1", lo(ITEMS + 4), "at"),      // its name
  "o_show",
  A.addiu("t6", "zero", 0),             // slot 0
  A.j(HAVE),
  A.addiu("t2", "zero", 0),
  "o_out",
  A.jr("t1"),
  A.nop(),
];

const fs = require("fs");
const orig = (() => {
  // The cave's original words, for the build's check (read from the extracted SHOP.BIN).
  const p = require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN");
  const b = fs.readFileSync(p);
  return word(...Array.from({ length: code.length }, (_, i) => b.readUInt32LE(CAVE - 0x800da258 + 4 * i)));
})();

const shopBytes = (addr, n) => Buffer.from(fs.readFileSync(require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN")).subarray(addr - 0x800da258, addr - 0x800da258 + n));
const shopWords = (addr, n) => shopBytes(addr, 4 * n);
const oneseal = assemble(ONESEAL, onesealProgram(L.have)).out;
if (oneseal.length > ONESEAL_WORDS) throw new Error(`seal-suggest: ONESEAL is ${oneseal.length} words, room ${ONESEAL_WORDS}`);

module.exports = {
  name: "seal-suggest",
  file: "SHOP.BIN",
  base: 0x800da258,
  requires: ["text-dim", "shop-size", "engrave-no-random"],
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
    {
      addr: NOT_READY, why: 'the dimmed "Not ready" text (old "??????????????" string, unused since goal 10a)',
      from: Buffer.from("??????????????\0\0", "latin1"),
      to: Buffer.concat([Buffer.from(NOT_READY_TEXT, "latin1"), Buffer.alloc(16 - NOT_READY_TEXT.length)]),
    },
    {
      addr: ONESEAL, why: '"1 seal" mode: the seal to engrave next (in the freed engraving roll function)',
      from: shopWords(ONESEAL, oneseal.length),
      to: word(...oneseal),
    },
    {
      addr: SELDATA, why: '"1 seal" mode: seal ID per check, seal group per element',
      from: shopBytes(SELDATA, selData.length),
      to: selData,
    },
    {
      addr: NEEDS, slack: true, why: "what the coin is missing (goal 8d step 3): code, checks and messages",
      from: Buffer.alloc(needsBlob.length),
      to: needsBlob,
    },
  ],
};
