# Hoshigami hack: goals

Agreed 28 Nov 2026. Supporting research: [hoshigami-pain-points.md](hoshigami-pain-points.md).

## Progress

| Goal | Status | Next |
|---|---|---|
| 1. Permadeath switch | Done, tested (28 Nov 2026); story check done | — (optional: see which Leia scene plays with Permadeath OFF) |
| 2. Fewer battle clicks | Done for now (28 Nov 2026): Navigation OFF by default (ending a turn: 6 → 4 presses); no Move / Cancel box (a move: 3 → 2); no Use Item / Cancel box (an item: 4 → 3); menu opens on End when RAP is spent | User to play and judge; Attack / Cast CF boxes kept on purpose |
| 3. No grinding | Steps 3a–3e done: EXP and DEV ×2, leftovers carry over, +50% catch-up, enemies scale to the party average (none above average + 2), base EXP at least 10 | User to play a story stretch and judge the difficulty |
| 4. Coins A–D | **All built and tested (29 Nov 2026).** 4A: rare seals sold from chapter 3, staggered, with a new shopkeeper line, and seven of them awarded by chapter 2–3 story battles first. 4B: shop coins start with 2 casts. 4C: two-seal engraving is never random. 4D: MCP shows as "93/120" (MCP / potential), and the tutorial's Coin's Statistics pages explain potential, casts, engraving and level-ups. Plus a finished Forbidden coin (Galema) as the Temple of Earth hidden item | User to play and judge |
| 5. Title subtitle | Built 29 Nov 2026: "REFORGED" replaces the Japanese tagline (tested from a fresh boot); user approved the look | — |
| 6. Easier to buy things | Built 29 Nov 2026: battle money ×2 (tested) | User to play and judge |
| 7. Shorter battles | **Added 3 Dec 2026** after the first play-test. 7a: party attacks do ×1.5 damage (preview shows it). 7b, extended by goal 12: story battles have at most 9 enemies (1,116 → 698); tested in Seitan Hills | User to play chapter 1–2 and judge both |
| 8. Coin levelling easy to find | Agreed 15 Dec 2026 after the second play-test. **8a built and tested (15 Dec 2026):** in "2 seals" mode the empty Seal slots show the coin's level-up pair, dimmed. **8b built and tested (16 Dec 2026):** in the seal Buy list, the top line says which coins the highlighted seal helps level up. **8d built and tested (29 Dec 2026):** an unready coin shows "Not ready" and what it's missing (e.g. "Needs AOE 5") instead of the pair, and "1 seal" mode shows the seal that raises it (e.g. Ell Emblem). Disc and EBOOT rebuilt 29 Dec 2026, 19:35 (EBOOT checked: boots in DuckStation, new SHOP.BIN size read) | User to try 8d on the Vita (copy the `PSP` folder); 8c on hold |
| 9. Stronger healing items | **Built and tested 16 Dec 2026** (user's request): Recover Seed / Healing Fruit / Nut of Vigor heal 100 / 200 / 600 HP (×2), and all four healing items cost half the RAP (20 / 20 / 30 / 40); the eight cure items cost half the RAP too (user, same day) | User to play and judge |
| 10. Deities and skills easy to understand | Agreed 17 Dec 2026 (user wants it as clear and motivating as the FFT / Ogre Tactics job systems). **10a built and tested in DuckStation (17 Dec 2026):** at the temple, ranks not yet reached show their real name and description (greyed out, plain "S" icon) instead of "??????????????". **10b step 1 built and tested (17 Dec 2026):** Change Deity says why a deity can't be picked (opposed / current / gain a DEV level first) instead of only beeping. **10c (Aid) built and tested (17 Dec 2026):** the six Aid skills now say what they do: "+1 extra STR at every level-up" (etc.). Disc and EBOOT rebuilt 17 Dec 2026, 22:50 | User to try 10a–10c on the Vita; then 10b's deity info (stat growth, coin slots, weapons) |

Details are under each goal below. How things work is in [docs/notes/](docs/notes/).

## Why

The game is interesting and worth playing in depth, but the grinding and the number of menu clicks get in the way. This hack is about enjoying the game, not replacing it.

## How we know it's working

- **Main test: play the story from start to end with no optional battles.** That means no Tower of Trial trips and no grinding.
- **Difficulty target: a fair challenge.** Tactics still matter, without needing to grind. If it doesn't feel right in play, we review it and adjust (see goal 3).

## Goals

### 1. Permadeath can be switched off
- Add a **Permadeath ON/OFF** row to the Settings screen, **OFF by default**. If a new row turns out not to be feasible, use the fallback: change the **Vibration** row into the permadeath switch.
- With permadeath off, fallen characters come back after the battle, as in Remix's Easy mode.
- **Decided (28 Nov 2026): fallen characters come back at full HP.** If we revisit this: coming back at 1 HP would mean the after-battle heal has to skip revived characters (see [battle-death.md](docs/notes/battle-death.md), "After the battle").

**Status (28 Nov 2026): done and tested; the new row was feasible, so the Vibration fallback wasn't needed.**
- The Settings row is in `patches/permadeath-row.js`; the battle effect is in `patches/permadeath-battle.js`.
- Fallen characters come back at **full HP**, with their equipment and coins.
- Commanders falling still means game over, as in the original.
- Checked: the setting survives saving to and loading from a memory card. The world map check found a hang, which is now fixed: version 2 of the row patch keeps all its code inside existing functions.
- **Story check (28 Nov 2026):** no story event relies on the after-battle purge. Story deaths are scripted removals. The one optional death (Leia in the Leimrey battle becoming the Marselva of Water) removes her in its own script, so Permadeath OFF can't leave you with both Leia and the Marselva. Details in battle-death.md.
- Notes: [docs/notes/settings-menu.md](docs/notes/settings-menu.md), [docs/notes/battle-death.md](docs/notes/battle-death.md).

### 2. Fewer menu clicks in battle
- Make **Navigation: Off** the default. The setting already exists and removes most confirmations.
- Remove the prompts that remain even with Navigation off.
- After a character overspends their action points (RAP), skip straight to the end-of-turn choice instead of showing the full action menu.
- Measure it as button presses for a typical turn, before and after.
- **Order agreed (28 Nov 2026):** remove the Move / Cancel and Use Item / Cancel boxes first, then skip to End when RAP is spent. **Keep the Attack / Cancel and Cast CF / Cancel boxes for now**: they are the only place hit % and damage are shown. Revisit after playing.
- Notes: [docs/notes/battle-menus.md](docs/notes/battle-menus.md).

### 3. No grinding: more EXP and fairer enemies
Enemies:
- Ordinary story enemies scale to the party's **average** level instead of its highest, still up to each battle's cap. They can optionally sit one level lower.
- Bosses are at most **party average + 2** levels.

EXP and devotion points (DEV):
- Leftover EXP carries over on level-up instead of being lost.
- A flat EXP multiplier (start at ×2).
- Catch-up: characters below the party average earn extra, so stragglers and new recruits close the gap.
- The same rules apply to DEV.
- **Added 28 Nov 2026: everyone earns a decent amount.** The game gives far less EXP to a character who is above their target (base 4 at 4+ levels above, against 20 at the same level). Each base value is now at least 10, so with ×2 it's at least about 20 per action. Hitting stronger enemies still pays more.

The multiplier, the level margin and the boss limit are **settings in the patch build**, so they can be tuned after playing.

**Confirmed in the code (28 Nov 2026):** enemies were raised so the lowest matches the highest party member, all by the same amount, limited by a per-battle boost cap (0 on Tower floors). Bosses have no special rule; they keep their lead over the others. See [docs/notes/exp.md](docs/notes/exp.md).

### 4. Mages and coins
- **A. Rare seals during the story.**
  - First, shops stock key seals (Night, Halo, Shadow and others) as the story progresses. This keeps the main test passable.
  - Later, story battles drop those seals about a chapter before they reach the shops, as a reward.
- **B. Stronger early coins:** starting coins get 2–3 casts per battle instead of about 1.
- **C. Predictable engraving:** two-seal engraving gives its listed result every time. **Confirmed on PS1 (29 Nov 2026):** the random coin-type change exists there too, in two-seal engraving only.
- **D. Explain coins in the game,** in three steps, each tried before the next:
  1. Show a coin's maximum MCP potential.
  2. Add a line of help text for each stat (MCP, CPC, RC, RNG, AOE, SR, POT) where it appears.
  3. Preview the engraving result before you commit.

**Research (28 Nov 2026), details in [docs/notes/coins.md](docs/notes/coins.md):**
- **Engraving on PS1 has a random-result path** (3–12.5% chance), but **testing on 29 Nov 2026 found it doesn't run for ordinary one-seal engraving** (Fire and Ice on Gruned: the roll function was never called). **Update 29 Nov 2026:** it runs only in two-seal engraving (Engrave asks "1 seal / 2 seals"); confirmed with breakpoints and a forced lucky roll. See coins.md.
- **The game already previews the result** before you confirm. 4D step 3 exists already.
- **4D step 1 built (29 Nov 2026):** the MCP column shows "MCP/potential", e.g. `100/120`, in `patches/coin-potential.js`. Checked on the shop's Buy list and the engraving coin picker. It also appears in the world-map menu's coin screen (Organize → Coin; screenshot `coin-potential-party-menu.png`). One more SLUS caller of the same drawing code hasn't been looked at.
- **Seal shop stock** is 6 tiers of item-ID lists in SHOP.BIN. Night, Halo, Light, Darkness and others are never sold, so 4A is a data change.
- **MCP never grows from use, only from engraving**, up to a hidden potential that never changes.
- **Correction (29 Nov 2026), later superseded: Forbidden coins looked out of reach in the story.** Both routes (a normal level-up, or a lucky random roll) need a coin whose hidden potential is at least 160, and potential never changes. The coin shop's best is 140, and its best elemental coins are 120. The LV65 save, which went through the whole story, has nothing above 140. So in the unmodified game Forbidden coins effectively come only from Tower of Vugtis drops, and the Tower is optional, so it doesn't count for our main test.
  - **For 4C** this means turning the randomness off costs a story player nothing. To make Forbidden coins part of the story, we'd have to add coins with potential 160, for example in the top shop tier.
  - **Superseded the same day:** story battles carry their own coins, and the Temple of Earth's hidden Gain has potential 160; the hack now makes it a finished Forbidden coin (Galema). Coins dropped by session kills are still not checked.
- **For 4B:** a fresh shop coin has MCP 20–30 and CPC 20, so 1 cast. Every coin's stats are listed in the shop catalogue in SHOP.BIN (see coins.md).
- **Shop tier = story progress (checked 29 Nov 2026):** one tier for all towns, counted from story flags 36–40, which the world-map script sets at chapter 2, start of chapter 3, middle of chapter 3, chapter 4 and chapter 6. Each seal list holds 32; free slots per tier are 26, 25, 19, 18, 12, 6 (coins.md).
- **Still open:** what the engraving "mode" means.
- **From the strategy guides (29 Nov 2026), details in coins.md:**
  - Engraving offers **one seal or two**. The random result is most likely two-seal only.
  - **Seals come mostly from the Towers.** A story-only player gets about 20 in the whole game, mostly one of each, hidden on battle maps. Shops never sell crests, weapon seals, level-7 "power" seals, emblems, Halo or Night, and those drive the best recipes and level-ups. **This makes 4A matter more.**
  - **Story route to a Forbidden coin (checked 29 Nov 2026):** the hidden Gain coin in the Temple of Earth (chapter 6) has potential exactly 160 in two of the stage's three versions in STG.DAT; in the third the coin is missing. Which version the story loads is still open. Every other story coin has potential 120 or less.
  - **Story coins are data:** each battle in STG.DAT carries its coins as full 12-byte records, so we can change any story coin's potential per battle without code changes (coins.md, "Coins from story battles").

### 5. Title screen with a subtitle
- **Built 29 Nov 2026:** "REFORGED" replaces the Japanese tagline under the logo (`patches/title-subtitle.js`, tested from a fresh boot). See docs/notes/title-screen.md.
- Add a subtitle under the HOSHIGAMI logo. The candidates are 
  - "Redux"
  - "Easy Type"
  - "Plus"
  - "Unbound" (hints at losing permadeath and rigid grinding)
  - "Reforged" (edges and grind have been smoothed out)
- The Remix title screen is the inspiration, but the artwork will be our own.
- **Extracted 29 Nov 2026** (docs/notes/title-screen.md): the logo is painted into one still 320×240 background in `TITLE.D` (two 160×240 8-bit TIMs, 256 colours per half). PNGs are in `out/title/` (not committed). The free band under the Japanese tagline is only ~16 px, so the subtitle replaced the tagline (drawn by `tools/title/make_reforged.py`).

### 6. Easier to buy things
- **Added 29 Nov 2026.** Coins and seals cost a lot compared with what battles pay. The preferred fix is **more money at the end of each battle**, rather than lower prices.
- **Research (29 Nov 2026), details in [docs/notes/money.md](docs/notes/money.md):** each kill adds about 500 to the battle's pot (1000 for some units), and the pot is scaled once when the battle ends. Changing one instruction there gives ×2 (or ×4). The multiplier is a **setting in the patch build**, like the EXP one, so it can be tuned after playing.
- It also applies to Tower battles. That's fine, since we don't count on the Tower.

### 7. Shorter battles
- **Added 3 Dec 2026, from the first play-test** (Seitan Hills and the next battle): battles took ages. There are too many enemies per stage, and each party member doesn't do enough damage.
- One step at a time:
  - **7a. Party members hit harder (built and tested 3 Dec 2026):** attacks and counter-attacks by the player side do ×1.5 damage; the Attack / Cancel preview shows the boosted number. Enemy damage is unchanged. Setting `DAMAGE_SHIFT` in `patches/player-damage.js` (×2 / ×1.5 / ×1.25). Notes: [docs/notes/damage.md](docs/notes/damage.md).
  - **7b. Fewer enemies per stage (built 3 Dec 2026):** each story battle keeps about 2/3 of its enemies (16 → 11, 10 → 7), cutting plain soldiers from the end of the list, never leaders or named characters. 1,116 → 796 enemies in 78 battles. Tested in Seitan Hills (10 → 7: plays, wins, story continues). Settings `KEEP`, `MIN_KEEP` in `tools/gen-enemy-count.js`. Notes: [docs/notes/enemies.md](docs/notes/enemies.md). Fewer kills also means less money and EXP per battle.
  - **7c. Turn order shows sides (built 3 Dec 2026, user request):** a thin line under each portrait in the turn order bar, blue for the party and red for enemies (`patches/turn-bar-sides.js`, notes in battle-menus.md). A red tint on enemy portraits came first; the user preferred something subtler.
  - Maybe later: CF (coin spell) damage, which is a separate code path; ending a turn takes about 6 confirmations (End → Defend → Yes → RAP bar → Proceed → facing).

### 8. Make coin levelling easy to find
- **Added 15 Dec 2026, from the second play-test** (stuck at Fort Yugo; see "Second play-test findings" under Next). The user didn't know which seals level a coin up, guessed "same element", and was afraid of wasting scarce seals.
- One step at a time:
  - **8a. Suggested seals on the engrave screen (built and tested 15 Dec 2026).** `patches/seal-suggest.js` + `patches/text-dim.js`, notes in coins.md ("Suggested seals"), screenshot `seal-suggest.png`. Tested: Fire coin → Earth / Wind; choosing Wind first switches slot 2 to Earth; cancelling brings the suggestion back; nothing in "1 seal" mode; other text unchanged. **Confirmed in game:** the pair levels up a ready coin (Gruned → Gren, "LEVEL UP") and changes *nothing* on an unready one, so the seals would be wasted; 8c should say so. Setting `DIM` (0x50). In "2 seals" mode, once an elemental coin is picked, the two empty Seal slots show the level-up pair (the other two elements of the coin's triangle, plain level-1 seals) as dimmed text, **always**, whether or not the coin is ready yet (user's choice). A chosen seal replaces the suggestion. 1 seal mode shows nothing for now. Text only, no icons.
  - **8b. Seal descriptions (built and tested 16 Dec 2026).** `patches/seal-describe.js`, notes in coins.md ("Seal descriptions"), screenshot `seal-describe.png`. In Buy → Seal, highlighting a level-up seal (all four sold ranks of each element) replaces "Which would you like to buy?" with one line, e.g. Fire / Red / Flame / Inferno: "Helps level up Earth & Wind coins". Other seals (Shadow, White, crests, emblems, boost seals) keep the usual line. One line of at most 38 characters fits the box. **Confirmed in game:** the pair must be the same rank (Brown + Green levels a ready Gruned up; Earth + Green only changes stats), i.e. the same price in the shop; 8c should say so. **Added the same day (user's request):** White "Boosts Earth, Wind & Lightning coins", Halo "Levels up a ready coin on its own", Ell Emblem "RNG +1 for any coin", Tys Emblem "AOE +1 for any coin", Shadow "Sends a coin back to level 1" (screenshot `seal-describe-special.png`), each checked in the engrave preview. **Boost seals (user chose option 1, same day):** the eight boost seals (Purity, Ell Crest, Harmony, Life, Night, Tys Crest, Domination, Death) name the three coins they boost, e.g. Domination "Boosts Gruned, Bondes & Blisu coins" (screenshot `seal-describe-boost.png`). Each needs its coin's own-element seal of the coin's rank (Gruned + Flame + Domination: MCP +10, POT +10, RNG +1, AOE +1; Gruned + Fire + Domination: no boost); the line doesn't say which, the engrave preview shows it. Maybe later: a second line with the partner seals. Also not done: descriptions on the engrave screen's seal list.
  - **8d. Say what a coin is missing** (user, 29 Dec 2026, from the third play-test at Fort Sappharl: same-element seals and the pair were tried several times and nothing levelled up). Small steps, because SHOP.BIN is nearly out of space:
    - **Step 1, built and tested 29 Dec 2026:** `patches/seal-suggest.js` calls the game's own level-up check (`800e8f5c`); if the coin isn't ready, both empty Seal slots show "Not ready" (dimmed) instead of the pair, so the pair isn't wasted. Screenshot `seal-not-ready.png`. Tested (Aus coin shop, LV65 save): unready Gruned → "Not ready" in both slots; with RNG 6 / AOE 13 set in RAM → Earth / Wind; one seal chosen → the other slot still says "Not ready"; the preview with both seals is unchanged; "1 seal" mode shows nothing. The cave is now 86 of 87 words.
    - **Step 2, done 29 Dec 2026: 388 more bytes in SHOP.BIN.** `patches/shop-size.js` raises SHOP.BIN's size in the disc directory to its full 67 sectors, so the unused end of its last sector now loads at `800fb8d4`–`800fba57`. Checked from a fresh boot: it loads with every shop and nothing in Shop, Coin, Recruit or Temple writes to it. Details: workflow.md, "Sector slack". Also usable for 10b's deity info.
    - **Step 3, built and tested 29 Dec 2026:** the second slot says which stat is short, the first the game's own check finds (potential, MCP, RNG, AOE, POT, in the game's order): "Needs RNG 6", "Needs AOE 13", "Needs POT 110", "Needs MCP 70", or "Low potential" (the coin can never reach the next level). The messages are built from the game's threshold table at build time. Code and text are in the new SHOP.BIN space (338 of 388 bytes); the engrave cave is now full (87 of 87 words). Screenshot `seal-not-ready.png`. Tested from a fresh boot (Lar Dellue coin shop, LV65 save): Gruned (level 3) "Needs RNG 6"; with RNG 6 set "Needs AOE 13"; with AOE 13 the pair (Earth / Wind); POT 100 "Needs POT 110"; MCP 60 "Needs MCP 70"; potential 70 "Low potential"; Gaiz (level 2, POT 40) "Needs POT 60". The slot redraws each time the message changes. States `lardellue_map` and `engrave_needs` (29 Dec) have the new SHOP.BIN size.
    - **Step 4, built and tested 29 Dec 2026: which seal raises it.** In "1 seal" mode the empty Seal slot shows, dimmed, the seal to engrave next: RNG short → **Ell Emblem**, AOE → **Tys Emblem**, MCP → the coin's own level-1 seal (e.g. Fire; MCP +5, POT −2), POT → its own level-4 seal (Inferno / Land / Impact / Glacier / Thunderclap / Mistral; POT +5, checked: Bondeo + Impact POT 80 → 85), potential → "Low potential". A ready coin shows nothing there (the level-up needs "2 seals"). Not in "2 seals" mode on purpose: there a dimmed name means "engrave these two together", and two-seal recipes follow their own rules. Space: the engraving roll function, which since 4C only has to clear its flag (`engrave-no-random.js`, 51 words freed; the routine uses 42 + 16 bytes). Screenshot `seal-one-suggest.png`. Tested from a fresh boot (Lar Dellue): Gruned Ell Emblem → (RNG 6) Tys Emblem → (AOE 13) nothing → (POT 100) Inferno → (MCP 60) Fire → (potential 70) Low potential; Gaiz (Earth, POT 40) Land; Bondeo (Force, level 3, MCP 60) Force; "2 seals" mode unchanged. State `engrave_oneseal`.
  - **8c. A shopkeeper hint** at the engraver: you see the result before anything is used, and a coin needs enough POT / MCP / RNG to level up.
    - **Also warn against same-element seals** (user, 16 Dec 2026, after damaging their own coins this way): a seal of the coin's own element (Fire on a Fire coin) is the "logical" guess but lowers POT by 2, which can undo a coin's level-up readiness. **Decided (user, 16 Dec 2026): in the engrave preview**, shown when a same-element seal is chosen (rather than in the hint or the seal description). **Parked (user, 16 Dec 2026): not a priority.**
    - Include the same-price rule (8b finding): the two level-up seals must be the same rank, i.e. the same price.
  - Maybe later: in 1 seal mode, suggest the seal that fixes what the coin is missing (e.g. the POT seal when POT < 30); suggestions for cure and status coins.

### 9. Stronger healing items
- **Asked 16 Dec 2026:** the user had only Recover Seed (50 HP) and Healing Fruit (100 HP) and asked to double item healing and halve the RAP cost.
- **Enemies don't use items** (checked first: the current item is set only by the player's item menu), so this helps only the player. See [docs/notes/items.md](docs/notes/items.md).
- **Built and tested:** `patches/item-heal.js` (heal amounts, GAME.BIN; setting `HEAL_FACTOR`) and `patches/item-rap.js` (RAP cost byte and descriptions, SLUS; setting `RAP_DIVISOR`). In battle a Recover Seed healed 1 → 101 HP; the item shop shows "Restores 100 HP", Cost 20, and Nut of Vigor "Restores 600 HP", Cost 30 (screenshot `item-heal-shop.png`). **Cure items too (user, same day):** Antidote … Panacea cost half the RAP (40 → 20, 60 → 30, 80 → 40; item shop shows Antidote Cost 30, Eyedrop Cost 20).
- **To watch:** with battle money ×2 too, healing may now be cheap enough to make Cure coins matter less.

