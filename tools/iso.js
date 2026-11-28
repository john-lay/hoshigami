#!/usr/bin/env node
// Read the ISO 9660 file system on the game's Track 1 (raw 2352-byte sectors).
//
//   node tools/iso.js list                    list every file: LBA, size, path
//   node tools/iso.js find <hex>              which files contain these bytes, and where
//   node tools/iso.js extract <path> [out]    copy one file out (default out/disc/<path>)
//
// Data is read from Mode 2 Form 1 sectors (2048 user bytes at offset 24),
// falling back to Mode 1 (offset 16).

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const BIN = path.join(ROOT, "game", "Hoshigami - Ruining Blue Earth", "Hoshigami - Ruining Blue Earth (Track 1).bin");
const RAW = 2352, USER = 2048;

class Disc {
  constructor(file = BIN) {
    this.fd = fs.openSync(file, "r");
    const hdr = Buffer.alloc(16);
    fs.readSync(this.fd, hdr, 0, 16, 16 * RAW);
    this.dataOffset = hdr[15] === 2 ? 24 : 16; // sector mode byte
  }

  sector(lba) {
    const b = Buffer.alloc(USER);
    fs.readSync(this.fd, b, 0, USER, lba * RAW + this.dataOffset);
    return b;
  }

  read(lba, size) {
    const out = Buffer.alloc(size);
    for (let o = 0; o < size; o += USER) this.sector(lba + o / USER).copy(out, o, 0, Math.min(USER, size - o));
    return out;
  }

  // Walk the directory tree from the primary volume descriptor (sector 16).
  files() {
    const pvd = this.sector(16);
    const rootRec = pvd.slice(156, 156 + 34);
    const out = [];
    const walk = (lba, size, prefix) => {
      const data = this.read(lba, size);
      for (let o = 0; o < data.length;) {
        const len = data[o];
        if (len === 0) { o = (Math.floor(o / USER) + 1) * USER; continue; } // records don't cross sectors
        const extLba = data.readUInt32LE(o + 2), extSize = data.readUInt32LE(o + 10);
        const flags = data[o + 25], nameLen = data[o + 32];
        const name = data.slice(o + 33, o + 33 + nameLen).toString("latin1");
        o += len;
        if (name === "\0" || name === "\x01") continue; // . and ..
        const clean = name.replace(/;1$/, "");
        if (flags & 2) walk(extLba, extSize, `${prefix}${clean}/`);
        else out.push({ path: prefix + clean, lba: extLba, size: extSize });
      }
    };
    walk(rootRec.readUInt32LE(2), rootRec.readUInt32LE(10), "");
    return out;
  }
}

function main() {
  const [cmd, arg, arg2] = process.argv.slice(2);
  const d = new Disc();
  const files = d.files();
  if (cmd === "list") {
    for (const f of files) console.log(`${String(f.lba).padStart(6)}  ${String(f.size).padStart(9)}  ${f.path}`);
    console.log(`${files.length} files`);
  } else if (cmd === "find") {
    const needle = Buffer.from(arg, "hex");
    for (const f of files) {
      const data = d.read(f.lba, f.size);
      let i = -1;
      while ((i = data.indexOf(needle, i + 1)) >= 0) console.log(`${f.path}  offset 0x${i.toString(16)}`);
    }
  } else if (cmd === "extract") {
    const f = files.find((x) => x.path.toLowerCase() === String(arg).toLowerCase());
    if (!f) { console.error(`no file ${arg}`); process.exit(1); }
    const out = arg2 || path.join(ROOT, "out", "disc", f.path);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, d.read(f.lba, f.size));
    console.log(`${f.path} -> ${out}`);
  } else {
    console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 9).join("\n").replace(/^\/\/ ?/gm, ""));
  }
}

if (require.main === module) main();
module.exports = { Disc };
