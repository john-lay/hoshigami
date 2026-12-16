// Goal 8b: seal descriptions in the coin shop. In Buy -> Seal, the top box said "Which would
// you like to buy?" whatever was highlighted. For the elemental seals that make a level-up
// pair (the four ranks the shops sell: Fire, Red, Flame, Inferno and the same for each
// element), it now says which coins the seal helps level up, e.g. Fire: "Helps level up Earth
// & Wind coins". The Light / Dark seals the shops sell have their own line (SPECIAL below),
// e.g. Shadow: "Sends a coin back to level 1", Domination: "Boosts Gruned, Bondes & Blisu
// coins". Other seals keep the original line. See docs/notes/coins.md
// ("Seal descriptions").
//
// The rule, checked in game (16 Dec 2026): a coin levels up with one seal of each of the other
// two elements in its triangle (Fire / Wind / Earth, Ice / Force / Lightning), both of the same
// rank (Earth + Wind, or Brown + Green). Earth + Green only changes stats. Items carry a
// description pointer (item record +24) but every seal points at an empty string, and the coin
// shop never draws it, so the text lives here.
//
// 800e32a4 (SHOP.BIN) runs the seal Buy list every frame; with no button pressed it calls
// 800e5268(shop, 0), which writes "Which would you like to buy?" into the prompt's text record
// (shop +112 = handle; records at 800cefb0, 20 bytes each) and draws it through
// 8005a0f0(record, redraw). That call (800e3574) now goes to DESC, which picks the string (the
// description for a level-up seal, item ID at shop +136; the usual line otherwise), sets the
// record's x, y and string, asks for a redraw only when the string changes, and jumps into
// 800e5268 just after its string load (800e52cc) for the rest (VRAM position, palette, layer,
// draw).
//
// Seal item IDs: 8 per element from 205, in the order Fire, Earth, Force, Ice, Lightning, Wind.
// Within an element: 0 plain (Fire), 1 colour (Red), 2 (Flame), 3 crest, 4 weapon, 5 (Inferno),
// 6 power, 7 emblem. Ranks 0, 1, 2 and 5 are the level-up seals (mask 0x27).
//
// The space (strings that don't fit go to REGION2, see below): 800e98a0-800e9b94 (190 words) is the engraving's "unexpected result" code, which
// runs only when the random flag (shop +256) is set. patches/engrave-no-random.js stopped that
// flag being set; this patch also makes the branch over it unconditional (800e9898), so the
// block can never run. Nothing else in SHOP.BIN branches, jumps or points into it.

const { word } = require("../tools/patchlib.js");

const REGION = 0x800e98a0, REGION_WORDS = 190;
// More room for strings: 800e5160 sets "Sell what?" like 800e5268 sets the Buy prompt, but
// nothing calls or points to it, and an execution breakpoint never hit while using Sell
// (16 Dec 2026). The previous function ends right before it (jr ra at 800e5158).
const REGION2 = 0x800e5160, REGION2_WORDS = 66;
const SKIP_BRANCH = 0x800e9898; // beq v0, zero, 800e9b98 (flag clear: skip the random result)
const HOOK = 0x800e3574;        // jal 800e5268 in the seal Buy list handler
const PROMPT = 0x800e5268;      // sets and draws "Which would you like to buy?"
const PROMPT_AFTER_STRING = 0x800e52cc; // sw a2, 4(v0): store the string, then the rest
const PROMPT_STRING_PTR = 0x800f7c38; // the shop message table entry 800e5268 reads
const TEXT_RECORDS = 0x800cefb0;
const FIRST_SEAL = 205, ELEMENTS = 6, LEVELUP_RANKS = 0x27;