### 10. Make deities and skills easy to understand
- **Added 17 Dec 2026:** the user switched deities but couldn't tell whether it matters, which deity teaches what, or which skills are worth having. Research, temple findings and ideas: [docs/notes/deities.md](docs/notes/deities.md).
- One step at a time:
  - **10a. Show every rank (built and tested 17 Dec 2026).** `patches/skill-preview.js` (SHOP.BIN). Learn Skill and Change Deity show every rank's name and description. Ranks above the character's rank are greyed out with the plain "S" icon and can't be learned. Learning a reached skill works as before. Screenshots `skill-preview.png`, `skill-preview-equipment.png`.
  - **10b. Explain the deity.**
    - **Step 1, built and tested 17 Dec 2026:** `patches/deity-refuse.js`. When Change Deity refuses a deity, a pop-up now says why: "Opposed to the current deity.", "This is the current deity." or "Gain a DEV level first." The original only beeped. Screenshots `deity-refuse-opposed.png`, `deity-refuse-rank.png`.
    - **Next (idea):** the stat the deity grows, its coin slots and its weapons. SHOP.BIN is nearly out of free space now (32 bytes left in two pieces), so this needs a new cave or a different place to show it.
  - **10c. Clearer descriptions.** **Aid built and tested 17 Dec 2026:** `patches/aid-describe.js`. Found in the level-up code: each equipped Aid gives +1 extra to one stat at every level-up (Amu STR, Ema SPI, Sonova CON, Zeneth LUK, Gote DEX, Kashis AGL). The descriptions now say so ("+1 extra SPI at every level-up"). Checked with a breakpoint on a real level-up, and in the temple. Screenshot `aid-describe.png`. Also found: each deity's stat-growth grades (docs/notes/deities.md), which are useful for 10b's deity info.
  - **10d. Rebalance** (later): merge the 10% steps, drop dead skills.

