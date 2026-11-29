// Goal 4 follow-up: the hidden coin in "Inside Temple of Earth" (chapter 6) becomes a finished Forbidden
// coin, so a story-only player gets one Forbidden coin late in the game without heavy engraving.
// See docs/notes/coins.md ("Coins from story battles").
//
// STG.DAT holds one 0x80000-byte file per battle stage. The Temple of Earth battle exists three
// times: files 33, 293 and 315. Its hidden item 1014 is coin-table index 14:
//   - files 293 and 315: a Gain (Earth, level 4, potential 160, MCP 100, CPC 80);
//   - file 33: the table ends at index 13, so the slot is zeros (no coin). File 315 is file 33 with
//     exactly this 12-byte record added (nothing else differs), so writing it there matches the
//     developers' own fix.
// The new record is Galema (Earth, level 5) as a level-up to Forbidden makes it: potential 160,
// MCP = CP = CPC = POT = 160, RC 100, RNG 0, AOE 0, SR 100 (base stats at SLUS 8008afa8 + 4 × 7;
// the level-up sets CPC and POT to MCP). A once-per-battle spell that uses the whole turn.
// STG.DAT is a data file: "addresses" are file offsets + 0x80000000.

const hex = (s) => Buffer.from(s.replace(/ /g, ""), "hex");
const GAIN = hex("01 02 03 a0 64 64 50 50 06 01 64 82");
const EMPTY = Buffer.alloc(12);
const GALEMA = hex("01 02 04 a0 a0 a0 a0 64 00 00 64 a0");

module.exports = {
  name: "forbidden-gain",
  file: "STG.DAT",
  base: 0x80000000,
  ram: false,
  patches: [
    { addr: 0x810bd3a0, why: "Temple of Earth (file 33): add the missing hidden coin as Galema", from: EMPTY, to: GALEMA },
    { addr: 0x892bd308, why: "Temple of Earth (file 293): hidden Gain -> Galema", from: GAIN, to: GALEMA },
    { addr: 0x89dbd3a0, why: "Temple of Earth (file 315): hidden Gain -> Galema", from: GAIN, to: GALEMA },
  ],
};
