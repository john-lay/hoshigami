// Goal 1, part 2: Permadeath OFF keeps fallen party members after a battle.
// See docs/notes/battle-death.md.
//
// After every battle the main program runs a purge loop (8002f3b8) over the 32 roster
// slots: for each existing unit that is dead (8004d850: flag 0x8 or HP <= 0) it calls
// 8002ed98, which frees the slot (flags = 0) and gives up its equipment and coins.
// Straight after the purge, the game heals every surviving unit to full HP.
//
// The rewritten loop sets a dead unit's HP to 1 and, when Permadeath is OFF (bit 14 of
// the settings word 80097540 is 0), skips the removal. The heal pass then restores the
// unit to full HP. With Permadeath ON the loop removes the unit as before.
// Everything fits inside the original 32 instructions by filling unused delay slots.

const { word } = require("../tools/patchlib.js");

const IS_DEAD = 0x8004d850;
const REMOVE = 0x8002ed98;
const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);

module.exports = {
  name: "permadeath-battle",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800, // PS-X EXE: 0x800-byte header, then text loaded at 0x80010000
  patches: [
    {
      addr: 0x8002f3c0, why: "purge loop setup: s2 = settings word instead of 1",
      from: word(
        0x24120001, // li   s2, 1
        0x3c028009, // lui  v0, 0x8009
      ),
      to: word(
        0x3c028009, // lui  v0, 0x8009
        0x8c527540, // lw   s2, 0x7540(v0)    settings word (load delay: next is a store)
      ),
    },
    {
      addr: 0x8002f3dc, why: "purge loop body: Permadeath OFF revives instead of removing",
      from: word(
        0x8e020018, // lw   v0, 24(s0)        flags
        0x00000000, // nop
        0x30420001, // andi v0, v0, 1          slot in use?
        0x1040000a, // beq  v0, zero, next
        0x00000000, // nop
        jal(IS_DEAD),
        0x02002021, // move a0, s0
        0x14520006, // bne  v0, s2, next       not dead
        0x02002021, // move a0, s0
        0x8e050018, // lw   a1, 24(s0)
        0x00000000, // nop
        0x00052b02, // srl  a1, a1, 12
        jal(REMOVE),
        0x30a50001, // andi a1, a1, 1          keep-items bit (flag 0x1000)
      ),
      to: word(
        0x8e020018, // lw   v0, 24(s0)        flags
        0x02002021, // move a0, s0
        0x30420001, // andi v0, v0, 1          slot in use?
        0x1040000a, // beq  v0, zero, next
        0x8e050018, // lw   a1, 24(s0)        (delay) flags
        jal(IS_DEAD), //                       v0 = 1 if dead (uses only a0, v0)
        0x00052b02, // srl  a1, a1, 12         (delay)
        0x10400006, // beq  v0, zero, next     not dead
        0x32434000, // andi v1, s2, 0x4000     (delay) Permadeath bit
        0xa6020060, // sh   v0, 96(s0)         HP = 1; healed to full after the purge
        0x10600003, // beq  v1, zero, next     Permadeath OFF: keep the unit
        0x30a50001, // andi a1, a1, 1          (delay) keep-items bit
        jal(REMOVE),
        0x00000000, // nop
      ),
    },
  ],
};
