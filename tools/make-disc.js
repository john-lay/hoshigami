// Build a fully patched disc image (all patches/*.js) with correct EDC/ECC, for EBOOTs and releases.
//
//   node tools/make-disc.js            -> out/release/Hoshigami Reforged (Track 1..5).bin + .cue
//
// Track 1 is copied and every patch is written into its Mode 2 sectors; each touched sector then
// gets its EDC (and, for Form 1, its P/Q ECC) recomputed, which a PPF can't do. The four CD-audio
// tracks are copied unchanged. Before patching, the EDC/ECC code is checked against untouched
// sectors of the original disc: it must reproduce them bit for bit.

const fs = require("fs");
const path = require("path");
const { loadSets, resolve, ROOT } = require("./build.js");
const { Disc } = require("./iso.js");

const RAW = 2352, USER = 2048;
const SRC_DIR = path.join(ROOT, "game", "Hoshigami - Ruining Blue Earth");
const SRC = (n) => path.join(SRC_DIR, `Hoshigami - Ruining Blue Earth (Track ${n}).bin`);
const OUT_DIR = path.join(ROOT, "out", "release");
const NAME = "Hoshigami Reforged";
const OUT = (n) => path.join(OUT_DIR, `${NAME} (Track ${n}).bin`);

// ---- EDC / ECC (CD-ROM, as in ECM tools) ----
const eccF = new Uint8Array(256), eccB = new Uint8Array(256), edcLut = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  const j = ((i << 1) ^ (i & 0x80 ? 0x11d : 0)) & 0xff;
  eccF[i] = j; eccB[i ^ j] = i;
  let e = i; for (let k = 0; k < 8; k++) e = (e >>> 1) ^ (e & 1 ? 0xd8018001 : 0);
  edcLut[i] = e >>> 0;
}
const edc = (buf, start, len) => { let e = 0; for (let i = start; i < start + len; i++) e = (e >>> 8) ^ edcLut[(e ^ buf[i]) & 0xff]; return e >>> 0; };
function eccBlock(s, majorCount, minorCount, majorMult, minorInc, dest) {
  const size = majorCount * minorCount;
  for (let major = 0; major < majorCount; major++) {
    let index = (major >> 1) * majorMult + (major & 1), a = 0, b = 0;
    for (let minor = 0; minor < minorCount; minor++) {
      const t = s[0x0c + index]; index += minorInc; if (index >= size) index -= size;
      a ^= t; b ^= t; a = eccF[a];
    }
    a = eccB[eccF[a] ^ b];
    s[dest + major] = a; s[dest + major + majorCount] = a ^ b;
  }
}
// Recompute a Mode 2 sector's EDC and ECC in place (s = 2352-byte Buffer).
function fixSector(s) {
  const form2 = (s[0x12] & 0x20) !== 0;
  if (form2) { s.writeUInt32LE(edc(s, 0x10, 0x91c), 0x92c); return; }
  s.writeUInt32LE(edc(s, 0x10, 0x808), 0x818);
  const hdr = s.subarray(0x0c, 0x10); const save = Buffer.from(hdr); hdr.fill(0);   // Mode 2: address zeroed for ECC
  eccBlock(s, 86, 24, 2, 86, 0x81c);
  eccBlock(s, 52, 43, 86, 88, 0x8c8);
  save.copy(s, 0x0c);
}

function selfTest(img, sectors) {
  let checked = 0;
  for (const lba of sectors) {
    const orig = img.subarray(lba * RAW, (lba + 1) * RAW);
    if (orig[0x0f] !== 2) continue;
    const s = Buffer.from(orig); fixSector(s);
    if (!s.equals(orig)) throw new Error(`EDC/ECC self-test failed on sector ${lba}`);
    checked++;
  }
  return checked;
}

function main() {
  const disc = new Disc();
  const { out, errors } = resolve(disc, loadSets());
  if (errors.length) { errors.forEach((e) => console.error("ERR " + e)); process.exit(1); }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const img = fs.readFileSync(SRC(1));
  const total = img.length / RAW;
  const sample = [16, 17, 18, 1000, 5000, 20000, total - 200].filter((x) => x < total);
  console.log(`EDC/ECC self-test: ${selfTest(img, sample)} original sectors reproduced exactly`);

  const touched = new Set();
  for (const r of out) {
    const bytes = r.p.to;
    for (let i = 0; i < bytes.length;) {
      const o = r.off + i, sec = Math.floor(o / USER), within = o % USER, n = Math.min(bytes.length - i, USER - within);
      const lba = r.lba + sec, at = lba * RAW + 24 + within;
      bytes.copy(img, at, i, i + n); touched.add(lba); i += n;
    }
  }
  for (const lba of touched) fixSector(img.subarray(lba * RAW, (lba + 1) * RAW));
  fs.writeFileSync(OUT(1), img);
  console.log(`Track 1: ${out.length} patches, ${touched.size} sectors re-sealed -> ${path.relative(ROOT, OUT(1))}`);

  for (let n = 2; n <= 5; n++) fs.copyFileSync(SRC(n), OUT(n));
  const cue = fs.readFileSync(path.join(SRC_DIR, "Hoshigami - Ruining Blue Earth.cue"), "utf8")
    .replace(/Hoshigami - Ruining Blue Earth \(Track/g, `${NAME} (Track`);
  fs.writeFileSync(path.join(OUT_DIR, `${NAME}.cue`), cue);
  console.log(`wrote ${path.relative(ROOT, path.join(OUT_DIR, NAME + ".cue"))} with 5 tracks`);
}

main();
