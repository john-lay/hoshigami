// tim2png.js <file> <offset hex> <out.png> [clut index]  — convert a PS1 TIM to PNG (alpha 0 for colour 0x0000).
const fs = require("fs"), zlib = require("zlib");
const [file, offHex, out, clutArg] = process.argv.slice(2);
const b = fs.readFileSync(file); let o = parseInt(offHex, 16);
const fl = b.readUInt32LE(o + 4); let p = o + 8; let clut = null, cw = 0;
const c15 = (v) => { const r = (v & 31) << 3, g = ((v >> 5) & 31) << 3, bl = ((v >> 10) & 31) << 3; return [r | r >> 5, g | g >> 5, bl | bl >> 5, v === 0 ? 0 : 255]; };
if (fl & 8) { const len = b.readUInt32LE(p); cw = b.readUInt16LE(p + 8); const ch = b.readUInt16LE(p + 10); const ci = +(clutArg || 0); clut = []; for (let i = 0; i < cw; i++) clut.push(c15(b.readUInt16LE(p + 12 + 2 * (ci * cw + i)))); p += len; }
const w16 = b.readUInt16LE(p + 8), h = b.readUInt16LE(p + 10), d = p + 12; const bpp = [4, 8, 16, 24][fl & 3];
const w = w16 * 16 / bpp; const px = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  let rgba; const row = d + y * w16 * 2;
  if (bpp === 4) { const v = b[row + (x >> 1)]; rgba = clut[(x & 1) ? v >> 4 : v & 15]; }
  else if (bpp === 8) rgba = clut[b[row + x]];
  else if (bpp === 16) rgba = c15(b.readUInt16LE(row + 2 * x));
  else rgba = [b[row + 3 * x], b[row + 3 * x + 1], b[row + 3 * x + 2], 255];
  rgba.forEach((c, k) => (px[(y * w + x) * 4 + k] = c));
}
const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = ~0; for (const x of buf) c = t[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log(out, `${w}x${h} ${bpp}bpp`);
