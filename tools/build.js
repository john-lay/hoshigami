#!/usr/bin/env node
// Build the hack from patches/*.js.
//
//   node tools/build.js            verify every patch against the disc, write the PPF
//                                  next to the .cue (DuckStation applies it at boot)
//   node tools/build.js --ram      also write the patched bytes into the running game's RAM
//                                  (quick test after loading a save state, no reboot)
//   node tools/build.js --check    only verify; write nothing
//
// Each patch says which bytes it expects to find ("from"). If the disc doesn't match,
// the build stops, so a wrong address can't silently corrupt the game.
//
// NOTE: the PPF changes sector data without updating the sectors' EDC/ECC. Emulators
// don't check those; a release build for real hardware or POPS must regenerate them.

const fs = require("fs");
const path = require("path");
const { Disc } = require("./iso.js");

const ROOT = path.resolve(__dirname, "..");
const PATCH_DIR = path.join(ROOT, "patches");
const PPF = path.join(ROOT, "game", "Hoshigami - Ruining Blue Earth", "Hoshigami - Ruining Blue Earth.ppf");
const RAW = 2352, USER = 2048;

function loadSets() {
  return fs.readdirSync(PATCH_DIR).filter((f) => f.endsWith(".js")).sort()
    .flatMap((f) => require(path.join(PATCH_DIR, f))); // a file may export several sets
}

// Resolve every patch to { set, patch, fileOffset, discOffsets[] } and verify it.
function resolve(disc, sets) {
  const files = disc.files();
  const out = [];
  const errors = [];
  const claimed = new Map(); // detect two patches touching the same byte
  for (const set of sets) {
    // A patch can reuse code space that another patch makes dead: it names that patch.
    for (const need of set.requires || []) {
      if (!sets.some((s) => s.name === need)) errors.push(`${set.name}: needs patch '${need}'`);
    }
    // A set with `sectors: true` patches raw disc sectors (e.g. a directory record), not a
    // file: each patch gives `lba` and `at` (offset in the sector's 2048 user bytes).
    if (set.sectors) {
      for (const p of set.patches) {
        const label = `${set.name} @lba ${p.lba}+${p.at} (${p.why})`;
        if (p.from.length !== p.to.length) { errors.push(`${label}: from/to lengths differ`); continue; }
        if (p.at < 0 || p.at + p.from.length > USER) { errors.push(`${label}: outside the sector`); continue; }
        const have = disc.sector(p.lba).slice(p.at, p.at + p.from.length);
        if (!have.equals(p.from)) { errors.push(`${label}: expected ${p.from.toString("hex")} but disc has ${have.toString("hex")}`); continue; }
        for (let i = 0; i < p.to.length; i++) {
          const key = `lba${p.lba}:${p.at + i}`;
          if (claimed.has(key)) errors.push(`${label}: overlaps ${claimed.get(key)}`);
          claimed.set(key, label);
        }
        out.push({ set, p, off: p.at, lba: p.lba });
      }
      continue;
    }
    const f = files.find((x) => x.path === set.file);
    if (!f) { errors.push(`${set.name}: no file ${set.file} on the disc`); continue; }
    // The file's sectors in full: a patch marked `slack: true` may use the unused rest of the
    // last sector (the game loads whole sectors; see docs/notes/workflow.md, "Sector slack").
    const sectorsSize = Math.ceil(f.size / USER) * USER;
    const data = disc.read(f.lba, sectorsSize);
    for (const p of set.patches) {
      const off = p.addr - set.base;
      const label = `${set.name} @${p.addr.toString(16)} (${p.why})`;
      if (p.from.length !== p.to.length) { errors.push(`${label}: from/to lengths differ`); continue; }
      const limit = p.slack ? sectorsSize : f.size;
      if (off < 0 || off + p.from.length > limit) { errors.push(`${label}: outside ${set.file}`); continue; }
      const have = data.slice(off, off + p.from.length);
      if (!have.equals(p.from)) {
        errors.push(`${label}: expected ${p.from.toString("hex")} but disc has ${have.toString("hex")}`);
        continue;
      }
      for (let i = 0; i < p.to.length; i++) {
        const key = `${set.file}:${off + i}`;
        if (claimed.has(key)) errors.push(`${label}: overlaps ${claimed.get(key)}`);
        claimed.set(key, label);
      }
      out.push({ set, p, off, lba: f.lba });
    }
  }
  return { out, errors };
}

// Split a file-relative write into per-sector chunks at raw disc offsets.
function discChunks(lba, off, bytes) {
  const chunks = [];
  for (let i = 0; i < bytes.length;) {
    const o = off + i, sector = Math.floor(o / USER), within = o % USER;
    const n = Math.min(bytes.length - i, USER - within, 255);
    chunks.push({ at: (lba + sector) * RAW + 24 + within, data: bytes.slice(i, i + n) });
    i += n;
  }
  return chunks;
}

function writePpf(resolved, description) {
  const header = Buffer.alloc(60);
  header.write("PPF30", 0, "ascii");
  header[5] = 0x02; // PPF 3.0
  header.write(description.slice(0, 50).padEnd(50, " "), 6, "ascii");
  // image type BIN, no blockcheck, no undo, dummy: all zero
  const records = [];
  for (const r of resolved) {
    for (const c of discChunks(r.lba, r.off, r.p.to)) {
      const rec = Buffer.alloc(9 + c.data.length);
      rec.writeBigUInt64LE(BigInt(c.at), 0);
      rec[8] = c.data.length;
      c.data.copy(rec, 9);
      records.push(rec);
    }
  }
  fs.writeFileSync(PPF, Buffer.concat([header, ...records]));
  return records.length;
}

async function writeRam(resolved) {
  const { Gdb } = require("./gdb.js");
  const g = new Gdb();
  await g.connect();
  try {
    // Overlays share addresses (MAP.BIN and GAME.BIN both load at 800da258), so write
    // a patch only where RAM holds its original or patched bytes, i.e. its file is loaded.
    let skipped = 0;
    for (const r of resolved) {
      if (r.set.ram === false || r.set.sectors) continue; // data files and raw sectors have no RAM address
      const have = await g.read(r.p.addr, r.p.to.length);
      if (have.equals(r.p.from) || have.equals(r.p.to)) await g.write(r.p.addr, r.p.to);
      else skipped++;
    }
    if (skipped) console.log(`skipped ${skipped} patch(es) whose file isn't loaded`);
  } finally { g.close(); }
}

async function main() {
  const args = process.argv.slice(2);
  const sets = loadSets();
  const disc = new Disc();
  const { out, errors } = resolve(disc, sets);
  for (const r of out) console.log(`ok  ${r.set.name.padEnd(16)} ${r.set.sectors ? `lba ${r.p.lba}+${r.p.at}` : r.p.addr.toString(16)}  ${r.p.why}`);
  if (errors.length) {
    for (const e of errors) console.error(`ERR ${e}`);
    process.exit(1);
  }
  if (args.includes("--check")) return console.log(`${out.length} patch(es) verified`);
  const n = writePpf(out, `Hoshigami hack: ${sets.map((s) => s.name).join(", ")}`);
  console.log(`wrote ${path.relative(ROOT, PPF)} (${n} record(s))`);
  if (args.includes("--ram")) {
    await writeRam(out);
    console.log("patched running game's RAM");
  }
}

module.exports = { loadSets, resolve, ROOT };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
