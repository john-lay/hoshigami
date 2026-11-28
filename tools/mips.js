// Small MIPS R3000 (PS1 CPU) disassembler: enough to read game code.

const R = ["zero", "at", "v0", "v1", "a0", "a1", "a2", "a3", "t0", "t1", "t2", "t3", "t4", "t5", "t6", "t7",
  "s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "t8", "t9", "k0", "k1", "gp", "sp", "fp", "ra"];

const hex = (v) => "0x" + (v >>> 0).toString(16);
const s16 = (v) => (v & 0x8000 ? v - 0x10000 : v);

function dis(word, pc) {
  const op = word >>> 26, rs = (word >>> 21) & 31, rt = (word >>> 16) & 31, rd = (word >>> 11) & 31;
  const sh = (word >>> 6) & 31, fn = word & 63, imm = word & 0xffff, simm = s16(imm);
  const target = ((pc + 4) & 0xf0000000) | ((word & 0x03ffffff) << 2);
  const btarget = (pc + 4 + simm * 4) >>> 0;
  const [S, T, D] = [R[rs], R[rt], R[rd]];
  const mem = (m) => `${m} ${T}, ${simm}(${S})`;
  if (word === 0) return "nop";
  switch (op) {
    case 0: {
      const f = {
        0: `sll ${D}, ${T}, ${sh}`, 2: `srl ${D}, ${T}, ${sh}`, 3: `sra ${D}, ${T}, ${sh}`,
        4: `sllv ${D}, ${T}, ${S}`, 6: `srlv ${D}, ${T}, ${S}`, 7: `srav ${D}, ${T}, ${S}`,
        8: `jr ${S}`, 9: `jalr ${D}, ${S}`, 12: "syscall", 13: "break",
        16: `mfhi ${D}`, 17: `mthi ${S}`, 18: `mflo ${D}`, 19: `mtlo ${S}`,
        24: `mult ${S}, ${T}`, 25: `multu ${S}, ${T}`, 26: `div ${S}, ${T}`, 27: `divu ${S}, ${T}`,
        32: `add ${D}, ${S}, ${T}`, 33: `addu ${D}, ${S}, ${T}`, 34: `sub ${D}, ${S}, ${T}`, 35: `subu ${D}, ${S}, ${T}`,
        36: `and ${D}, ${S}, ${T}`, 37: `or ${D}, ${S}, ${T}`, 38: `xor ${D}, ${S}, ${T}`, 39: `nor ${D}, ${S}, ${T}`,
        42: `slt ${D}, ${S}, ${T}`, 43: `sltu ${D}, ${S}, ${T}`,
      }[fn];
      if (fn === 33 && rt === 0) return `move ${D}, ${S}`;
      return f || `.word ${hex(word)}`;
    }
    case 1: {
      const n = { 0: "bltz", 1: "bgez", 16: "bltzal", 17: "bgezal" }[rt];
      return n ? `${n} ${S}, ${hex(btarget)}` : `.word ${hex(word)}`;
    }
    case 2: return `j ${hex(target)}`;
    case 3: return `jal ${hex(target)}`;
    case 4: return rs === 0 && rt === 0 ? `b ${hex(btarget)}` : `beq ${S}, ${T}, ${hex(btarget)}`;
    case 5: return `bne ${S}, ${T}, ${hex(btarget)}`;
    case 6: return `blez ${S}, ${hex(btarget)}`;
    case 7: return `bgtz ${S}, ${hex(btarget)}`;
    case 8: return `addi ${T}, ${S}, ${simm}`;
    case 9: return rs === 0 ? `li ${T}, ${simm}` : `addiu ${T}, ${S}, ${simm}`;
    case 10: return `slti ${T}, ${S}, ${simm}`;
    case 11: return `sltiu ${T}, ${S}, ${simm}`;
    case 12: return `andi ${T}, ${S}, ${hex(imm)}`;
    case 13: return rs === 0 ? `li ${T}, ${hex(imm)}` : `ori ${T}, ${S}, ${hex(imm)}`;
    case 14: return `xori ${T}, ${S}, ${hex(imm)}`;
    case 15: return `lui ${T}, ${hex(imm)}`;
    case 16: {
      if (rs === 0) return `mfc0 ${T}, $${rd}`;
      if (rs === 4) return `mtc0 ${T}, $${rd}`;
      if (fn === 16 && rs === 16) return "rfe";
      return `cop0 ${hex(word)}`;
    }
    case 18: return `cop2 ${hex(word)}`;
    case 32: return mem("lb"); case 33: return mem("lh"); case 34: return mem("lwl"); case 35: return mem("lw");
    case 36: return mem("lbu"); case 37: return mem("lhu"); case 38: return mem("lwr");
    case 40: return mem("sb"); case 41: return mem("sh"); case 42: return mem("swl"); case 43: return mem("sw");
    case 46: return mem("swr");
    case 50: return `lwc2 $${rt}, ${simm}(${S})`;
    case 58: return `swc2 $${rt}, ${simm}(${S})`;
    default: return `.word ${hex(word)}`;
  }
}

// Disassemble a buffer of code that starts at address `base`.
function listing(buf, base, mark) {
  const out = [];
  for (let o = 0; o + 4 <= buf.length; o += 4) {
    const pc = (base + o) >>> 0, w = buf.readUInt32LE(o);
    out.push(`${pc === mark ? ">" : " "} ${pc.toString(16).padStart(8, "0")}  ${w.toString(16).padStart(8, "0")}  ${dis(w, pc)}`);
  }
  return out.join("\n");
}

module.exports = { dis, listing };
