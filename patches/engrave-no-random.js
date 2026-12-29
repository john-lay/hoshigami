// Goal 4C: engraving always gives the previewed result (no random "unexpected" result).
// See docs/notes/coins.md ("Engraving is random").
//
// 800e97ec (SHOP.BIN) rolls the surprise: it clears the flag at shop struct +256
// (800e9840), then sets it to 1 at 800e988c when rand() % 256 + 1 falls under the mode's
// chance (3-12.5%). With the flag set, the coin becomes a random result instead of the
// preview. Storing zero there means the flag is never set.
//
// The lucky Forbidden result needs a potential of 160, which no story coin has (see
// coins.md), so a story-only player loses only the bad outcomes.
//
// 29 Dec 2026: the roll function now just clears the flag and returns (its only caller,
// 800e8030, ignores the return value). It no longer calls rand() (8006b2e4), so later random
// numbers shift slightly, which is harmless. This frees the rest of the function as code
// space (FREE below). Its "unexpected result" block 800e98a0-800e9b94 holds
// seal-describe.js's strings.

const { word } = require("../tools/patchlib.js");

const ROLL = 0x800e97ec;
// Free for other patches (never runs now): after the three new words, up to the block
// seal-describe uses, and the old exit code after it.
const FREE = [
  { start: 0x800e97f8, words: 42 }, // 800e97f8-800e989f
  { start: 0x800e9b98, words: 9 },  // 800e9b98-800e9bbb
];
const shopBin = require("fs").readFileSync(require("path").join(__dirname, "..", "out", "disc", "SHOP.BIN"));
const orig = (addr, n) => word(...Array.from({ length: n }, (_, i) => shopBin.readUInt32LE(addr - 0x800da258 + 4 * i)));

module.exports = {
  name: "engrave-no-random",
  file: "SHOP.BIN",
  base: 0x800da258,
  FREE,
  patches: [
    {
      addr: ROLL, why: "engraving: the surprise roll just clears the 'unexpected result' flag and returns",
      from: orig(ROLL, 3), // addiu sp, sp, -48; sw s4, 32(sp); move s4, a0
      to: word(0xac800100, 0x03e00008, 0x00000000), // sw zero, 256(a0); jr ra; nop
    },
  ],
};
