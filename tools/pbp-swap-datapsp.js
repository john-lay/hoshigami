// Replace a PBP's DATA.PSP (the boot module) with the one from another PBP, keeping everything else.
// Why: PSXPackager embeds an encrypted "~PSP" module named "simple" that Adrenaline (PS Vita) rejects
// with 80020148; EBOOTs that work there carry the classic unencrypted popstation ELF loader.
// DATA.PSAR is self-contained (its internal offsets are relative to its own start), so it can move;
// it's re-aligned to a 0x10000 boundary like the originals.
// usage: node tools/pbp-swap-datapsp.js <in.pbp> <donor.pbp> <out.pbp>
const fs = require("fs");
const [inF, donorF, outF] = process.argv.slice(2);
const hdr = (fd) => { const h = Buffer.alloc(40); fs.readSync(fd, h, 0, 40, 0); return [...Array(8)].map((_, i) => h.readUInt32LE(8 + 4 * i)); };
const fin = fs.openSync(inF, "r"), fdo = fs.openSync(donorF, "r");
const size = fs.fstatSync(fin).size, o = hdr(fin), d = hdr(fdo);
const read = (fd, a, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, a); return b; };
const front = read(fin, 0, o[6]);                         // header + SFO + icons + pics, unchanged
const dataPsp = read(fdo, d[6], d[7] - d[6]);
if (dataPsp.readUInt32BE(0) !== 0x7f454c46) throw new Error("donor DATA.PSP isn't a plain ELF");
const psarAt = Math.ceil((o[6] + dataPsp.length) / 0x10000) * 0x10000;
front.writeUInt32LE(psarAt, 8 + 4 * 7);                    // new DATA.PSAR offset
const out = fs.openSync(outF, "w");
fs.writeSync(out, front, 0, front.length, 0);
fs.writeSync(out, dataPsp, 0, dataPsp.length, o[6]);
const pad = Buffer.alloc(psarAt - o[6] - dataPsp.length); fs.writeSync(out, pad, 0, pad.length, o[6] + dataPsp.length);
const chunk = Buffer.alloc(1 << 22);
for (let s = o[7], t = psarAt; s < size;) { const n = fs.readSync(fin, chunk, 0, chunk.length, s); fs.writeSync(out, chunk, 0, n, t); s += n; t += n; }
fs.closeSync(out);
console.log(`DATA.PSP ${o[7] - o[6]} -> ${dataPsp.length} bytes (ELF); DATA.PSAR at 0x${psarAt.toString(16)}; wrote ${outF}`);
