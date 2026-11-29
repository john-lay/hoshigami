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

const { word } = require("../tools/patchlib.js");

module.exports = {
  name: "engrave-no-random",
  file: "SHOP.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x800e988c, why: "engraving: never set the 'unexpected result' flag",
      from: word(0xae840100), // sw a0, 256(s4)   flag = 1
      to: word(0xae800100),   // sw zero, 256(s4)
    },
  ],
};
