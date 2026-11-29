// Goal 4B: a new shop coin gives 2 casts per battle instead of 1.
// See docs/notes/coins.md ("Starting casts").
//
// Casts per battle ≈ MCP ÷ CPC, and a fresh shop coin usually had MCP = CPC (1 cast). Each coin's
// starting MCP (catalogue byte +7) becomes 2 × CPC, capped at the coin's potential so the game's own
// rule (MCP never above potential) still holds, and never lowered. CP starts full: buying copies MCP
// into CP. tools/gen-coin-casts.js writes the list of changed coins to patches/data/coin-casts.json.
//
// Not covered: a level-up still resets MCP and CPC to the level's base values (MCP = CPC, 1 cast).

const coins = require("./data/coin-casts.json");

module.exports = {
  name: "coin-casts",
  file: "SHOP.BIN",
  base: 0x800da258,
  patches: coins.map((c) => ({
    addr: c.addr,
    why: `tier ${c.tier} coin ${c.slot}: MCP ${c.from} -> ${c.to} (CPC ${c.cpc}, potential ${c.pot})`,
    from: Buffer.from([c.from]),
    to: Buffer.from([c.to]),
  })),
};
