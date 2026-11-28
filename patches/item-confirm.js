// Goal 2, step 2b: no Use Item / Cancel box. Cross on the target uses the item at once.
// See docs/notes/battle-menus.md.
//
// GAME.BIN, loaded at 800da258. Item actions keep their own state halfword at 8011e25c
// (dispatcher at 80107ec0, table 800dbb78, 23 states).
//   state 13 = 80108464: target chosen. Opens box type 6 (Use Item / Cancel, 800584c8),
//              sets up the HP preview windows, then state = 14.
//   state 14 = 801086f0: waits for the box. Cross + row 0 ("Use Item") closes the
//              preview windows and goes to state 15 (use the item). Cancel -> state 7.
// The patch never opens the box, and state 14 takes the "Use Item" branch on its first
// frame, as the Move patch does for Move / Cancel. Circle on the target picker still backs out.

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);

module.exports = {
  name: "item-confirm",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x80108484, why: "state 13: don't open the Use Item / Cancel box",
      from: word(jal(0x800584c8)), //     open box type 6
      to: word(0x00000000), //            nop
    },
    {
      addr: 0x80108704, why: "state 14: don't wait for Cross",
      from: word(0x10600047), //          beq v1, zero, 80108824   (Cross not pressed)
      to: word(0x00000000), //            nop
    },
    {
      addr: 0x8010870c, why: "state 14: the answer is always row 0, Use Item",
      from: word(jal(0x80058e40)), //     close the box, v0 = chosen row
      to: word(0x00001021), //            move v0, zero
    },
  ],
};