### 11. Restart a battle
- **Asked 30 Dec 2026 (user), built and tested the same day:** with no unit's menu open (where Start shows every unit's HP), **Select** asks "Restart?" Yes / No. Yes reloads the battle at deployment and puts the party, items, coins, money and story flags back. `patches/battle-restart.js`, `patches/game-size.js`; notes in [docs/notes/battle-restart.md](docs/notes/battle-restart.md); screenshot `battle-restart.png`.

### 12. Fairer chapter 3 battles
- **Fourth play-test (user, 30 Dec 2026):** Fort Sappharl was barely won, Lake Ecroga is next. Too hard and still a grind: strong spells cast many times, status effects every turn, and too many enemies for a party of 7. **The data confirms all three:** see the end of [docs/notes/enemies.md](docs/notes/enemies.md).
- **12c. Fewer enemies (user's choice, built and tested 30 Dec 2026):** at most 9 enemies per story battle, removed evenly so each battle keeps its variety, instead of from the end of the list. 1,116 → 698 enemies (was 796). Fort Sappharl 11 → 9, Lake Ecroga 12 → 9. Money per kill 500 → 570 to make up for it. The first version had a cap of 8; the user found that a little too aggressive, and Final Fantasy Tactics has 1.27 enemies per ally (full party of 5, no guests), which makes 9 for a party of 7. Settings `MAX_KEEP`, `KEEP` in `tools/gen-enemy-count.js`, `KILL_MONEY` in `patches/battle-money.js`; notes in [docs/notes/enemies.md](docs/notes/enemies.md). Next: the user tries Lake Ecroga on the Vita.
- **Not chosen, still possible:** 12a enemy coins get at most 2 casts, and one cast per turn; 12b fewer status effects from enemies.

### 13. Money left for coins and seals
- **Asked 30 Dec 2026 (user, at Lake Ecroga):** restocking healing items eats most of the battle money, with little left for seals and coins, even with the ×2.
- **Found:** the payout is divided by the battle's Step counter, so slow, careful battles pay far less.
- **Built and tested the same day (user chose all three):** healing and cure items at half price (`patches/item-prices.js`); only the first 720 steps (about 8 rounds) count against the payout (`STEP_CAP` in `patches/battle-money.js`); rare seals at half price (Ell / Tys Emblem 3,000, boost seals 4,000, Halo 5,000). History, estimates and settings: [docs/notes/money.md](docs/notes/money.md). Screenshots `item-prices.png`, `rare-seals-shop.png`.
- **To watch:** whether money is now too easy. Ask for the Step number at the end of a battle and how many healing items were used.

## Not goals for now

- **Rebalancing late-game magic, or melee.** It's a candidate for the difficulty review if upgraded magic feels too strong once enemies are weaker.
- **A separate coin guide outside the game.** Goal 4D covers this inside the game instead.
- **Everything else in section 4 of the research doc.** Those are ideas from player sentiment, not agreed goals.

## How it ships

- Only as patches against the Redump-verified US disc (SLUS-01375), never as a disc image:
  - xdelta for release
  - PPF for soft-patching in emulators
  - a PSP/Vita EBOOT for the user's own personal build only (it contains the whole game, so it's never shared)
