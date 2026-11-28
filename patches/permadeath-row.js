// Goal 1: a "Permadeath" row in Option -> Settings.
// Step 1 (this file so far): layout only - the label, the 7th row, taller boxes.
// See docs/notes/settings-menu.md for how each address was found.

const { word, str, ptrs } = require("../tools/patchlib.js");

// Free space in MAP.BIN: zero in the file and unused on the Settings screen.
// TODO: confirm the map screens (which also load MAP.BIN) don't use it.
const FREE = 0x800fd000;
const LABEL = FREE;          // "Permadeath"
const LIST = FREE + 0x10;    // 7 label pointers + "\n" end marker

module.exports = {
  name: "permadeath-row",
  file: "MAP.BIN",
  base: 0x800da258, // MAP.BIN is loaded uncompressed at this RAM address
  patches: [
    {
      addr: LABEL, why: 'label text "Permadeath"',
      from: str("", 12), to: str("Permadeath", 12),
    },
    {
      addr: LIST, why: "new label list: 5 settings, Permadeath, Set to Default, end marker",
      from: str("", 32),
      to: ptrs([0x800db5cc, 0x800db5bc, 0x800db5b0, 0x800db5a4, 0x800db594, LABEL, 0x800db584, 0x800db580]),
    },
    {
      addr: 0x800f2670, why: "left menu row count 6 -> 7",
      from: word(0x24030006), to: word(0x24030007), // li v1, 6 -> li v1, 7
    },
    {
      addr: 0x800f26ac, why: "left menu label list -> new list (lui v1, 0x8010 stays)",
      from: word(0x2463bc2c), to: word(0x24630000 | (LIST - 0x80100000) & 0xffff), // addiu v1, v1, lo(LIST)
    },
    {
      addr: 0x800f36e8, why: "left box height 94 -> 109 (+1 row)",
      from: word(0x2402005e), to: word(0x2402006d),
    },
    {
      addr: 0x800f3738, why: "right box height 108 -> 123 (+1 row)",
      from: word(0x2403006c), to: word(0x2403007b),
    },
  ],
};
