// Compose TITLE.D's two 160x240 8bpp TIMs (0x9e8 left, 0xa208 right) into one 320x240 PNG.
// usage: node tools/title-bg.js <out.png> [scale] [TITLE.D path]
const fs = require("fs"), zlib = require("zlib");
const [out, scaleArg, srcArg] = process.argv.slice(2); const SC = +(scaleArg || 1);
const b = fs.readFileSync(srcArg || "d:/Repo/hoshigami/out/disc/TITLE.D");
const c15 = (v) => { const r = (v & 31) << 3, g = ((v >> 5) & 31) << 3, bl = ((v >> 10) & 31) << 3; return [r | r >> 5, g | g >> 5, bl | bl >> 5, 255]; };
function tim(o) { let p = o + 8; const len = b.readUInt32LE(p); const clut = []; for (let i = 0; i < 256; i++) clut.push(c15(b.readUInt16LE(p + 12 + 2 * i))); p += len;
  const w16 = b.readUInt16LE(p + 8), h = b.readUInt16LE(p + 10); return { w: w16 * 2, h, at: (x, y) => clut[b[p + 12 + y * w16 * 2 + x]] }; }
const L = tim(0x9e8), R = tim(0xa208); const W = 320 * SC, H = 240 * SC;
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = (x / SC) | 0, sy = (y / SC) | 0; const c = sx < 160 ? L.at(sx, sy) : R.at(sx - 160, sy); c.forEach((v, k) => (raw[y * (W * 4 + 1) + 1 + x * 4 + k] = v)); }
const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = ~0; for (const x of buf) c = t[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log(out, W + "x" + H);
