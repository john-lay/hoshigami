// List every battle stage's item pickups (STG.DAT): file index, 2 visible + 2 hidden items, named.
// Item IDs < 1000 index the item table (SLUS 80010efc, 28 bytes, +0 name pointer); >= 1000 are coins
// (1000 + index into the stage's coin table, the last section). Header = section 0: +0x18/+0x1a visible,
// +0x1c/+0x1e hidden. usage: node tools/stg-items.js [--json]
const fs = require("fs");
const stg = fs.readFileSync(__dirname + "/../out/disc/STG.DAT");
const slus = fs.readFileSync(__dirname + "/../out/disc/SLUS_013.75");
const S = (a) => a - 0x80010000 + 0x800;
const cstr = (a) => { let o = S(a), s = ""; while (slus[o]) s += String.fromCharCode(slus[o++]); return s; };
const itemName = (id) => cstr(slus.readUInt32LE(S(0x80010efc) + id * 28));
const ram = fs.readFileSync(__dirname + "/../out/ram/seitan1.bin");   // coin family names (RAM table 8009468c)
const coinName = (rec) => { const fam = ["Bon", "Gr", "Ga", "Bl", "La", "Ze"]; return `coin e${rec[1]} L${rec[2] + 1} pot${rec[3]}`; };
const out = [];
for (let n = 0; n * 0x80000 < stg.length; n++) {
  const X = n * 0x80000, w = stg.readUInt32LE(X);
  if ((w >>> 24) !== 0x43) continue;
  const cnt = w & 0xff, H = X + stg.readUInt32LE(X + 4), T = X + stg.readUInt32LE(X + 4 * cnt);
  const items = [0x18, 0x1a, 0x1c, 0x1e].map((k, slot) => {
    const id = stg.readInt16LE(H + k);
    const name = id < 0 ? "-" : id >= 1000 ? coinName(stg.subarray(T + (id - 1000) * 12, T + (id - 1000) * 12 + 12)) : itemName(id);
    return { slot: slot < 2 ? "visible" : "hidden", addr: 0x80000000 + H + k, id, name };
  });
  out.push({ file: n, items });
}
if (process.argv.includes("--json")) console.log(JSON.stringify(out));
else for (const f of out) console.log(String(f.file).padStart(3), f.items.map((i) => `${i.slot[0]}:${i.name}(${i.id})`).join(" | "));
