# Enemies per battle (STG.DAT)

## Where a battle's enemies are

- Each stage file in `STG.DAT` (see coins.md for the layout) has the **enemy records in its second-last section** (the last is the coin table).
- A record is 0x98 bytes, the same layout as the roster at `800975d0`: name at +4, flags at +24, character id at +0x3c, level at +86, HP at +96 (base values, before the level boost).
- **The list ends at the first record whose flags are 0.** At battle start the records are copied in order into roster slots 10 onwards (after the party).
- Flags: 1 in use, 2 female, 4 deployed at the start (units without it are scripted arrivals), `0x8000` the leader, `0x1000` a key unit.
- Ids below 1000 are named characters (Sajiri 0x15, Sly 0x16, …); 1000 and up are generic soldiers with generated names.
- `node tools/stg-enemies.js` lists every stage; `node tools/stg-enemies.js <file>` lists one stage's records.
- Story battles are files 0–53 and 284–316. Files 54–283 are Tower floors; 317–356 have Sajiri everywhere and cap 0 (probably unused or versus maps). The header's boost cap (+16) is not a story/Tower test: Seitan Hills has cap 0.
- Story battles had up to 16 enemies (1,116 in all), against a party of up to 7.

## Tested (3 Dec 2026, Seitan Hills = file 0, 10 enemies)

- Zeroing the flags of records 0, 2 and 4: **no enemies loaded at all**, and the battle went straight to the victory scene. That's how the list terminator was found.
- Zeroing record 7's flags: 7 enemies (slots 10–16: Portadown … Sajiri, Sly), the battle starts normally, and winning it (enemies marked dead, End) plays the victory scene and continues the story to the world map.

## Patch: `patches/enemy-count.js` (goal 7b)

- `tools/gen-enemy-count.js` → `patches/data/enemy-count.json`: for each story battle, keep `ceil(N × KEEP)` enemies (KEEP = 2/3, at least `MIN_KEEP` = 3), cutting only **plain soldiers from the end of the list** (generic id, flags 5 or 7). Never leaders, named characters, scripted arrivals.
- Result: 1,116 → 796 story enemies, 78 battles changed (e.g. 16 → 11, 15 → 10, 10 → 7).
- Some battles keep more because a leader is last in the list: files 29 / 290 (16, Vurl Sash last), 7 and 19 (12), 25 and 284 (13), 23 (11). Cutting before the leader would mean moving records; not done.
- Side effects: fewer kills means less battle money (about 500 per kill) and fewer EXP opportunities per battle.
- **Risk:** a story script could refer to a cut soldier's slot (e.g. moving it in a cutscene). Not seen in Seitan Hills; only play will show the rest.

## Why Fort Sappharl and Lake Ecroga are so hard (30 Dec 2026, from the data)

Fort Sappharl = file 44, Lake Ecroga (first visit) = file 19, the second visit = file 45. "Kept" = after goal 7b. Item names, coins (see coins.md for the 12-byte record) and skills (3 halfwords at +142) come from STG.DAT and SLUS.

| | Kept | Casters | Status-on-hit skills (kept units) | Status coins |
|---|---|---|---|---|
| Fort Sappharl | 11 of 16 | 3 (Eitolle, Miu, Horun) | 6: Seychel, Eitolle, Novita (3 kinds), Lin (3 kinds), Sheeta, Morgana; 10% each | Eitolle: 3, SR 50–60 |
| Lake Ecroga | 12 of 16 | 2 (Elnik, Hangue) | 3: Bowe (Immobile 25%), Guyhurt (Blind 25%, Immobile 10%), Andrai (Blind 25%) | both casters, 5-square area, SR 50, 3 casts each |

- **Fort Sappharl's mages have special coins:** level 1, MCP 60, CPC 10, RC 50, 13-square area (the cure version 5). That's **6 casts per coin, and two casts per turn** (2 × 50 RAP). A normal coin gets 1–2 casts. Miu has two such attack coins, Horun one attack and one cure.
- **Lake Ecroga's casters** spend 54–60 RAP, so one cast per turn, about 2–3 per coin.
- Goal 7b cut plain soldiers from the end of the list whatever they do, so the share of status units stayed about the same.
- Other kept story enemies with 4+ cast, 50-RAP coins: files 11, 16, 17, 37, 41, 48, 298.
- The walkthrough's party was level 25–26 here, against enemies capped at 17–22. With goal 3's scaling a story-only party has no such lead.
