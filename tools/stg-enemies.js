// List every STG.DAT stage's enemy roster (goal 7b). Enemy records are 0x98 bytes, the same
// layout as the roster at 800975d0, in the second-last section; the list ends at the first
// record whose flags (+24) are 0. Unique characters have ids (+0x3c) below 1000; generic
// soldiers have 1000+. Header +16 is the level-boost cap (0 on Tower floors).
// usage: node tools/stg-enemies.js [file...]   (no args: summary of all stages)
const fs = require("fs");
const stg = fs.readFileSync(__dirname + "/../out/disc/STG.DAT");

function stage(n) {
  const X = n * 0x80000;
  if (X >= stg.length) return null;
  const w = stg.readUInt32LE(X);
  if (w >>> 24 !== 0x43) return null;
  const count = w & 0xff;
  const off = (i) => X + stg.readUInt32LE(X + 4 + 4 * i);
  const H = off(0), R = off(count - 2);
  const units = [];
  for (let o = R; o + 0x98 <= off(count - 1) && stg.readUInt32LE(o + 24); o += 0x98) {
    units.push({ addr: o, flags: stg.readUInt32LE(o + 24), id: stg.readUInt16LE(o + 0x3c),
      name: stg.toString("latin1", o + 4, o + 20).replace(/\0.*/s, ""), level: stg.readInt16LE(o + 86) });
  }
  return { n, cap: stg.readInt16LE(H + 16), units, recEnd: off(count - 1), R };
}
module.exports = { stage, stg };

if (require.main === module) {
  const args = process.argv.slice(2).map(Number);
  for (let n = 0; n * 0x80000 < stg.length; n++) {
    if (args.length && !args.includes(n)) continue;
    const s = stage(n);
    if (!s) continue;
    let tail = 0;
    for (let i = s.units.length - 1; i >= 0 && s.units[i].id >= 1000; i--) tail++;
    const named = s.units.filter((u) => u.id < 1000).map((u) => u.name).join(",");
    if (args.length) s.units.forEach((u, i) => console.log(i, u.name.padEnd(12), "id", u.id, "flags", u.flags.toString(16), "lv", u.level));
    else console.log(`file ${String(n).padStart(3)} cap ${String(s.cap).padStart(3)} enemies ${String(s.units.length).padStart(2)} genericTail ${String(tail).padStart(2)}  named: ${named}`);
  }
}
