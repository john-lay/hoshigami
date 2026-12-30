// Restart the battle: Select on the map (no unit's menu open, i.e. where Start shows every
// unit's health) asks "Restart?" Yes / No. Yes puts the party back as it was when the battle
// began (levels, HP, items, coins, money, story flags) and loads the battle again.
// See docs/notes/battle-restart.md.
//
// How: 800447cc (SLUS) runs a whole battle, from loading the stage to returning the next game
// mode; it ends when the result word 80094868 is not 0. The patch
//   - copies the save data to a free area when the battle starts (SNAP);
//   - runs TICK every frame in place of the Start button's check (8002ef08, which it calls);
//   - on Yes sets the result to -3 (the game uses -1 game over, -2, and others for a win);
//   - for -3, restores the copy and returns mode 15 (battle) instead of advancing the story.
// Code: the end of GAME.BIN's last sector (game-size.js). Data: the zero gap after it, up to
// 80128000, which no code file refers to.

const { word } = require("../tools/patchlib.js");
const { asm: A, assemble, hi, lo } = require("../tools/asm.js");

const CODE = 0x80120fbc, CODE_END = 0x80121258;
const VARS = 0x80121400;            // +0: the box: 0 none, 1 open, 2 closing (or restarting)
const COPY = 0x80121410;
const RANGES = [                    // what the memory card save holds, minus the map cursor
  { from: 0x80097540, len: 0x19e0 }, // settings, story flags, party, money, items, coins
  { from: 0x8008c3b4, len: 0x128 },  // the world map's locations
];

const RESULT = 0x80094868, RESTART = -3, MODE_BATTLE = 15;
const PRESSED = 0x80094ebc, SELECT = 0x100, CROSS = 0x20, CIRCLE = 0x40;
const TURN_STATE = 0x80097598, MAP_STATE = 0x8011e210; // the same tests as 8002ef08
const BOX = 0x800ceb10;             // Yes / No window 0; +12 = 0 when closed
const BOX_TYPE = 9;                 // "Proceed?" Yes / No, not used in battles
const BOX_TEXT = 0x8008c7fc;        // its text pointer
const PROCEED = 0x8001a774;
const memcpy = 0x8006b2c4, openBox = 0x800584c8, closeBox = 0x80058e40;
const soundOk = 0x8005ea58, soundCancel = 0x8005eaf0;
const SOUND_SLOTS = 0x800d0050, fadeMusic = 0x800731b8;
const resetBattle = 0x8002e96c;     // the game's own reset of the battle variables between modes
const startCheck = 0x8002ef08, battleInit = 0x80043f58, storyWin = 0x800639e8, nextMode = 0x80063c00;

const copies = (restore) => {
  let at = COPY;
  return RANGES.flatMap(({ from, len }) => {
    const [dst, src] = restore ? [from, at] : [at, from];
    at += len;
    return [
      A.lui("a0", hi(dst)), A.addiu("a0", "a0", lo(dst)),
      A.lui("a1", hi(src)), A.addiu("a1", "a1", lo(src)),
      A.jal(memcpy), A.addiu("a2", "zero", len),
    ];
  });
};

