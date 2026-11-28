// Goal 2, step 2c: when a character's RAP is spent, the action menu opens on End.
// See docs/notes/battle-menus.md.
//
// GAME.BIN, loaded at 800da258. 8010b798 opens the battle action menu (at the start of
// a turn and after every action). It set menu+12 = 1, cursor menu+16 = 0 (Move), called
// 800f8bf4 (a leaf: menu+68 = 1) and set bit 0 of 8009759a.
// 80097544 = the acting unit, 80097548 = the action menu. Unit +0x7a = RAP used this turn.
// The game refuses every action once RAP used >= 100 (e.g. Move at 8010ab24), so End is
// the only useful choice then. Menu order: Move, Attack, Item, CF, Status, End (= 5).
// The rewrite inlines 800f8bf4 to make room and sets the cursor to 5 when RAP used >= 100.
// Nothing is skipped: the menu still opens, so Status and the other entries stay reachable.

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);

module.exports = {
  name: "rap-spent-end",
  file: "GAME.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x8010b798, why: "open action menu: cursor on End when RAP used >= 100",
      from: word(
        0x27bdffe8, // addiu sp, sp, -24
        0xafb00010, // sw   s0, 16(sp)
        0x3c108009, // lui  s0, 0x8009
        0x26107540, // addiu s0, s0, 0x7540
        0xafbf0014, // sw   ra, 20(sp)
        0x8e040008, // lw   a0, 8(s0)          action menu
        0x24020001, // li   v0, 1
        0xac82000c, // sw   v0, 12(a0)         menu open
        jal(0x800f8bf4), //                    menu+68 = 1
        0xac800010, // sw   zero, 16(a0)       cursor = Move
        0x9602005a, // lhu  v0, 90(s0)
        0x8fbf0014, // lw   ra, 20(sp)
        0x34420001, // ori  v0, v0, 1
        0xa602005a, // sh   v0, 90(s0)
        0x8fb00010, // lw   s0, 16(sp)
        0x03e00008, // jr   ra
        0x27bd0018, // addiu sp, sp, 24
      ),
      to: word(
        0x3c088009, // lui  t0, 0x8009
        0x8d037544, // lw   v1, 0x7544(t0)     acting unit
        0x8d047548, // lw   a0, 0x7548(t0)     action menu
        0x8463007a, // lh   v1, 0x7a(v1)       RAP used this turn
        0x9502759a, // lhu  v0, 0x759a(t0)     (load delay)
        0x28630064, // slti v1, v1, 100        1 = can still act
        0x34420001, // ori  v0, v0, 1
        0xa502759a, // sh   v0, 0x759a(t0)     as before
        0x38630001, // xori v1, v1, 1          1 = RAP spent
        0x00034880, // sll  t1, v1, 2
        0x00691821, // addu v1, v1, t1         0 or 5
        0x24080001, // li   t0, 1
        0xac88000c, // sw   t0, 12(a0)         menu open
        0xac880044, // sw   t0, 68(a0)         (was 800f8bf4)
        0xac830010, // sw   v1, 16(a0)         cursor: Move, or End when spent
        0x03e00008, // jr   ra
        0x00000000, // nop
      ),
    },
  ],
};
