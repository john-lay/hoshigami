// SHOP.BIN's size in the disc's directory, raised to its full 67 sectors (goal 8d step 2).
// The game finds its overlays by name (CdSearchFile, "\SHOP.BIN;1" in SLUS) and loads
// exactly the size the directory gives. SHOP.BIN is 136,828 bytes, so the last 388 bytes of
// its last sector (zeros on the disc) never reached RAM. With the size at 137,216 they load
// at 800fb8d4-800fba57 and can hold code and text. Nothing on the disc moves: GAME.BIN
// starts at the next sector (LBA 101) either way. See docs/notes/workflow.md, "Sector slack".
//
// The directory record is in the root directory (LBA 22), at byte 1118: the size is stored
// little-endian at +10 and big-endian at +14.

const OLD = 136828, NEW = 137216; // NEW = 67 * 2048
const le = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const be = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v); return b; };

module.exports = {
  name: "shop-size",
  sectors: true,
  patches: [
    { lba: 22, at: 1118 + 10, why: "SHOP.BIN size (little-endian): load all 67 sectors", from: le(OLD), to: le(NEW) },
    { lba: 22, at: 1118 + 14, why: "SHOP.BIN size (big-endian)", from: be(OLD), to: be(NEW) },
  ],
};
