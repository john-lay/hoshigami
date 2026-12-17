// Goal 10a: the temple shows every rank of a deity, not "??????????????" above the
// character's rank. See docs/notes/deities.md.
//
// SHOP.BIN (the temple runs from it), loaded at 800da258.
// List builder 800e01c4(screen, deity): for each of the 16 ranks it reads the skill id
// (8008cfa4 + deity*16 + rank), writes the row's name pointer (80095ea8), icon (800fb548),
// type byte (800fb538: 0 = skill, 1 = equipment) and enabled halfword (800ce818; 0 = greyed
// out, can't be learned). A learned skill is disabled. A rank above the character's rank
// (unit +88 + deity) got the name "??????????????", type -1 and was disabled.
// The patch keeps the real name and makes the type 2 (skill) or 3 (equipment), still
// disabled. The list drawer (SLUS 80043170) draws any type other than 0 / 1 with the
// generic "S" icon, so an unreached rank reads as "S icon + real name, greyed out", unlike a
// learned one (its own icon, greyed out).
// Description box 800de30c: type 0 -> skill text, 1 -> equipment text, else "?????". It now
// uses only bit 0, so 2 and 3 show the real text. The other readers of the type byte
// (800de560, 800de790, 800e03f4) run only after Cross on an enabled row.

const { word } = require("../tools/patchlib.js");

module.exports = {
  name: "skill-preview",
  file: "SHOP.BIN",
  base: 0x800da258,
  patches: [
    {
      addr: 0x800de3c4, why: "description: type 2/3 (unreached) shows the text of type 0/1",
      from: word(0x10600005, 0x24020001, 0x10620020, 0x3c02800f, 0x0803792c, 0x24050014),
      //    beq v1, zero, 800de3dc / li v0, 1 / beq v1, v0, 800de450 / lui v0, 800f /
      //    j 800de4b0 ("?????") / li a1, 20
      to: word(0x30630001, 0x10600004, 0x00000000, 0x08037914, 0x00000000, 0x00000000),
      //    andi v1, v1, 1 / beq v1, zero, 800de3dc (skill) / nop / j 800de450 (equipment) /
      //    nop / nop
    },
    {
      addr: 0x800e031c, why: "list: an unreached rank keeps its name; type + 2; still disabled",
      from: word(0x3c02800f, 0x8c446c6c, 0x2403ffff, 0xa2430000, 0xa6000000, 0x080380cf, 0xae240000),
      //    lui v0, 800f / lw a0, 6c6c(v0) ("?????") / li v1, -1 / sb v1, 0(s2) /
      //    sh zero, 0(s0) / j 800e033c / sw a0, 0(s1)
      to: word(0x92430000, 0x00000000, 0x24630002, 0xa2430000, 0xa6000000, 0x080380cf, 0x00000000),
      //    lbu v1, 0(s2) / nop / addiu v1, v1, 2 / sb v1, 0(s2) /
      //    sh zero, 0(s0) / j 800e033c / nop
    },
  ],
};
