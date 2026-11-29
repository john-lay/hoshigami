// Goal 4D, step 1: show a coin's hidden potential next to its MCP, as "MCP 93/120".
// See docs/notes/coins.md ("Showing potential").
//
// 80053278 (SLUS_013.75) draws a coin's stats row (MCP CPC RC RNG AOE SR POT). The shop,
// the world-map menu (MAP.BIN) and SLUS itself call it, so the change shows on all of them.
// fp = the coin record (+3 potential, +4 MCP), s0 = the number routine's parameter block
// (+0 x, +12 value, +16 width in digits), s5 = the row's x.
//
// 8004df0c(block) draws a number right-aligned in `width` digits, padding with the string
// at 80094bec (" "). Its glyphs are '0' + n * 8 px, and glyph 10 (character ':') is a
// slash. So drawing the potential with ':' as the pad and width = digits + 1 gives "/120".
//
// The MCP call (80053558) now goes to a cave that draws MCP SHIFT px further left, then
// "/potential" right after it, then puts the pad and width back.
//
// The cave is 8003c394, a 36-word function that nothing references in SLUS_013.75,
// GAME.BIN, MAP.BIN, SHOP.BIN, OPENING.BIN or HELPER.BIN (no jal/j, no pointer, no
// lui+addiu pair). It sets up an object of type 42.

const { word } = require("../tools/patchlib.js");

const SHIFT = 18;           // px the MCP number moves left (3 digits = 18 px; columns are 26 apart)
const CAVE = 0x8003c394;
const DRAW_NUMBER = 0x8004df0c;

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);
const I = (op, rs, rt, imm) => ((op << 26) | (rs << 21) | (rt << 16) | (imm & 0xffff)) >>> 0;
const R = (rs, rt, rd, fn) => ((rs << 21) | (rt << 16) | (rd << 11) | fn) >>> 0;
const [ZERO, AT, V0, V1, A0, T0, S0, SP, FP, RA] = [0, 1, 2, 3, 4, 8, 16, 29, 30, 31];
const addiu = (rt, rs, imm) => I(9, rs, rt, imm);
const sltiu = (rt, rs, imm) => I(11, rs, rt, imm);
const lui = (rt, imm) => I(15, 0, rt, imm);
const lw = (rt, off, rs) => I(35, rs, rt, off);
const lbu = (rt, off, rs) => I(36, rs, rt, off);
const sb = (rt, off, rs) => I(40, rs, rt, off);
const sw = (rt, off, rs) => I(43, rs, rt, off);
const subu = (rd, rs, rt) => R(rs, rt, rd, 35);
const move = (rd, rs) => R(rs, ZERO, rd, 33);
const jr = (rs) => R(rs, 0, 0, 8);
const NOP = 0;

// R3000 load delay: a loaded register is never used by the very next instruction.
const cave = [
  addiu(SP, SP, -24),
  lw(V0, 0, A0),            // x
  sw(RA, 16, SP),
  addiu(V0, V0, -SHIFT),
  jal(DRAW_NUMBER),         // MCP, SHIFT px further left
  sw(V0, 0, A0),
  lbu(V1, 3, FP),           // potential
  lw(V0, 0, S0),            // x again
  sltiu(T0, V1, 100),
  addiu(V0, V0, 18),        // right after MCP's 3 digits
  sw(V0, 0, S0),
  sw(V1, 12, S0),
  addiu(V0, ZERO, 4),       // width = digits + 1 (one pad = the slash)
  subu(V0, V0, T0),
  sltiu(T0, V1, 10),
  subu(V0, V0, T0),
  sw(V0, 16, S0),
  lui(AT, 0x8009),
  addiu(V0, ZERO, 0x3a),    // pad = ':' (drawn as '/')
  sb(V0, 0x4bec, AT),
  jal(DRAW_NUMBER),
  move(A0, S0),
  lui(AT, 0x8009),
  addiu(V0, ZERO, 0x20),    // pad = ' ' again
  sb(V0, 0x4bec, AT),
  lw(RA, 16, SP),
  addiu(V0, ZERO, 3),       // width = 3 again, for the next columns
  sw(V0, 16, S0),
  jr(RA),
  addiu(SP, SP, 24),
  NOP, NOP, NOP, NOP, NOP, NOP,
];

module.exports = {
  name: "coin-potential",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: 0x80053558, why: "coin stats row: draw MCP through the cave",
      from: word(jal(DRAW_NUMBER)),
      to: word(jal(CAVE)),
    },
    {
      addr: CAVE, why: "cave (unused function): MCP shifted left, then /potential",
      from: word(
        0x27bdffe8, 0xafbf0014, 0x0c00f150, 0xafb00010, 0x00401821, 0x04600019,
        0x00038040, 0x02038021, 0x00108080, 0x02038023, 0x001080c0, 0x3c02800c,
        0x24423a18, 0x02028021, 0x24020004, 0xae030010, 0x2403002a, 0x02002021,
        0xa6020000, 0x0c00b2b2, 0xa6030002, 0x02001021, 0x3c048009, 0x24030001,
        0xa48375a0, 0x24030001, 0xae000044, 0xae000048, 0xae030050, 0x0800f105,
        0xae000054, 0x00001021, 0x8fbf0014, 0x8fb00010, 0x03e00008, 0x27bd0018,
      ),
      to: word(...cave),
    },
  ],
};