// By seal element, in item order. Must fit the top box: 38 characters at most.
const TEXT = [
  "Helps level up Earth & Wind coins",      // Fire, Red, Flame, Inferno
  "Helps level up Fire & Wind coins",       // Earth, Brown, Russet, Land
  "Helps level up Ice & Lightning coins",   // Force, Yellow, Brimstone, Impact
  "Helps level up Force & Lightning coins", // Ice, Blue, Frost, Glacier
  "Helps level up Force & Ice coins",       // Lightning, Purple, Spark, Thunderclap
  "Helps level up Fire & Earth coins",      // Wind, Green, Breeze, Mistral
];
// Light / Dark seals (item IDs 253-268), checked in the engrave preview (16 Dec 2026).
// The eight "boost" seals each give a big boost (MCP +10, POT +10, RNG +1, AOE +1) to three
// exact coins, each with its own-element seal of its rank (Domination: Gruned + Flame, Bondes +
// Yellow, Blisu + Ice; Gruned + Fire + Domination gives no boost). The pairs don't fit one
// line, so the line names the coins (user's choice) and the engrave preview shows the rest.
const SPECIAL = {
  255: "Boosts Galfo, Laira & Zeno coins",       // Purity: + Russet / Lightning / Mistral
  256: "Boosts Gain, Laicle & Zel coins",        // Ell Crest: + Land / Purple / Wind
  257: "Boosts Gaiga, Laizon & Zepherd coins",   // Harmony: + Earth / Spark / Green
  259: "Boosts Gaiz, Laineed & Zephin coins",    // Life: + Brown / Thunderclap / Breeze
  263: "Boosts Grulla, Bolunga & Blen coins",    // Night: + Fire / Impact / Frost
  264: "Boosts Greis, Bonga & Bleeya coins",     // Tys Crest: + Red / Force / Glacier
  265: "Boosts Gruned, Bondes & Blisu coins",    // Domination: + Flame / Yellow / Ice (tested)
  267: "Boosts Gren, Bondeo & Blista coins",     // Death: + Inferno / Brimstone / Blue
  254: "Boosts Earth, Wind & Lightning coins", // White: Gaiz MCP +3, POT +3; on Gruned (Fire) MCP -2, POT -2
  258: "Levels up a ready coin on its own",    // Halo: ready Gruned -> Gren; unready: no change
  260: "RNG +1 for any coin",                  // Ell Emblem
  266: "Sends a coin back to level 1",         // Shadow: Gruned -> Grulla, "LEVEL DOWN"
  268: "AOE +1 for any coin",                  // Tys Emblem: AOE 5 -> 13
};
const SPECIAL_FIRST = 253, SPECIAL_COUNT = 16;
for (const t of [...TEXT, ...Object.values(SPECIAL)]) if (t.length > 38) throw new Error(`too long for the box: ${t}`);

// --- tiny MIPS encoder (as in seal-suggest.js) ---
const R = { zero: 0, at: 1, v0: 2, v1: 3, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11, t4: 12, t5: 13,
  sp: 29, ra: 31 };
