// Goal 2, step 2a: no Move / Cancel box. Cross on a tile moves straight away.
// See docs/notes/battle-menus.md.
//
// GAME.BIN (battle code) is loaded uncompressed at 800da258, like MAP.BIN.
// The battle's action state is the halfword at 8011e268; dispatcher 80109864.
//   state 5 = 80109d04: pick the destination tile.
//   state 7 = 8010a448: the Move / Cancel box.
//   state 8 = 80109ff8: carry out the move.
// On Cross over a reachable tile, state 5 opened the box (800584c8, type 3), set up the
// move (8004a8d8) and went to state 7. On "Move", state 7 copied the move's RAP cost
// (801164be -> 801164bc), set state 8 and called 8005ea58.
// The rewritten path does state 7's "Move" steps itself and goes straight to state 8.
// It still sets the 0x8000 flag on 800969e0, as the original did when the box opened.
// Circle on the tile cursor still backs out to the action menu.

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);
const j = (a) => 0x08000000 | ((a >>> 2) & 0x03ffffff);

module.exports = {
  name: "move-confirm",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x80109dd0, why: "tile picked: move at once instead of opening Move / Cancel",
      from: word(
        0x24040003, // li   a0, 3              box type 3 (Move / Cancel)
        0x00002821, // move a1, zero
        0x00003021, // move a2, zero
        0x962269e0, // lhu  v0, 0x69e0(s1)
        0x00003821, // move a3, zero
        0x34428000, // ori  v0, v0, 0x8000
        jal(0x800584c8), //                    open the box
        0xa62269e0, // sh   v0, 0x69e0(s1)
        0x8a050043, // lwl  a1, 67(s0)         cursor tile
        0x9a050040, // lwr  a1, 64(s0)
        0x8a060047, // lwl  a2, 71(s0)
        0x9a060044, // lwr  a2, 68(s0)
        jal(0x8004a8d8), //                    set up the move
        0x02a02021, // move a0, s5             unit
        0x3c038012, // lui  v1, 0x8012
        0x24020007, // li   v0, 7
        jal(0x8005ea58),
        0xa462e268, // sh   v0, -0x1d98(v1)    state = 7 (box)
        j(0x80109e74),
        0x262469e0, // addiu a0, s1, 0x69e0
      ),
      to: word(
        0x962269e0, // lhu  v0, 0x69e0(s1)
        0x8a050043, // lwl  a1, 67(s0)         cursor tile
        0x34428000, // ori  v0, v0, 0x8000
        0xa62269e0, // sh   v0, 0x69e0(s1)     same flag as before
        0x9a050040, // lwr  a1, 64(s0)
        0x8a060047, // lwl  a2, 71(s0)
        0x9a060044, // lwr  a2, 68(s0)
        jal(0x8004a8d8), //                    set up the move
        0x02a02021, // move a0, s5             unit
        0x3c038011, // lui  v1, 0x8011
        0x946264be, // lhu  v0, 0x64be(v1)     RAP cost of this move
        0x3c048012, // lui  a0, 0x8012
        0xa46264bc, // sh   v0, 0x64bc(v1)     commit it (as state 7 did)
        0x24020008, // li   v0, 8
        jal(0x8005ea58),
        0xa482e268, // sh   v0, -0x1d98(a0)    state = 8 (move)
        j(0x80109e74),
        0x262469e0, // addiu a0, s1, 0x69e0
        0x00000000, // nop
        0x00000000, // nop
      ),
    },
  ],
};
