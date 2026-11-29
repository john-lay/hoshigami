// Goal 4A follow-up: the coin shop's line after buying a seal pointed players at the Towers
// ("Thanks a lot! / You can find a lot of seals / inside the towers."). The shops now sell the
// rare seals (seal-stock.js), so the shopkeeper takes the credit instead.
//
// The two lines are separate zero-terminated strings in SHOP.BIN, each replaced in place:
// 800da9e4 has 28 bytes (27 characters + terminator), 800daa00 has 20 (19 + terminator).

const { str } = require("../tools/patchlib.js");

module.exports = {
  name: "shop-seal-line",
  file: "SHOP.BIN",
  base: 0x800da258,
  requires: ["seal-stock"],
  patches: [
    { addr: 0x800da9e4, why: "shopkeeper line 2", from: str("You can find a lot of seals", 28), to: str("I climbed every tower for", 28) },
    { addr: 0x800daa00, why: "shopkeeper line 3", from: str("inside the towers.", 20), to: str("those seals. Enjoy!", 20) },
  ],
};
