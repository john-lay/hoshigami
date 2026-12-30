// Goals 7b and 12: fewer enemies per story battle, keeping each battle's mix.
// Each battle keeps KEEP of its enemies, at most MAX_KEEP. Soldiers are removed one at a time,
// always the most redundant one left. The last user of a weapon type goes only if nobody else
// can; otherwise: most others with the same weapon type and role (caster or
// not) and deity, then the same weapon and role, then the same deity; on a tie, the one standing
// nearest another remaining enemy, so the map stays spread out.
// Never removed: named characters (id below 1000) and anyone with special flags (leaders,
// scripted arrivals, key units). Units on the player's side (guests) aren't counted.
// patches/enemy-count.js closes the gaps: the game stops reading at the first empty record.
// usage: node tools/gen-enemy-count.js [-v]   -> patches/data/enemy-count.json (indices only)
const fs = require("fs");
const { stage, stg } = require("./stg-enemies.js");

const KEEP = 2 / 3;   // fraction of each battle's enemies to keep (rounded up)
const MAX_KEEP = 9;   // and never more than this many (Final Fantasy Tactics: 1.27 enemies per ally; x 7 = 9)
const MIN_KEEP = 3;   // never cut a battle below this many
const STORY = [...range(0, 53), ...range(284, 316)]; // story battle files (Towers: 54-283)
function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

const exe = fs.readFileSync(__dirname + "/../out/disc/SLUS_013.75");
const ITEMS = 0x80010efc - 0x8000f800; // 28 bytes per item; +10 = weapon type
const WEAPONS = ["ring", "dagger", "sword", "axe", "spear", "mace", "boomerang", "bow"];
const DEITIES = ["Amu", "Ema", "Sonova", "Zeneth", "Gote", "Kashis"];

const plain = (u) => u.id >= 1000 && (u.flags === 5 || u.flags === 7);
const guest = (u) => (u.flags & 0x10) !== 0;
function describe(u, i) {
  const r = stg.subarray(u.addr, u.addr + 0x98);
  const item = r.readInt16LE(0x7c);
  const caster = [0, 1, 2, 3, 4, 5].some((k) => r.readInt16LE(0x82 + 2 * k) >= 0);
  const type = item > 0 ? exe[ITEMS + 28 * item + 10] : -1;
  const weapon = WEAPONS[type] || `type${type}`;
  return { ...u, i, weapon, role: weapon + (caster ? "+CF" : ""),
    deity: DEITIES[r.readInt16LE(0x64)] || "?", x: r.readInt16LE(0x34), y: r.readInt16LE(0x38) };
}
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function choose(units) {
  let left = units.map(describe);
  const N = left.filter((u) => !guest(u)).length;
  const target = Math.max(MIN_KEEP, Math.min(MAX_KEEP, Math.ceil(N * KEEP)));
  while (left.filter((u) => !guest(u)).length > target) {
    let worst = null;
    for (const u of left.filter(plain)) {
      const others = left.filter((v) => v !== u && !guest(v));
      const spare = others.some((v) => v.weapon === u.weapon) ? 1 : 0;
      const role = others.filter((v) => v.role === u.role).length;
      const both = others.filter((v) => v.role === u.role && v.deity === u.deity).length;
      const deity = others.filter((v) => v.deity === u.deity).length;
      const near = Math.min(...others.map((v) => dist(u, v)));
      const score = [spare, both, role, deity, -near, u.i];
      const k = worst ? score.findIndex((s, j) => s !== worst.score[j]) : 0;
      if (!worst || score[k] > worst.score[k]) worst = { u, score };
    }
    if (!worst) break;
    left = left.filter((u) => u !== worst.u);
  }
  return left;
}

if (require.main === module) {
  const out = [];
  let before = 0, after = 0;
  const count = (list, f) => { const m = {}; for (const u of list) m[f(u)] = (m[f(u)] || 0) + 1; return Object.entries(m).map(([k, v]) => (v > 1 ? `${v} ` : "") + k).join(", "); };
  for (const n of STORY) {
    const s = stage(n);
    if (!s || !s.units.length) continue;
    const kept = choose(s.units);
    before += s.units.length; after += kept.length;
    if (kept.length < s.units.length) out.push({ file: n, before: s.units.length, keep: kept.map((u) => u.i) });
    if (process.argv.includes("-v")) {
      console.log(`file ${n}: ${s.units.length} -> ${kept.length}`);
      console.log(`   was  ${count(s.units.map(describe), (u) => u.role)}`);
      console.log(`   now  ${count(kept, (u) => u.role)}`);
    }
  }
  console.log(`story enemies: ${before} -> ${after} (${out.length} battles changed)`);
  fs.writeFileSync(__dirname + "/../patches/data/enemy-count.json", "[\n" + out.map((o) => JSON.stringify(o)).join(",\n") + "\n]\n");
}
