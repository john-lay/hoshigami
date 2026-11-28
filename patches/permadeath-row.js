// Goal 1: a "Permadeath" row in Option -> Settings.
// See docs/notes/settings-menu.md for how each address was found.
//
// Everything new (code and data) lives inside three Settings-menu functions that are
// rewritten more compactly, so it is always loaded with MAP.BIN. (Version 1 used the
// zero area after the code, at 800fd000. It turned out to be a load buffer on the
// world map and got overwritten, which hung the game.)
//
//   800f3428  Set to Default: load the defaults word, then the shared unpack body (UB)
//   800f34a0  pack (menu -> settings word), now including Permadeath, then UB's tail
//   800f37f4  unpack (settings word -> menu): load the word, jump to UB; then the row-5
//             helper, the "Permadeath" label and the two pointer tables
//
// Settings word 80097540: bits 2-4 cursor (stored as 5 - value), 5-7 message,
// 8 navigation, 9 vibration, 10 sound, 14 Permadeath (1 = ON, so old saves read OFF).
// Menu bytes at 800ff82c + row (setting) and 800ff834 + row (hand position);
// 800ff828 is a copy of Vibration. Rows 0-4 hold 0-4 (speeds) or 0/1 (0 = ON / Mono).

const { word, str, ptrs } = require("../tools/patchlib.js");

const j = (a) => 0x08000000 | ((a >>> 2) & 0x03ffffff);
const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);
const lo = (a) => (a - 0x800f0000) & 0xffff; // low half after lui reg, 0x800f

const UB = 0x800f3434;      // shared unpack body (a0 = settings word)
const UBT = 0x800f3514;     // its tail, after the new pack code
const CAVE = 0x800f3800;    // row 5 reuses row 3's text sprite slot
const LABEL = 0x800f3818;   // "Permadeath"
const LIST = 0x800f3824;    // 7 label pointers + "\n" end marker
const VALUES = 0x800f3844;  // 6 value-string pointers
const ON_OFF = 0x800db5ec;  // "  ON      OFF"

const NOP = 0x00000000;

