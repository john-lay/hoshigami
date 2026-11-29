// Goal 4A, part 2: rare seals as story-battle rewards, about a chapter before the shops sell them.
// Each battle header (STG.DAT, section 0) has two bonus-item slots (+0x18, +0x1a; shown on the victory
// screen) and two hidden pickups (+0x1c, +0x1e). Every story battle leaves +0x1a empty (-1), so the seal
// goes there and nothing is removed. Battles exist more than once on the disc (story routes): every file
// with the same four item IDs gets the seal.  usage: node tools/gen-seal-rewards.js
const fs = require("fs");
const stg = fs.readFileSync(__dirname + "/../out/disc/STG.DAT");
const REWARDS = [
  // [battle, chapter, its four item IDs (bonus 1, bonus 2, hidden 1, hidden 2), seal id, seal name]
  ["Clair Mountains", 2, [228, -1, 132, 246], 260, "Ell Emblem"],
  ["Savah Canal", 2, [200, -1, 67, 195], 257, "Harmony"],
  ["Fort Yugo", 2, [35, -1, 19, 133], 268, "Tys Emblem"],
  ["Queld", 2, [134, -1, 235, 1007], 267, "Death"],
  ["Echo Forest", 3, [137, -1, 219, 36], 264, "Tys Crest"],
  ["Mount Tesina", 3, [20, -1, 236, 171], 259, "Life"],
  ["Inside Temple of Water", 3, [1026, -1, 234, 233], 258, "Halo"],
];
const out = [];
for (const [battle, ch, ids, seal, sealName] of REWARDS) {
  const files = [];
  for (let n = 0; n * 0x80000 < stg.length; n++) {
    const X = n * 0x80000, w = stg.readUInt32LE(X);
    if ((w >>> 24) !== 0x43) continue;
    const H = X + stg.readUInt32LE(X + 4);
    if ([0x18, 0x1a, 0x1c, 0x1e].every((k, i) => stg.readInt16LE(H + k) === ids[i])) {
      files.push(n); out.push({ addr: 0x80000000 + H + 0x1a, battle, chapter: ch, file: n, seal, sealName });
    }
  }
  if (!files.length) throw new Error(`${battle}: no stage file matches ${ids}`);
  console.log(`ch${ch} ${battle.padEnd(24)} + ${sealName.padEnd(11)} files ${files.join(", ")}`);
}
fs.writeFileSync(__dirname + "/../patches/data/seal-rewards.json", JSON.stringify(out, null, 0).replace(/},{/g, "},\n{"));