const I = (op, rs, rt, imm) => ((op << 26) | (R[rs] << 21) | (R[rt] << 16) | (imm & 0xffff)) >>> 0;
const Rt = (fn, rs, rt, rd, sh = 0) => ((R[rs] << 21) | (R[rt] << 16) | (R[rd] << 11) | (sh << 6) | fn) >>> 0;
const A = {
  addiu: (rt, rs, imm) => I(9, rs, rt, imm),
  sltiu: (rt, rs, imm) => I(11, rs, rt, imm),
  andi: (rt, rs, imm) => I(12, rs, rt, imm),
  lui: (rt, imm) => I(15, "zero", rt, imm),
  lw: (rt, off, rs) => I(35, rs, rt, off),
  sh: (rt, off, rs) => I(41, rs, rt, off),
  sw: (rt, off, rs) => I(43, rs, rt, off),
  addu: (rd, rs, rt) => Rt(33, rs, rt, rd),
  nop: () => 0,
  xor: (rd, rs, rt) => Rt(38, rs, rt, rd),
  sltu: (rd, rs, rt) => Rt(43, rs, rt, rd),
  sll: (rd, rt, sh) => Rt(0, "zero", rt, rd, sh),
  srl: (rd, rt, sh) => Rt(2, "zero", rt, rd, sh),
  srlv: (rd, rt, rs) => Rt(6, rs, rt, rd),
  j: (t) => ((2 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
  jal: (t) => ((3 << 26) | ((t >>> 2) & 0x03ffffff)) >>> 0,
};
const move = (rd, rs) => A.addu(rd, rs, "zero");
const beq = (rs, rt, label) => (pc, L) => I(4, rs, rt, (L[label] - pc - 4) >> 2);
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

// a0 = shop struct. The game called 800e5268 with redraw 0 every frame; a redraw is now asked
// for whenever the string changes, in both directions (without it, going back to the shorter
// usual line left the description's last letters on screen).
const program = (TABLE, STABLE) => [
  "DESC",
  A.lw("v1", 112, "a0"),                // prompt's text record
  A.lui("a3", hi(TEXT_RECORDS)),
  A.addiu("a3", "a3", lo(TEXT_RECORDS)),
  A.sll("v0", "v1", 2),
  A.addu("v0", "v0", "v1"),
  A.sll("v0", "v0", 2),
  A.addu("t3", "v0", "a3"),             // t3 = the record
  A.lw("t2", 4, "t3"),                  // the string it showed last
  A.lw("v0", 136, "a0"),                // highlighted item ID
  A.lui("t1", hi(PROMPT_STRING_PTR)),
  A.lw("t1", lo(PROMPT_STRING_PTR), "t1"), // the usual line, as 800e5268 loads it
  A.addiu("v0", "v0", -FIRST_SEAL),
  A.sltiu("v1", "v0", 8 * ELEMENTS),
  beq("v1", "zero", "SPECIAL"),         // not an elemental seal
  A.andi("v1", "v0", 7),                // rank
  A.addiu("t0", "zero", LEVELUP_RANKS),
  A.srlv("t0", "t0", "v1"),
  A.andi("t0", "t0", 1),
  beq("t0", "zero", "DRAW"),            // crest, weapon, power or emblem: the usual line
  A.srl("v0", "v0", 3),                 // element (item order)
  A.sll("v0", "v0", 2),
  A.lui("t4", hi(TABLE)),
  A.addu("t4", "t4", "v0"),
  A.lw("t1", lo(TABLE), "t4"),          // the description
  beq("zero", "zero", "DRAW"),
  A.nop(),
  "SPECIAL",                            // Light / Dark seals: a line if the table has one
  A.addiu("v0", "v0", FIRST_SEAL - SPECIAL_FIRST),
  A.sltiu("v1", "v0", SPECIAL_COUNT),
  beq("v1", "zero", "DRAW"),
  A.sll("v0", "v0", 2),
  A.lui("t4", hi(STABLE)),
  A.addu("t4", "t4", "v0"),
  A.lw("t5", lo(STABLE), "t4"),
  A.nop(),
  beq("t5", "zero", "DRAW"),            // no line for this one: the usual line
  A.nop(),
  move("t1", "t5"),
  "DRAW",                               // t1 = string to show
  A.addiu("sp", "sp", -24),             // the frame 800e5268's ending expects
  A.sw("ra", 16, "sp"),
  A.addiu("v1", "zero", 54),
  A.sh("v1", 0, "t3"),                  // x (as 800e5268)
  A.addiu("v1", "zero", 38),
  A.sh("v1", 2, "t3"),                  // y
  move("v0", "t3"),
  move("a2", "t1"),
  A.xor("a1", "t2", "t1"),
  A.j(PROMPT_AFTER_STRING),
  A.sltu("a1", "zero", "a1"),           // redraw only if the string changed
  "TABLE",
];

let pass = assemble(REGION, program(REGION, REGION));
const TABLE = pass.labels.TABLE, STABLE = TABLE + 4 * TEXT.length;
pass = assemble(REGION, program(TABLE, STABLE));
// Strings fill what's left of REGION, then REGION2.
const STRINGS = STABLE + 4 * SPECIAL_COUNT;
const areas = [
  { start: STRINGS, size: REGION + 4 * REGION_WORDS - STRINGS, bytes: [] },
  { start: REGION2, size: 4 * REGION2_WORDS, bytes: [] },
];
const addStr = (t) => {
  const b = Buffer.from(t + "\0", "latin1");
  const a = areas.find((x) => x.bytes.length + b.length <= x.size);
  if (!a) throw new Error("no room for: " + t);
  const p = a.start + a.bytes.length; a.bytes.push(...b); return p;
};
const ptrs = TEXT.map(addStr);
const sptrs = Array.from({ length: SPECIAL_COUNT }, (_, i) => (SPECIAL[SPECIAL_FIRST + i] ? addStr(SPECIAL[SPECIAL_FIRST + i]) : 0));
const toWords = (bytes) => {
  const b = [...bytes]; while (b.length % 4) b.push(0);
  const w = []; for (let i = 0; i < b.length; i += 4) w.push(Buffer.from(b.slice(i, i + 4)).readUInt32LE(0));
  return w;
};
const code = [...pass.out, ...ptrs, ...sptrs, ...toWords(areas[0].bytes)];
const code2 = toWords(areas[1].bytes);
if (code.length > REGION_WORDS) throw new Error(`region overflow: ${code.length} words`);

// The original words, for the build's check (read from the extracted SHOP.BIN).
const shopBin = require("fs").readFileSync(require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN"));
const orig = (addr, n) => word(...Array.from({ length: n }, (_, i) => shopBin.readUInt32LE(addr - 0x800da258 + 4 * i)));

module.exports = {
  name: "seal-describe",
  file: "SHOP.BIN",
  base: 0x800da258,
  requires: ["engrave-no-random"],
  patches: [
    {
      addr: SKIP_BRANCH, why: "engraving: always skip the 'unexpected result' code (its flag is never set)",
      from: word(0x104000bf), // beq v0, zero, 800e9b98
      to: word(0x100000bf),   // beq zero, zero, 800e9b98
    },
    {
      addr: HOOK, why: "seal Buy list: the prompt line goes through DESC",
      from: word(A.jal(PROMPT)),
      to: word(A.jal(REGION)),
    },
    {
      addr: REGION, why: "seal descriptions (in the now unreachable random-result code)",
      from: orig(REGION, code.length),
      to: word(...code),
    },
    ...(code2.length ? [{
      addr: REGION2, why: "seal description strings (in an unused function)",
      from: orig(REGION2, code2.length),
      to: word(...code2),
    }] : []),
  ],
};
