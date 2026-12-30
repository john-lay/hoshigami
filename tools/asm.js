// Tiny MIPS (PS1) assembler for patch caves: `asm.*` builds one instruction word;
// `assemble(start, lines)` resolves labels (a string is a label, a function gets (pc, labels)).
const NAMES = ["zero", "at", "v0", "v1", "a0", "a1", "a2", "a3", "t0", "t1", "t2", "t3", "t4", "t5", "t6", "t7",
  "s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "t8", "t9", "k0", "k1", "gp", "sp", "fp", "ra"];
const reg = (n) => { const i = NAMES.indexOf(n); if (i < 0) throw new Error(`no register '${n}'`); return i; };
const I = (op, rs, rt, imm) => ((op << 26) | (reg(rs) << 21) | (reg(rt) << 16) | (imm & 0xffff)) >>> 0;
const J = (op, t) => ((op << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0;
const hi = (a) => ((a + 0x8000) >>> 16) & 0xffff; // pairs with a sign-extended lo()
const lo = (a) => a & 0xffff;

const asm = {
  addiu: (rt, rs, imm) => I(9, rs, rt, imm),
  sltiu: (rt, rs, imm) => I(11, rs, rt, imm),
  andi: (rt, rs, imm) => I(12, rs, rt, imm),
  ori: (rt, rs, imm) => I(13, rs, rt, imm),
  lui: (rt, imm) => I(15, "zero", rt, imm),
  lh: (rt, off, rs) => I(33, rs, rt, off),
  lw: (rt, off, rs) => I(35, rs, rt, off),
  sw: (rt, off, rs) => I(43, rs, rt, off),
  jr: (rs) => ((reg(rs) << 21) | 8) >>> 0,
  j: (t) => J(2, t),
  jal: (t) => J(3, t),
  nop: () => 0,
  beq: (rs, rt, label) => (pc, L) => I(4, rs, rt, target(L, label, pc)),
  bltz: (rs, label) => (pc, L) => I(1, rs, "zero", target(L, label, pc)),
  bne: (rs, rt, label) => (pc, L) => I(5, rs, rt, target(L, label, pc)),
};
function target(L, label, pc) {
  if (!(label in L)) throw new Error(`no label '${label}'`);
  return (L[label] - pc - 4) >> 2;
}

function assemble(start, lines) {
  const labels = {};
  let pc = start;
  for (const l of lines) { if (typeof l === "string") labels[l] = pc; else pc += 4; }
  const code = [];
  pc = start;
  for (const l of lines) {
    if (typeof l === "string") continue;
    code.push(typeof l === "function" ? l(pc, labels) >>> 0 : l >>> 0);
    pc += 4;
  }
  return { code, labels, end: pc };
}

module.exports = { asm, assemble, hi, lo };
