// Goal 4B: generate patches/data/coin-casts.json — shop coins start with MCP = 2 × CPC (2 casts),
// never above the coin's potential and never below its original MCP.
// Coin catalogue: SHOP.BIN 800f6ed4, 6 tiers × 35 coins × 16 bytes (+6 potential, +7 MCP, +8 CPC).
// usage: node tools/gen-coin-casts.js   (reads out/disc/SHOP.BIN)
const fs = require("fs");
const B = 0x800da258, CAT = 0x800f6ed4, CASTS = 2;
const b = fs.readFileSync(__dirname + "/../out/disc/SHOP.BIN");
const runs = [];
for (let t = 0; t < 6; t++) for (let i = 0; i < 35; i++) {
  const a = CAT + (t * 35 + i) * 16, o = a - B;
  const pot = b[o + 6], mcp = b[o + 7], cpc = b[o + 8];
  if (!cpc) continue;
  const want = Math.max(mcp, Math.min(CASTS * cpc, pot));
  if (want !== mcp) runs.push({ addr: a + 7, tier: t, slot: i, from: mcp, to: want, cpc, pot });
}
fs.writeFileSync(__dirname + "/../patches/data/coin-casts.json", JSON.stringify(runs, null, 0).replace(/},{/g, "},\n{"));
console.log(runs.length, "coins changed");
