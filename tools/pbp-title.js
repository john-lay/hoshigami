// Set the XMB title (PARAM.SFO TITLE) of a PBP in place.  usage: node tools/pbp-title.js <file.pbp> "<title>"
const fs = require("fs");
const [file, title] = process.argv.slice(2);
const fd = fs.openSync(file, "r+"); const h = Buffer.alloc(16); fs.readSync(fd, h, 0, 16, 0);
const sfoAt = h.readUInt32LE(8), sfoLen = h.readUInt32LE(12) - sfoAt;
const sfo = Buffer.alloc(sfoLen); fs.readSync(fd, sfo, 0, sfoLen, sfoAt);
const keyT = sfo.readUInt32LE(8), dataT = sfo.readUInt32LE(12), cnt = sfo.readUInt32LE(16);
for (let i = 0; i < cnt; i++) {
  const e = 20 + 16 * i, k = keyT + sfo.readUInt16LE(e);
  if (sfo.toString("latin1", k, sfo.indexOf(0, k)) !== "TITLE") continue;
  const max = sfo.readUInt32LE(e + 8), at = dataT + sfo.readUInt32LE(e + 12), v = Buffer.from(title + "\0", "utf8");
  if (v.length > max) throw new Error(`title too long (${v.length} > ${max})`);
  sfo.fill(0, at, at + max); v.copy(sfo, at); sfo.writeUInt32LE(v.length, e + 4);
  fs.writeSync(fd, sfo, 0, sfoLen, sfoAt); console.log(`TITLE = "${title}"`); process.exit(0);
}
throw new Error("no TITLE in PARAM.SFO");
