// GAME.BIN's size in the disc's directory, raised to its full 142 sectors, so the last 668
// bytes of its last sector load at 80120fbc-80121257 and can hold code (battle-restart.js).
// Same trick as shop-size.js; see docs/notes/workflow.md, "Sector slack".
// The directory record is in the root directory (LBA 22), at byte 608.

const OLD = 290148, NEW = 290816; // NEW = 142 * 2048
const le = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const be = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v); return b; };

module.exports = {
  name: "game-size",
  sectors: true,
  patches: [
    { lba: 22, at: 608 + 10, why: "GAME.BIN size (little-endian): load all 142 sectors", from: le(OLD), to: le(NEW) },
    { lba: 22, at: 608 + 14, why: "GAME.BIN size (big-endian)", from: be(OLD), to: be(NEW) },
  ],
};