- It's built one small step at a time: build a piece, play it, adjust, then the next.

## Next (updated 30 Dec 2026)

### Status at the end of 30 Dec 2026
- **Built and tested in DuckStation this session;** disc and EBOOT rebuilt 11:01, with everything below in them. All committed locally, not pushed. The user is testing on the Vita, at Lake Ecroga.
  - **Goal 11:** Select restarts a battle.
  - **Goal 12c:** at most 9 enemies per story battle, mix kept (history in enemies.md).
  - **Goal 13:** healing and cure items and rare seals at half price; only the first 720 steps lower the payout (history in money.md).
- **Not tested:** this EBOOT itself (the disc it's made from boots); a restart after real fighting (deaths, spells, used items), or with guests; a full fight with a real party against the new enemy lists; the scenes after Fort Sappharl and Lake Ecroga; tiers 2–4 of the seal shop.

**Next session, in this order:**
1. **Ask about Lake Ecroga:** do 9 enemies feel right? Does Select → Restart work on the Vita? The Step number at the end, healing items used and money left over?
2. **Tune from the answers:**
   - Money too easy: put the rare seals back to 6,000 / 8,000 / 10,000 first (`patches/seal-prices.js`). The user wondered whether all three money changes at once was too quick.
   - Too many or too few enemies: `MAX_KEEP` in `tools/gen-enemy-count.js`, then `KILL_MONEY`.
   - Enemy spells still too strong: goal 12a (at most 2 casts per enemy coin, one cast per turn). Too many status effects: 12b.
3. **Then the older open items:** 8c (engraver hint), 10b (deity info), and the release.

### Status at the end of 29 Dec 2026
- **Third play-test (user, Fort Sappharl):** a tough fight with no level 3 coins. Same-element seals and then the "opposing" pair were tried several times and nothing levelled up: the game hides which stat is short, and the pair does nothing on an unready coin. This led to goal 8d.
- **Built and tested in DuckStation this session** (fresh boot, LV65 save; disc and EBOOT rebuilt 19:35; the EBOOT boots in DuckStation; copy the `PSP` folder to the Vita):
  - **8d** (`seal-suggest.js`): in "2 seals" mode an unready coin shows "Not ready" / "Needs RNG 6" (or AOE, POT, MCP, "Low potential") instead of the pair; in "1 seal" mode the slot shows the seal that raises the missing stat (Ell Emblem, Tys Emblem, the coin's own level-1 or level-4 seal).
  - **New space:** `shop-size.js` makes SHOP.BIN load its whole last sector (388 bytes at `800fb8d4`; checked with every shop screen); `engrave-no-random.js` shrinks the roll function to "clear the flag" (51 words). `build.js` gained `slack: true` and raw-sector (`sectors: true`) patches.
- **Also this session:** README (features, screenshots, build steps) and two screenshots retaken with the turn-bar lines; the repo is on GitHub (push only with the user's explicit OK).
- **Not tested on the Vita yet:** 8d (and 10a–10c, if not played since 17 Dec).
- **Testing:** save states from before 29 Dec keep SHOP.BIN's old size; use `lardellue_map`, `engrave_needs` or `engrave_oneseal`, or boot fresh. After changing an existing cave, restart DuckStation (`--ram` skips patches whose RAM holds neither version).
- **Space now:** SHOP.BIN has 50 bytes left in the slack (`800fba26`–`800fba57`), 20 at `800e9ba8`, 16 at `800de4b0`. Bigger options for 10b: unused SLUS library functions (52 static candidates, need breakpoint tests across the game) or MAP.BIN / GAME.BIN slack (1,848 / 668 bytes, memory past their ends not checked).
- **Next steps, in order:**
  1. **Ask how 8d feels on the Vita** at Fort Sappharl: do "Not ready / Needs …" and the "1 seal" suggestion make levelling a coin clear? Did the coins reach level 3?
  2. **Ask how 10a–10c feel on the Vita**, if not covered yet (see 17 Dec below).
  3. **Rest of 10b: deity info** (growth, coin slots, weapons), once space is found (see "Space now").
  4. Still open: 8c (shopkeeper hint), more of 10c, 10d rebalance.

### Status at the end of 17 Dec 2026
- **Play-test result (user):** 8a, 8b and goal 9 verified on the Vita. The dimmed seal text is readable, and every coin got levelled up.
- **Topic: goal 10, deities and skills.** The user wants them as clear and motivating as the FFT / Ogre Tactics job systems. Research, the temple's code and all findings are in [docs/notes/deities.md](docs/notes/deities.md).
- **Built and tested in DuckStation this session** (disc and EBOOT rebuilt 22:50; copy the `PSP` folder to the Vita):
  - **10a** (`skill-preview.js`): Learn Skill and Change Deity show every rank's real name and description. Unreached ranks are greyed out, with a plain "S" icon, and can't be learned.
  - **10b step 1** (`deity-refuse.js`): Change Deity says why a deity can't be picked: "Opposed to the current deity.", "This is the current deity." or "Gain a DEV level first." The original only beeped.
  - **10c, Aid** (`aid-describe.js`): the six Aid skills say "+1 extra STR at every level-up" (SPI, CON, LUK, DEX, AGL). That is what they really do, confirmed with a breakpoint on a real level-up.
- **Found:**
  - Each deity's stat-growth grades (grade 0 is about +3 a level, weak stats +1–2).
  - The deity-change rules: opposed deities are refused, and after a change you must gain a DEV level before changing again.
  - Skill ids, and the "equipped" and "learned" checks.
  - All in deities.md.
- **Tool:** `ds.js watch <addr> x` sets an execution breakpoint.
- **Not tested on the Vita yet:** 10a, 10b and 10c. That's the user's next play-test.
- **Risk to watch:** `deity-refuse.js` puts its code in `800ebb50`–`800ebc0f`, two SHOP.BIN functions found unused (no references; breakpoints never fired in Shop, Coin and Recruit). If anything odd happens in a town shop, suspect this first.
- **Space:** SHOP.BIN is almost full: 16 bytes at `800de4b0`, 16 at `800da52c`, and 1 word at `800e98a0`.
- **Next steps, in order:**
  1. **Ask how 10a–10c feel on the Vita.** Can you tell the three kinds of row apart: can learn (bright), learned (own icon, grey) and not yet ("S" icon, grey)? Are the messages clear?
  2. **Rest of 10b: deity info.** When choosing a deity, show its growth (the stats it grows best), its coin slots (Sonova 1, Ema 4, others 2) and its good and bad weapons. First find the space or a screen to show it: SHOP.BIN is full, so look for more dead code, or put the text in SLUS data / another file.
  3. **More of 10c (optional):** Lizard's Leg and Bat's Wing also give +1 STR per level-up but only say "Necessary for ritual of …". Other vague descriptions: Champion, Life and Death, Arms Master.
  4. **10d, rebalance (later):** merge the many 10% steps, drop dead skills.
  5. Still open from before: 8c (shopkeeper hint), and the smaller seal follow-ups listed below.

### Status at the end of 16 Dec 2026
- **Built and tested this session** (disc and EBOOT rebuilt 22:06; copy the `PSP` folder to the Vita):
  - **8a** suggested seals: the engrave screen's empty Seal slots show the coin's level-up pair, dimmed.
  - **8b** seal descriptions: Buy → Seal says what every sold seal does. Elemental seals: "Helps level up Earth & Wind coins". Special seals: Shadow, Halo, White, Ell/Tys Emblem. Boost seals name their three coins.
  - **Goal 9:** healing items ×2, healing and cure items half the RAP.
- **Confirmed in game:**
  - A level-up pair must be the same rank (same price): Brown + Green works, Earth + Green doesn't.
  - An unready coin gains nothing from the pair.
  - Halo levels up a ready coin on its own; Shadow resets a coin to level 1.
  - Boost seals need one exact coin plus that coin's own seal of its rank.
  - Enemies don't use items.
- **Not tested in play yet:** all of the above on the Vita in a real chapter 2 run. That's the user's next play-test.
- **Decided at wrap-up (user):** coins are good for now (8c and the small seal follow-ups are on hold). **Skills and deities are the next topic.**
- **Next steps, in order:**
  1. ~~Ask how 8a, 8b and goal 9 feel in play.~~ **Done 17 Dec 2026 (user):** the dimmed text looks good, all coins got levelled up, and everything listed above was verified in play.
  2. **8c, the shopkeeper hint** at the engraver: the result is previewed before anything is used; the coin must be ready or the seals do nothing; the two seals must be the same price.
  3. **Smaller follow-ups the user may want:**
     - Purity also levels up Cure coins (walkthrough, not yet checked), so its line could say so.
     - A price/potential note on the coin Buy list.
     - Partner seals for the boost lines (needs a second line).
     - Descriptions on the engrave screen's seal list.
  4. **Temples and deity skills (NEXT, user 16 Dec 2026):** how to make them easier to find and understand (from the second play-test). **Started 17 Dec 2026:** the user has switched deities but can't tell whether switching matters, which deity teaches what, or which skills are worth it; they want it as clear and motivating as the job systems in FFT and Ogre Tactics. The full skill table and the hidden deity effects are in [docs/notes/deities.md](docs/notes/deities.md). Start by researching what the game shows and hides (pain-points doc sections 3–4, temple menus), then agree small steps.
  5. **Parked:** the same-element warning in the engrave preview (decided: preview; not a priority).
- **Free space left:** SHOP.BIN `800e98a0` block 1 word; `800de4b0` 16 bytes and `800da52c` 16 bytes (freed by goal 10a). `800e5160` and `800ebb50` are now full (goal 10b). The SLUS cave is full.


**Goals 1–6 built; goal 7 (shorter battles) built after the first play-test:** 7a party attacks ×1.5, 7b story battles have fewer enemies (at most 9 since goal 12), 7c a blue/red line under each turn-order portrait. The full build is in `out/release/Hoshigami Reforged.cue` and the EBOOT at `out/pbp/PSP/GAME/HOSHIGAMI/EBOOT.PBP` (rebuilt 3 Dec 2026, 22:04; copy the `PSP` folder to the Vita). Rebuild with `node tools/make-disc.js` then `sh tools/make-eboot.sh`.

### Second play-test findings (15 Dec 2026)
Played chapter 1 into chapter 2 on the goal 7 build. **Chapter 1 to Carmwell went smoothly** (goal 7 seems to work), with no broken scenes reported. **Stuck at Fort Yugo:**
- **No coins had been levelled up,** and the user didn't know how coin levelling works. The coin system isn't intuitive. Boko's walkthrough says right before Fort Yugo: "make sure to power up your coins, have some lv2 coins with high POT and AOE, have a lot of cure coins". So the game expects upgraded coins here, and Fort Yugo is a wall for anyone who hasn't done that.
- **Temples were found only by chance:** learning deity skills and changing deity. It's unclear which skills are available or worth having.
- **Is it just the user? No.** Every source in the research doc says the same: coins are "Guide Dang It" (TV Tropes); "the tutorial is fairly vague about what a Coinfeigm actually is"; the Coin/Seal FAQ author had to read memory with a SharkLink to learn the rules; the tutorial is all text with no way to jump between topics; deity effects are hidden (stat growth, coins per deity); many deity skills are filler. See hoshigami-pain-points.md, sections 1, 3 and 4. Goal 4D only added the MCP potential and tutorial pages, which a player has to go looking for.
- **The chapter 2 seal rewards arrived** (Ell Emblem, Harmony), but **the user didn't dare use them**: they didn't know what the result would be, worried about wasting a seal on the wrong coin, and knew seals are hard to replace. So the barrier isn't not knowing that engraving exists. It's fear of an expensive mistake you can't undo. The research doc has the same complaint ("one wrong seal can cripple a coin", players save before engraving and reload after a bad result).
  - The user's guess at the rule was "same deity or opposing deity?". Neither is right: the cheap level-up is two equal-level seals of the *other two elements in the coin's triangle* (Fire + Wind + Earth, Ice + Force + Lightning). Nothing in the game hints at this.
  - The user engraved **same-element seals** on their coins, the "logical" move. A same level-1 seal gives MCP +5 (only up to potential) and POT −2 (coin FAQ appendix). **Trap:** chapter 2 shop coins (tier 1) are sold *ready* to level up (POT 30, RNG 6, potential 40–60; MCP 40 after 4B). Each same seal pushes POT below the 30 the level-up needs, and on a potential-40 coin the MCP +5 does nothing, because 4B already starts it at 40. One "strong" level-1 seal (the element the coin beats) undoes one same seal exactly (MCP −5, POT +2).
  - Not noticed: the engrave screen already previews the result before you confirm, and 4C makes two-seal engraving predictable. The game doesn't make clear that it's safe to look.
- **To discuss next:** coin levelling became goal 8 (8a built 15 Dec 2026, 8b 16 Dec 2026). Temples are still open.

### 1. Play-test (you)
The first play-test (3 Dec 2026, Seitan Hills and the next battle) found battles too long, which led to goal 7. Next: a **new game** (save states hold old code), chapter 1 into chapter 2, no optional battles. Watch for:
- **Battle length and difficulty** with ×1.5 damage and fewer enemies. Levers: `DAMAGE_SHIFT` in player-damage.js (×2 / ×1.5 / ×1.25), `KEEP` / `MIN_KEEP` in tools/gen-enemy-count.js (rerun it, then rebuild).
- **Anything odd in a story scene** (a missing soldier a script expects). Only Seitan Hills was tested; if a battle breaks, note which one and its soldiers can be restored.
- **The Tower of Wind** (second battle, 15 → 10 enemies) hasn't been seen with the cut.
- **Turn-order lines:** readable on every background?
- **Levelling and money** with fewer kills: levers `CATCHUP` (exp-awards.js), `EXP_MIN` (exp-table.js), `MONEY_SHIFT` (battle-money.js).
- Also still open from before: 2 casts per new shop coin, first seal rewards in chapter 2, whether the Move / Use Item boxes are missed.

### 2. Possible next steps for shorter battles
- Ending a turn without acting takes about 6 screens (End → Defend → Yes → RAP bar → Proceed → facing); could be cut down.
- CF (coin spell) damage isn't boosted (separate code path).
- A few battles keep more enemies because their leader is last in the list (files 7, 19, 23, 25, 29/290, 284).

### 3. Decisions after play-testing
- Level-ups still reset a coin to 1 cast (base MCP = CPC); halving the base CPC would fix it.
- Enemy average: whole roster (as now) or only the top N characters.
- Tuning: money multiplier, seal prices, EXP catch-up.

### 4. Open research (optional)
- What the engraving "mode" (shop struct +240) means.
- Which Temple of Earth stage file the story loads (all three are patched anyway). Coins dropped by session kills.
- Whether DEV uses the same level-difference table as EXP; per-battle enemy level caps.
- Which Leia scene plays with Permadeath OFF.
- **Parked (5 Dec 2026): more changes as in-game settings.** Space in the Settings code is nearly used up; options and costs are in [docs/notes/settings-menu.md](docs/notes/settings-menu.md) ("Parked idea"). Keep as is for now.

### 5. Not yet built
- **Release:** an xdelta patch against the Redump Track 1 (from `out/release/`), plus a readme / project page (screenshots and captions in `screenshots/`, text-only features listed at the end of its README).
- **PSP EBOOT (built 29 Nov 2026, `sh tools/make-eboot.sh`):** a good cover image for the PSP's game menu. A PSP EBOOT can carry:
  - `ICON0.PNG`, 144×80: the icon in the game list;
  - `PIC1.PNG`, 480×272: the full-screen background when the game is selected;
  - `PIC0.PNG`, 310×180: an optional overlay drawn on top of the background.
  - **It's for the user's own personal build only, never shared**, so any artwork can be used (box art included).
  - **Mocked up 29 Nov 2026:** `python tools/eboot/make_assets.py` writes ICON0 (logo crop of the REFORGED title screen), PIC0 (the logo, soft-edged) and PIC1 (box-art characters, rating badge painted out, navy/teal duotone) plus two approximate XMB mockups to `out/eboot/` (git-ignored: derived from the box art).
