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

## Patch: `patches/enemy-count.js` (goals 7b and 12)

- `tools/gen-enemy-count.js` → `patches/data/enemy-count.json`: each story battle keeps 2/3 of its enemies (`KEEP`), **at most 9** (`MAX_KEEP`) and at least 3 (`MIN_KEEP`). Guests on the player's side aren't counted. `-v` lists every battle's weapons before and after.
- **Balanced removal (user, 30 Dec 2026):** soldiers go one at a time, always the most redundant one: the last user of a weapon type is protected, then most others with the same weapon, caster or not, and deity; on a tie, the one standing nearest another enemy. Never leaders, named characters or units with special flags.
- Result: 1,116 → 698 story enemies in 80 battles (goal 7b alone, which cut from the end of the list: 796). Only files 308 and 309 lose a weapon type (more types than places).
- **Closing the gaps:** the list ends at the first empty record, so the kept records move up, in order, over the removed ones. A record holds the unit's own map position (halfwords +0x34 x, +0x38 y), gear, coins and AI.
- **Story scenes don't need the cut soldiers:** DEMO.DAT scripts name actors by character id (`(cid 1 8 12 13 1720 1721 1722)`), and each scene brings its own actor records. Checked for 271 of the 273 generic actors; the other two (2253, 2592) aren't in any story battle. Battle headers name units by id, not list position.
- **Money:** `patches/battle-money.js` now gives 570 per kill instead of 500 (leaders 1,140), so a story battle pays about what it did before goal 12 (698 × 570 ≈ 796 × 500). Tower kills pay 14% more too. EXP isn't raised.
- **Why 9:** Final Fantasy Tactics, counted from the Caves of Narshe walkthrough (63 battles): 39 have exactly 6 enemies, none has more than 8. With a full party of 5 and no guests (21 battles with 5+ enemies) it averages 6.3 enemies, 1.27 per ally. For 7 allies that's 8.9.
- **Tested 30 Dec 2026 (DuckStation, one level 1 character; turns, wins and file 284 with the first cap of 8, loading of 19 and 44 again with 9):** files 44, 19 and 284 loaded with the right enemies, order and positions; in 44 and 19 a few turns, then a win (enemies marked dead), and the next scene plays. Seitan Hills loads with 7. Not tested: a full fight with a real party, or the scenes after 44 and 19 (the test save was at Seitan Hills). To load any battle: from a pre-battle scene, break at `80043f7c` and write the file number to `80097590`.

## History of the enemy count

Story battles only; Tower floors have never been changed. Leaders and named characters were never removed.

| | Original | 3 Dec 2026 | 30 Dec 2026, first try | 30 Dec 2026, current |
|---|---|---|---|---|
| Commit | – | `fa271c8` | `311e93b` | `c83d698` |
| Rule | – | keep 2/3 | keep 2/3, at most 8 | keep 2/3, at most 9 |
| Who goes | – | plain soldiers from the end of the list | the most duplicated soldiers | the most duplicated soldiers |
| Story enemies | 1,116 | 796 | 641 | 698 |
| Seitan Hills (file 0) | 10 | 7 | 7 | 7 |
| Fort Sappharl (file 44) | 16 | 11 | 8 | 9 |
| Lake Ecroga, first visit (file 19) | 16 | 12 | 8 | 9 |
| Money per kill (before the ×2 payout) | 500 | 500 | 625 | 570 |
| Played by the user | – | yes, up to Fort Sappharl | no (replaced the same day) | not yet |

Why each change:

1. **3 Dec:** the first play-test found battles far too long. Battles with their leader late in the list kept more (Lake Ecroga 12).
2. **30 Dec, first try:** Fort Sappharl was barely won, and there were still too many enemies for a party of 7. The user asked for balanced removal that keeps each stage's variety, not the end of the list and not specifically the nastiest soldiers.
3. **30 Dec, current:** the user found 8 a little too aggressive. Final Fantasy Tactics averages 1.27 enemies per ally, which is 8.9 for a party of 7.

To refine it further:

- **Settings:** `MAX_KEEP`, `KEEP` and `MIN_KEEP` in `tools/gen-enemy-count.js`. Run it (`-v` shows each battle), then rebuild the PPF, disc and EBOOT.
- **`MAX_KEEP` only affects the big battles;** `KEEP` decides the small ones (10 → 7).
- **Money:** set `KILL_MONEY` in `patches/battle-money.js` to about 398,000 / the new number of story enemies, to keep the pay per battle level.
- **For comparison:** a cap of 10 gives 747 enemies (money per kill about 530). FFT's most crowded battles, 8 against 5, would be 11 for a party of 7.

## Why Fort Sappharl and Lake Ecroga are so hard (30 Dec 2026, from the data)

Fort Sappharl = file 44, Lake Ecroga (first visit) = file 19, the second visit = file 45. "Kept" = after goal 7b, before goal 12. Item names, coins (see coins.md for the 12-byte record) and skills (3 halfwords at +142) come from STG.DAT and SLUS.

| | Kept | Casters | Status-on-hit skills (kept units) | Status coins |
|---|---|---|---|---|
| Fort Sappharl | 11 of 16 | 3 (Eitolle, Miu, Horun) | 6: Seychel, Eitolle, Novita (3 kinds), Lin (3 kinds), Sheeta, Morgana; 10% each | Eitolle: 3, SR 50–60 |
| Lake Ecroga | 12 of 16 | 2 (Elnik, Hangue) | 3: Bowe (Immobile 25%), Guyhurt (Blind 25%, Immobile 10%), Andrai (Blind 25%) | both casters, 5-square area, SR 50, 3 casts each |

- **Fort Sappharl's mages have special coins:** level 1, MCP 60, CPC 10, RC 50, 13-square area (the cure version 5). That's **6 casts per coin, and two casts per turn** (2 × 50 RAP). A normal coin gets 1–2 casts. Miu has two such attack coins, Horun one attack and one cure.
- **Lake Ecroga's casters** spend 54–60 RAP, so one cast per turn, about 2–3 per coin.
- **Since goal 12 both have 9.** Fort Sappharl: Jacqueline, Seychel, Eitolle, Miu, Carsteinne, Novita, Kevira, Morgana and Tymarah the axe (casters 3 → 2, status-on-hit soldiers 6 → 4). Lake Ecroga: Elnik, Dedlian, Adlenal, Kroswin, Hangue, Admira, Telno, Sento and Bowe the dagger (casters still 2, status-on-hit 3 → 2: Bowe, Admira).
- Goal 7b cut plain soldiers from the end of the list whatever they do, so the share of status units stayed about the same.
- Other kept story enemies with 4+ cast, 50-RAP coins: files 11, 16, 17, 37, 41, 48, 298.
- The walkthrough's party was level 25–26 here, against enemies capped at 17–22. With goal 3's scaling a story-only party has no such lead.
