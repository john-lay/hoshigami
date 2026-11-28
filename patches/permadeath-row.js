// Goal 1: a "Permadeath" row in Option -> Settings.
// Step 1 (this file so far): layout only - the label, the 7th row, taller boxes.
// See docs/notes/settings-menu.md for how each address was found.

const { word, str, ptrs } = require("../tools/patchlib.js");

// Free space in MAP.BIN: zero in the file and unused on the Settings screen.
// TODO: confirm the map screens (which also load MAP.BIN) don't use it.
const FREE = 0x800fd000;
const LABEL = FREE;          // "Permadeath"
const LIST = FREE + 0x10;    // 7 label pointers + "\n" end marker
const VALUES = FREE + 0x30;  // 6 value-string pointers (old table at 800fbc48 had room for 5)
const CAVE = FREE + 0x50;    // new code: row 5 reuses row 3's text sprite slot
const PACK = FREE + 0x70;    // new code: save Permadeath into the settings word
const UNPACK = FREE + 0x98;  // new code: load Permadeath from the settings word

// Settings word at 80097540 (bits: 2-4 cursor, 5-7 message, 8 nav, 9 vibration,
// 10 sound). Permadeath uses bit 14, which no code on the disc appears to touch.
// The bit is 1 = permadeath ON, so a fresh or old save (bit 0) means OFF.
const PD_BIT = 14;
const DEFAULTS = FREE + 0xc0; // new code: Set to Default also sets Permadeath OFF
const j = (a) => 0x08000000 | ((a >>> 2) & 0x03ffffff);

const ON_OFF = 0x800db5ec;   // "  ON      OFF"
const lo = (a) => (a - 0x80100000) & 0xffff; // low half when the code has lui reg, 0x8010
const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);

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

    // --- Step 2: ON/OFF values on the new row (values panel row 5) ---
    {
      addr: VALUES, why: "value-string table with a 6th entry (ON/OFF)",
      from: str("", 24),
      to: ptrs([0x800db5fc, 0x800db5fc, 0x800db5ec, 0x800db5ec, 0x800db5dc, ON_OFF]),
    },
    {
      addr: 0x800f28c4, why: "draw loop reads the new value-string table",
      from: word(0x2443bc48), to: word(0x24430000 | lo(VALUES)), // addiu v1, v0, lo(VALUES)
    },
    { addr: 0x800fbc61, why: "row 5 has 2 choices", from: word(0).slice(0, 1), to: Buffer.from([2]) },
    { addr: 0x800fbc69, why: "row 5 choice spacing 46", from: word(0).slice(0, 1), to: Buffer.from([0x2e]) },
    { addr: 0x800fbc71, why: "row 5 highlight width 8", from: word(0).slice(0, 1), to: Buffer.from([8]) },
    {
      addr: CAVE, why: "code: row 5 uses row 3's text sprite slot (+0x34); rows 0-4 unchanged",
      from: str("", 24),
      to: word(
        0x2a010005, // slti at, s0, 5
        0x14200002, // bne  at, zero, done
        0x8c430028, // lw   v1, 40(v0)     (delay slot: normal slot)
        0x8e430034, // lw   v1, 52(s2)     row 5: Vibration's slot
        0x03e00008, // done: jr ra
        0x00000000, // nop
      ),
    },
    {
      addr: 0x800f2860, why: "draw loop: get the row's text slot via the new code",
      from: word(0x8c430028), to: word(jal(CAVE)), // lw v1, 40(v0) -> jal CAVE
    },
    {
      addr: 0x800f2a7c, why: "draw loop covers 6 value rows",
      from: word(0x2a020005), to: word(0x2a020006), // slti v0, s0, 5 -> 6
    },

    // --- Step 3: input. Set to Default moves from row 5 to row 6. ---
    {
      addr: 0x800f2188, why: "left menu: Cross on row 6 (not 5) is Set to Default",
      from: word(0x24020005), to: word(0x24020006),
    },
    // Values handler 800f2be0: a2 = 4 was both "Right" and "last value row".
    {
      addr: 0x800f2d28, why: "values handler: a3 = 4 (Right) in a spare load-delay slot",
      from: word(0x00000000), to: word(0x24070004), // nop -> li a3, 4
    },
    {
      addr: 0x800f2d30, why: "values handler: last value row 4 -> 5",
      from: word(0x24060004), to: word(0x24060005), // li a2, 4 -> 5
    },
    {
      addr: 0x800f2d94, why: "values handler: compare Right against a3",
      from: word(0x14660018), to: word(0x14670018), // bne v1, a2 -> bne v1, a3
    },
    {
      addr: 0x800f2e4c, why: "values handler (Up): Set to Default row 5 -> 6",
      from: word(0x24030005), to: word(0x24030006),
    },
    {
      addr: 0x800f2ef8, why: "values handler (Down): wrap after 6 value rows",
      from: word(0x28420005), to: word(0x28420006), // slti v0, v0, 5 -> 6
    },

    // --- Step 4: keep the setting when the menu closes and reopens. ---
    {
      addr: PACK, why: "code: pack Permadeath into bit 14 of the settings word",
      from: str("", 36),
      to: word(
        0x80a20005,                   // lb   v0, 5(a1)       0 = ON, 1 = OFF
        0x2404ffff & ~(1 << PD_BIT),  // li   a0, ~bit
        0x00641824,                   // and  v1, v1, a0
        0x38420001,                   // xori v0, v0, 1       1 = ON
        0x30420001,                   // andi v0, v0, 1
        0x00021000 | (PD_BIT << 6),   // sll  v0, v0, 14
        0x00621825,                   // or   v1, v1, v0
        0x03e00008,                   // jr   ra
        0xacc37540,                   // sw   v1, 0x7540(a2)
      ),
    },
    {
      addr: 0x800f3530, why: "pack: finish in the new code instead of returning",
      from: word(0x03e00008), to: word(j(PACK)), // jr ra -> j PACK (delay slot still stores)
    },
    {
      addr: UNPACK, why: "code: unpack Permadeath from bit 14 into the menu",
      from: str("", 36),
      to: word(
        0x3c028009,                   // lui  v0, 0x8009
        0x8c427540,                   // lw   v0, 0x7540(v0)
        0x00000000,                   // nop  (load delay)
        0x00021002 | (PD_BIT << 6),   // srl  v0, v0, 14
        0x30420001,                   // andi v0, v0, 1
        0x38420001,                   // xori v0, v0, 1       0 = ON, 1 = OFF
        0xa0c20005,                   // sb   v0, 5(a2)       setting
        0x03e00008,                   // jr   ra
        0xa0a20005,                   // sb   v0, 5(a1)       hand position
      ),
    },
    {
      addr: 0x800f3860, why: "unpack: finish in the new code instead of returning",
      from: word(0x03e00008), to: word(j(UNPACK)), // jr ra -> j UNPACK
    },

    // --- Step 5: Set to Default (800f3428) also resets Permadeath to OFF. ---
    {
      addr: DEFAULTS, why: "code: Set to Default sets Permadeath OFF",
      from: str("", 16),
      to: word(
        0x24020001, // li  v0, 1           1 = OFF
        0xa0c20005, // sb  v0, 5(a2)       setting
        0x03e00008, // jr  ra
        0xa0a20005, // sb  v0, 5(a1)       hand position
      ),
    },
    {
      addr: 0x800f3498, why: "Set to Default: finish in the new code instead of returning",
      from: word(0x03e00008), to: word(j(DEFAULTS)), // jr ra -> j DEFAULTS
    },
  ],
};