module.exports = {
  name: "permadeath-row",
  file: "MAP.BIN",
  base: 0x800da258, // MAP.BIN is loaded uncompressed at this RAM address
  patches: [
    // --- Layout: 7 rows, taller boxes, new label list ---
    {
      addr: 0x800f2670, why: "left menu row count 6 -> 7",
      from: word(0x24030006), to: word(0x24030007),
    },
    {
      addr: 0x800f26a4, why: "left menu label list: lui v1, 0x8010 -> 0x800f",
      from: word(0x3c038010), to: word(0x3c03800f),
    },
    {
      addr: 0x800f26ac, why: "left menu label list -> new list",
      from: word(0x2463bc2c), to: word(0x24630000 | lo(LIST)), // addiu v1, v1, lo(LIST)
    },
    {
      addr: 0x800f36e8, why: "left box height 94 -> 109 (+1 row)",
      from: word(0x2402005e), to: word(0x2402006d),
    },
    {
      addr: 0x800f3738, why: "right box height 108 -> 123 (+1 row)",
      from: word(0x2403006c), to: word(0x2403007b),
    },

    // --- Values panel: ON/OFF on row 5 ---
    {
      addr: 0x800f28c0, why: "draw loop value table: lui v0, 0x8010 -> 0x800f",
      from: word(0x3c028010), to: word(0x3c02800f),
    },
    {
      addr: 0x800f28c4, why: "draw loop reads the new value-string table",
      from: word(0x2443bc48), to: word(0x24430000 | lo(VALUES)), // addiu v1, v0, lo(VALUES)
    },
    { addr: 0x800fbc61, why: "row 5 has 2 choices", from: Buffer.from([0]), to: Buffer.from([2]) },
    { addr: 0x800fbc69, why: "row 5 choice spacing 46", from: Buffer.from([0]), to: Buffer.from([0x2e]) },
    { addr: 0x800fbc71, why: "row 5 highlight width 8", from: Buffer.from([0]), to: Buffer.from([8]) },
    {
      addr: 0x800f2860, why: "draw loop: get the row's text slot via the helper",
      from: word(0x8c430028), to: word(jal(CAVE)), // lw v1, 40(v0) -> jal CAVE
    },
    {
      addr: 0x800f2a7c, why: "draw loop covers 6 value rows",
      from: word(0x2a020005), to: word(0x2a020006), // slti v0, s0, 5 -> 6
    },

    // --- Input: Set to Default moves from row 5 to row 6 ---
    {
      addr: 0x800f2188, why: "left menu: Cross on row 6 (not 5) is Set to Default",
      from: word(0x24020005), to: word(0x24020006),
    },
    // Values handler 800f2be0: a2 = 4 was both "Right" and "last value row".
    {
      addr: 0x800f2d28, why: "values handler: a3 = 4 (Right) in a spare load-delay slot",
      from: word(NOP), to: word(0x24070004), // nop -> li a3, 4
    },
    {
      addr: 0x800f2d30, why: "values handler: last value row 4 -> 5",
      from: word(0x24060004), to: word(0x24060005),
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

    // --- Rewritten functions ---
    {
      addr: 0x800f3428, why: "Set to Default + shared unpack body (adds Permadeath; default word has it OFF)",
      from: word(
        0x3c028001, 0x3c068010, 0x8c440dfc, 0x3c058010, 0x00041082, 0x30420007, 0x2442ffff, 0xa0c2f82c,
        0x24c6f82c, 0x00041942, 0x30630007, 0xa0a2f834, 0x24a5f834, 0x00041202, 0x30420001, 0xa0c30001,
        0xa0a30001, 0x00041a42, 0x30630001, 0x00042282, 0x30840001, 0xa0c20002, 0xa0a20002, 0x3c028010,
        0xa0c30003, 0xa0a30003, 0xa0c40004, 0xa0a40004, 0x03e00008, 0xa043f828,
      ),
      to: word(
        0x3c028001, //     lui  v0, 0x8001
        j(UB),      //     j    UB
        0x8c440dfc, //     lw   a0, 0xdfc(v0)    defaults word (0x046c)
        // UB: a0 = settings word -> menu bytes
        0x3c068010, //     lui  a2, 0x8010
        0x24c6f82c, //     addiu a2, a2, -2004    a2 = 800ff82c
        0x00041082, //     srl  v0, a0, 2         cursor speed
        0x30420007, //     andi v0, v0, 7
        0x24030005, //     li   v1, 5
        0x00621823, //     subu v1, v1, v0
        0xa0c30000, //     sb   v1, 0(a2)
        0xa0c30008, //     sb   v1, 8(a2)
        0x00041142, //     srl  v0, a0, 5         message speed
        0x30420007, //     andi v0, v0, 7
        0xa0c20001, //     sb   v0, 1(a2)
        0xa0c20009, //     sb   v0, 9(a2)
        0x00041202, //     srl  v0, a0, 8         navigation
        0x30420001, //     andi v0, v0, 1
        0xa0c20002, //     sb   v0, 2(a2)
        0xa0c2000a, //     sb   v0, 10(a2)
        0x00041242, //     srl  v0, a0, 9         vibration
        0x30420001, //     andi v0, v0, 1
        0xa0c20003, //     sb   v0, 3(a2)
        0xa0c2000b, //     sb   v0, 11(a2)
        0xa0c2fffc, //     sb   v0, -4(a2)        vibration copy (800ff828)
        0x00041282, //     srl  v0, a0, 10        sound
        0x30420001, //     andi v0, v0, 1
        0xa0c20004, //     sb   v0, 4(a2)
        j(UBT),     //     j    UBT
        0xa0c2000c, //     sb   v0, 12(a2)
        NOP,
      ),
    },
    {
      addr: 0x800f34a0, why: "pack: menu -> settings word, now with Permadeath (bit 14); then UB's tail",
      from: word(
        0x3c068009, 0x2402ffe3, 0x3c058010, 0x8cc37540, 0x80a4f82c, 0x24a5f82c, 0x00621824, 0x24020005,
        0x00441023, 0x30420007, 0x00021080, 0x00621825, 0x2404ff1f, 0x00641824, 0x80a20001, 0x2404feff,
        0x30420007, 0x00021140, 0x00621825, 0x00641824, 0x80a20002, 0x2404fdff, 0x30420001, 0x00021200,
        0x00621825, 0x00641824, 0x80a20003, 0x2404fbff, 0x30420001, 0x00021240, 0x00621825, 0x80a20004,
        0x00641824, 0x30420001, 0x00021280, 0x00621825, 0x03e00008, 0xacc37540,
      ),
      to: word(
        0x3c068009, //     lui  a2, 0x8009
        0x3c058010, //     lui  a1, 0x8010
        0x8cc37540, //     lw   v1, 0x7540(a2)    settings word
        0x24a5f82c, //     addiu a1, a1, -2004    a1 = 800ff82c
        0x2402b803, //     li   v0, ~0x47fc       clear bits 2-10 and 14
        0x00621824, //     and  v1, v1, v0
        0x80a20000, //     lb   v0, 0(a1)         cursor speed
        0x24040005, //     li   a0, 5
        0x00821023, //     subu v0, a0, v0
        0x80a40001, //     lb   a0, 1(a1)         message speed
        0x00021080, //     sll  v0, v0, 2
        0x00621825, //     or   v1, v1, v0
        0x00042140, //     sll  a0, a0, 5
        0x80a20002, //     lb   v0, 2(a1)         navigation
        0x00641825, //     or   v1, v1, a0
        0x00021200, //     sll  v0, v0, 8
        0x80a40003, //     lb   a0, 3(a1)         vibration
        0x00621825, //     or   v1, v1, v0
        0x00042240, //     sll  a0, a0, 9
        0x80a20004, //     lb   v0, 4(a1)         sound
        0x00641825, //     or   v1, v1, a0
        0x00021280, //     sll  v0, v0, 10
        0x80a40005, //     lb   a0, 5(a1)         Permadeath (0 = ON, 1 = OFF)
        0x00621825, //     or   v1, v1, v0
        0x38840001, //     xori a0, a0, 1         1 = ON
        0x00042380, //     sll  a0, a0, 14
        0x00641825, //     or   v1, v1, a0
        0x03e00008, //     jr   ra
        0xacc37540, //     sw   v1, 0x7540(a2)
        // UBT: the rest of the unpack body
        0x00041382, //     srl  v0, a0, 14        Permadeath
        0x30420001, //     andi v0, v0, 1
        0x38420001, //     xori v0, v0, 1         0 = ON, 1 = OFF
        0xa0c20005, //     sb   v0, 5(a2)
        0x03e00008, //     jr   ra
        0xa0c2000d, //     sb   v0, 13(a2)
        NOP, NOP, NOP,
      ),
    },
    {
      addr: 0x800f37f4, why: "unpack: settings word -> menu via UB; then helper code and new data",
      from: word(
        0x3c028009, 0x3c068010, 0x24030005, 0x8c447540, 0x3c058010, 0x00041082, 0x30420007, 0x00621823,
        0xa0c3f82c, 0x24c6f82c, 0xa0a3f834, 0x00041942, 0x30630007, 0x24a5f834, 0x00041202, 0x30420001,
        0xa0c30001, 0xa0a30001, 0x00041a42, 0x30630001, 0x00042282, 0x30840001, 0xa0c20002, 0xa0a20002,
        0xa0c30003, 0xa0a30003, 0xa0c40004, 0x03e00008, 0xa0a40004,
      ),
      to: Buffer.concat([
        word(
          0x3c028009, //   lui  v0, 0x8009
          j(UB),      //   j    UB
          0x8c447540, //   lw   a0, 0x7540(v0)    settings word
          // CAVE (800f3800): row 5 uses row 3's text sprite slot; rows 0-4 unchanged
          0x2a010005, //   slti at, s0, 5
          0x14200002, //   bne  at, zero, done
          0x8c430028, //   lw   v1, 40(v0)       (delay slot: normal slot)
          0x8e430034, //   lw   v1, 52(s2)       row 5: Vibration's slot
          0x03e00008, //   done: jr ra
          NOP,
        ),
        str("Permadeath", 12), // LABEL (800f3818)
        ptrs([0x800db5cc, 0x800db5bc, 0x800db5b0, 0x800db5a4, 0x800db594, LABEL, 0x800db584, 0x800db580]), // LIST
        ptrs([0x800db5fc, 0x800db5fc, 0x800db5ec, 0x800db5ec, 0x800db5dc, ON_OFF]), // VALUES
        word(NOP, NOP, NOP),
      ]),
    },
  ],
};
