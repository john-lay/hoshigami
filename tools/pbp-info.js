// Inspect a PBP (EBOOT): section sizes, PARAM.SFO fields, and whether given PNGs are embedded.
// usage: node tools/pbp-info.js <file.pbp> [resource dir with ICON0/PIC0/PIC1.PNG]
const fs = require("fs"), path = require("path");
const [file, resDir] = process.argv.slice(2);
const fd = fs.openSync(file, "r"); const head = Buffer.alloc(40); fs.readSync(fd, head, 0, 40, 0);
if (head.readUInt32BE(0) !== 0x00504250) throw new Error("not a PBP");
const names = ["PARAM.SFO", "ICON0.PNG", "ICON1.PMF", "PIC0.PNG", "PIC1.PNG", "SND0.AT3", "DATA.PSP", "DATA.PSAR"];
const offs = names.map((_, i) => head.readUInt32LE(8 + 4 * i)); offs.push(fs.fstatSync(fd).size);
const read = (i) => { const b = Buffer.alloc(offs[i + 1] - offs[i]); fs.readSync(fd, b, 0, b.length, offs[i]); return b; };
names.forEach((n, i) => console.log(n.padEnd(10), offs[i + 1] - offs[i]));
const sfo = read(0), keyT = sfo.readUInt32LE(8), dataT = sfo.readUInt32LE(12), cnt = sfo.readUInt32LE(16);
for (let i = 0; i < cnt; i++) {
  const e = 20 + 16 * i, key = sfo.toString("latin1", keyT + sfo.readUInt16LE(e), sfo.indexOf(0, keyT + sfo.readUInt16LE(e)));
  const fmt = sfo.readUInt16LE(e + 2), len = sfo.readUInt32LE(e + 4), max = sfo.readUInt32LE(e + 8), at = dataT + sfo.readUInt32LE(e + 12);
  const val = fmt === 0x0404 ? sfo.readUInt32LE(at) : JSON.stringify(sfo.toString("utf8", at, at + len).replace(/\0+$/, ""));
  console.log(`  ${key} = ${val}${fmt !== 0x0404 ? ` (max ${max})` : ""}`);
}
if (resDir) for (const [n, i] of [["ICON0.PNG", 1], ["PIC0.PNG", 3], ["PIC1.PNG", 4]]) {
  const mine = fs.readFileSync(path.join(resDir, n)); console.log(n, read(i).equals(mine) ? "embedded: identical to ours" : "DIFFERENT from ours");
}
