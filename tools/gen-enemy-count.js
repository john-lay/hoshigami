// Goal 7b: fewer enemies per story battle. The enemy list (STG.DAT, second-last section of each
// stage) ends at the first record whose flags are 0, so writing 0 into the flags of record K
// cuts the battle down to its first K enemies; the earlier records keep their roster slots.
// Only plain soldiers are cut from the end: generic id (1000+), flags 5 or 7 (in use, deployed,
// maybe female), nothing with the leader (0x8000) or other flags, no named characters.
// usage: node tools/gen-enemy-count.js   -> patches/data/enemy-count.json
const fs = require("fs");
const { stage } = require("./stg-enemies.js");

const KEEP = 2 / 3;   // fraction of each battle's enemies to keep (rounded up)
const MIN_KEEP = 3;   // never cut a battle below this many
const STORY = [...range(0, 53), ...range(284, 316)]; // story battle files (Towers: 54-283)
function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

const plain = (u) => u.id >= 1000 && (u.flags === 5 || u.flags === 7);
const out = [];
let before = 0, after = 0;
for (const n of STORY) {
  const s = stage(n);
  if (!s) continue;
  const N = s.units.length;
  let k = N;
  const target = Math.max(MIN_KEEP, Math.ceil(N * KEEP));
  while (k > target && plain(s.units[k - 1])) k--;
  before += N; after += k;
  if (k < N) {
    out.push({ addr: 0x80000000 + s.units[k].addr + 24, file: n, from: s.units[k].flags, before: N, after: k });
  }
  console.log(`file ${String(n).padStart(3)}: ${N} -> ${k}`);
}
console.log(`story enemies: ${before} -> ${after} (${out.length} battles changed)`);
fs.writeFileSync(__dirname + "/../patches/data/enemy-count.json", JSON.stringify(out, null, 0).replace(/},{/g, "},\n{"));
