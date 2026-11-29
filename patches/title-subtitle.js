// Goal 5: the title screen's Japanese tagline (沈みゆく蒼き大地) is replaced by the subtitle "REFORGED".
// See docs/notes/title-screen.md.
//
// The title background is one 320x240 picture in TITLE.D: two 8-bit 160x240 TIMs (0x9e8, 0xa208),
// each with its own 256-colour palette. tools/title/make_reforged.py paints the new picture and
// tools/title/make_tim.py writes it back: unchanged pixels keep their palette index, new colours go
// into palette entries the original never used. The result is a list of changed byte runs in
// patches/data/title-subtitle.json. TITLE.D is a data file, so "addresses" are offsets + 0x80000000.

const runs = require("./data/title-subtitle.json");

module.exports = {
  name: "title-subtitle",
  file: "TITLE.D",
  base: 0x80000000,
  ram: false, // not loaded at a fixed address: build.js --ram must never write these runs
  patches: runs.map((r, i) => ({
    addr: r.addr,
    why: `title subtitle run ${i + 1}/${runs.length}`,
    from: Buffer.from(r.from, "hex"),
    to: Buffer.from(r.to, "hex"),
  })),
};
