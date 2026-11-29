// Goal 4D step 2: coin help in the tutorial (Option -> Tutorial -> Coin's Statistics), see
// docs/notes/tutorial.md. The tutorial's text pages are 4bpp pictures in TU/T0.CAT; two panels
// are redrawn with extra text by tools/tutorial/make_coin_help.py, which writes the changed byte
// runs to patches/data/tutorial-coin-help.json. TU/T0.CAT is a data file: addresses = offset + 0x80000000.

const runs = require("./data/tutorial-coin-help.json");

module.exports = {
  name: "tutorial-coin-help",
  file: "TU/T0.CAT",
  base: 0x80000000,
  ram: false,
  patches: runs.map((r, i) => ({
    addr: r.addr,
    why: `tutorial coin help run ${i + 1}/${runs.length}`,
    from: Buffer.from(r.from, "hex"),
    to: Buffer.from(r.to, "hex"),
  })),
};