const { code, labels, end } = assemble(CODE, [
  "TEXT", ...["Rest", "art?"].map((s) => Buffer.from(s).readUInt32LE(0)), 0,

  // --- battle start: copy the save data, then the game's own set-up
  "SNAP",
  A.addiu("sp", "sp", -24),
  A.sw("ra", 20, "sp"),
  A.lui("v0", hi(VARS)),
  A.sw("zero", lo(VARS), "v0"),
  ...copies(false),
  A.lw("ra", 20, "sp"),
  A.j(battleInit),
  A.addiu("sp", "sp", 24),

  // --- battle end, in place of "story: battle won": put the save data back
  "WIN",
  A.lui("v0", hi(RESULT)),
  A.lw("v0", lo(RESULT), "v0"),
  A.addiu("v1", "zero", RESTART),
  A.beq("v0", "v1", "RESTORE"),
  A.nop(),
  A.j(storyWin),
  A.nop(),
  "RESTORE",
  A.addiu("sp", "sp", -24),
  A.sw("ra", 20, "sp"),
  A.jal(resetBattle),
  A.nop(),
  ...copies(true),
  A.lw("ra", 20, "sp"),
  A.nop(),
  A.jr("ra"),
  A.addiu("sp", "sp", 24),

  // --- battle end: the next game mode
  "NEXT",
  A.lui("v0", hi(RESULT)),
  A.lw("v0", lo(RESULT), "v0"),
  A.addiu("v1", "zero", RESTART),
  A.beq("v0", "v1", "AGAIN"),
  A.nop(),
  A.j(nextMode),
  A.nop(),
  "AGAIN",
  A.addiu("v0", "zero", -1),
  A.sw("v0", 2084, "gp"),              // forget which overlay is loaded: GAME.BIN loads afresh
  A.jr("ra"),
  A.addiu("v0", "zero", MODE_BATTLE),

  // --- battle end: fade the music. The game fades the victory tune (sound slot +6), which
  // isn't loaded in the middle of a battle (-1, and the fade would then write over low
  // memory); a restart fades the battle music (slot +2) instead.
  "FADE",
  A.lui("v1", hi(RESULT)),
  A.lw("v1", lo(RESULT), "v1"),
  A.addiu("v0", "zero", RESTART),
  A.bne("v1", "v0", "FADE_GO"),
  A.lui("v1", hi(SOUND_SLOTS)),
  A.lh("a0", lo(SOUND_SLOTS) + 2, "v1"),
  A.nop(),
  A.bltz("a0", "FADE_END"),
  A.nop(),
  "FADE_GO",
  A.j(fadeMusic),
  A.nop(),
  "FADE_END",
  A.jr("ra"),
  A.nop(),

  // --- every frame, called from 8002e564 (frame: ra at 20, s0 at 16, size 24)
  "TICK",
  A.addiu("sp", "sp", -32),
  A.sw("ra", 28, "sp"),
  A.sw("s0", 24, "sp"),
  A.lui("s0", hi(VARS)),
  A.lui("v0", hi(PRESSED)),
  A.lw("v0", lo(PRESSED), "v0"),
  A.lw("v1", lo(VARS), "s0"),
  A.sw("v0", 20, "sp"),                // buttons pressed this frame
  A.bne("v1", "zero", "ACTIVE"),
  A.andi("v0", "v0", SELECT),
  A.beq("v0", "zero", "NORMAL"),
  A.lw("v0", 1288, "gp"),              // game mode: battles only
  A.addiu("v1", "zero", MODE_BATTLE),
  A.bne("v0", "v1", "NORMAL"),
  A.lui("v0", hi(TURN_STATE)),
  A.lh("v0", lo(TURN_STATE), "v0"),
  A.addiu("v1", "zero", 3),
  A.bne("v0", "v1", "NORMAL"),
  A.lui("v0", hi(MAP_STATE)),
  A.lw("v0", lo(MAP_STATE), "v0"),
  A.lui("v1", hi(BOX + 12)),
  A.addiu("v0", "v0", -2),
  A.sltiu("v0", "v0", 4),              // 2-5: something is going on
  A.bne("v0", "zero", "NORMAL"),
  A.lw("v1", lo(BOX + 12), "v1"),
  A.lui("v0", hi(CODE)),
  A.bne("v1", "zero", "NORMAL"),       // a window is already open
  A.addiu("v0", "v0", lo(CODE)),
  A.lui("v1", hi(BOX_TEXT)),
  A.sw("v0", lo(BOX_TEXT), "v1"),
  A.addiu("a0", "zero", BOX_TYPE),
  A.addiu("a1", "zero", 0),
  A.addiu("a2", "zero", 0),
  A.jal(openBox),
  A.addiu("a3", "zero", 0),
  A.jal(soundOk),
  A.addiu("v0", "zero", 1),
  A.addiu("v0", "zero", 1),
  A.beq("zero", "zero", "SKIP"),
  A.sw("v0", lo(VARS), "s0"),

  "NORMAL",
  A.jal(startCheck),
  A.nop(),
  A.lw("ra", 28, "sp"),
  A.lw("s0", 24, "sp"),
  A.jr("ra"),
  A.addiu("sp", "sp", 32),

  "ACTIVE",
  A.addiu("a0", "zero", 2),
  A.beq("v1", "a0", "CLOSING"),
  A.lw("v0", 20, "sp"),
  A.nop(),
  A.andi("v0", "v0", CROSS | CIRCLE),
  A.beq("v0", "zero", "SKIP"),
  A.nop(),
  A.jal(closeBox),                     // v0 = the chosen row (0 = Yes)
  A.addiu("a0", "zero", 0),
  A.addiu("v1", "zero", 2),
  A.sw("v1", lo(VARS), "s0"),
  A.lw("v1", 20, "sp"),
  A.nop(),
  A.andi("v1", "v1", CROSS),
  A.beq("v1", "zero", "NO"),
  A.nop(),
  A.bne("v0", "zero", "NO"),
  A.addiu("v0", "zero", RESTART),
  A.lui("v1", hi(RESULT)),
  A.jal(soundOk),
  A.sw("v0", lo(RESULT), "v1"),
  A.beq("zero", "zero", "SKIP"),
  A.nop(),
  "NO",
  A.jal(soundCancel),
  A.nop(),
  A.beq("zero", "zero", "SKIP"),
  A.nop(),

  "CLOSING",
  A.lui("v1", hi(BOX + 12)),
  A.lw("v1", lo(BOX + 12), "v1"),
  A.lui("v0", hi(PROCEED)),
  A.bne("v1", "zero", "SKIP"),
  A.addiu("v0", "v0", lo(PROCEED)),
  A.lui("v1", hi(BOX_TEXT)),
  A.sw("v0", lo(BOX_TEXT), "v1"),      // the game's own text back
  A.lui("v0", hi(RESULT)),
  A.lw("v0", lo(RESULT), "v0"),
  A.nop(),
  A.bne("v0", "zero", "SKIP"),         // restarting: stay frozen through the fade
  A.nop(),
  A.sw("zero", lo(VARS), "s0"),

  // leave 8002e564 as well: the battle doesn't run (or see the pad) while the box is up
  "SKIP",
  A.lw("s0", 32 + 16, "sp"),
  A.lw("ra", 32 + 20, "sp"),
  A.addiu("sp", "sp", 32 + 24),
  A.jr("ra"),
  A.nop(),
]);
if (end > CODE_END) throw new Error(`battle-restart: ${(end - CODE_END) / 4} words too long`);

const call = (addr, from, to, why) => ({ addr, why, from: word(A.jal(from)), to: word(A.jal(to)) });

module.exports = [
  {
    name: "battle-restart",
    file: "SLUS_013.75",
    base: 0x80010000 - 0x800,
    patches: [
      call(0x800447e4, battleInit, labels.SNAP, "battle start: copy the save data first"),
      call(0x80044880, fadeMusic, labels.FADE, "battle end: on a restart, fade the battle music"),
      call(0x800449e4, storyWin, labels.WIN, "battle end: restore it on a restart"),
      call(0x800449ec, nextMode, labels.NEXT, "battle end: battle mode again on a restart"),
      call(0x8002e57c, startCheck, labels.TICK, "every frame: Select asks Restart?"),
    ],
  },
  {
    name: "battle-restart-code",
    file: "GAME.BIN",
    base: 0x800da258,
    requires: ["game-size"],
    patches: [
      { addr: CODE, slack: true, why: "battle restart code", from: Buffer.alloc(code.length * 4), to: word(...code) },
    ],
  },
];
module.exports.words = { used: code.length, free: (CODE_END - end) / 4, labels };
