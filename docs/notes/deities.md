# Deities and skills: notes

Source: Boko's walkthrough (`docs/sources/gamefaqs/ps1-walkthrough-boko.txt`), sections "Religion/Deities", "Compatibility between Deities", 21 "Skills list" and the skill manual list. Not yet checked against the game code or the temple screens.

## What a deity decides (all hidden or barely explained in game)

| Deity | Element | Stat it grows | Weapons: good / penalised | Coin slots | Strong against (wheel) |
|---|---|---|---|---|---|
| Amu | Fire | STR | Sword / Bow, Morning Star | 2 | Zeneth |
| Zeneth | Water (Ice) | LUK | Spear / Sword | 2 | Kashis |
| Kashis | Wind | AGI | Knife, Boomerang / Spear | 2 | Sonova |
| Sonova | Force | CON | Axe / Knife, Boomerang | **1** | Ema |
| Ema | Earth | SPI | Ring / Axe | **4** | Gote |
| Gote | Lightning | DEX | Bow, Morning Star / Ring | 2 | Amu |

- Wheel (clockwise = strong against the next): Amu → Zeneth → Kashis → Sonova → Ema → Gote → Amu. Opposite deities "assist" each other.
- Stat growth per deity and coin slots per deity: from hoshigami-pain-points.md (reviews and FAQs).
- Two hidden deities, **Elvilla** and **Vugtis**, are unlocked by "rituals" (below).

## How learning works

- DEV fills to 100, then the character's **rank with that deity** goes up (max 16). The rank is stored per deity (unit `+0x58 + deity`, see exp.md), so switching away and back keeps the progress.
- Each rank unlocks one skill; the player learns it at a temple ("Learn Skill"). Learned skills stay when the deity changes.
- Changing deity happens at a temple too. After a change, the character must gain a DEV rank before changing again.
- Only **3 skills can be equipped** at once.
- **Skill manuals** (40 of them) teach a skill directly; some come from session kills.
- **Ranks 14–16 give equipment, not skills** (a deity weapon or armour). Nothing in the game hints at this.

## Skills by deity and rank

| Rank | Amu (Fire) | Zeneth (Water) | Kashis (Wind) | Sonova (Force) | Ema (Earth) | Gote (Lightning) |
|---|---|---|---|---|---|---|
| 1 | Amu's Aid | Zeneth's Aid | Kashis' Aid | Sonova's Aid | Ema's Aid | Gote's Aid |
| 2 | Counter 10% | Luck +10% | DEV +10% | HP +10% | Absorb 10% | EXP +10% |
| 3 | Phys Dmg +10% | Dealer (money) | **Jump +1** | Phys Dmg taken −10% | CF Dmg taken −10% | Phys Hit +10% |
| 4 | Confuse Guard | Charm 10% (confuse/hit) | Phys Evade +10% | Decoin 10% (CF disable/hit) | Poison 10% | Hawk's Eye (see hidden items) |
| 5 | **Arms Master** (wider critical zone) | Immobile Guard | Immobile 10% | HP +20% | CF Dmg +10% | Blind 10% |
| 6 | Threaten 10% (fear/hit) | Sandman 10% (sleep/hit) | Decoin Guard | Poison Guard | Blind Guard | Fear Guard |
| 7 | Sleep Guard | CF Success +10% | DEV +20% | Firm Stance (no Shoot) | Absorb 30% | EXP +20% |
| 8 | Counter 20% | Luck +20% | Jump +2 | HP +30% | **Equip Coin +1** | Phys Hit +20% |
| 9 | Armor Break 10% | Trader (money) | Accessory Guard | Accessory Break 10% | CF Dmg taken −20% | Armor Guard |
| 10 | Champion (stronger at low HP) | Charm 25% | Immobile 25% | Phys Dmg taken −20% | Poison 25% | Blind 25% |
| 11 | Threaten 25% | Luck +30% | Phys Evade +20% | Decoin 25% | **Refined CF** (coin cost −20%) | **Counter 50%** |
| 12 | Counter 30% | Sandman 25% | Coin Guard | **Refined Attack** (attack cost −20%) | Absorb 50% | EXP +30% |
| 13 | Phys Dmg +20% | CF Success +20% | DEV +30% | HP +50% | CF Dmg +20% | Weapon Guard |
| 14 | Weapon Break 10% | *Bat's Wing* (ritual) | Kashis' Breath (boomerang) | Coin Break 10% | *Lizard's Leg* (ritual) | Gote's Anger (morning star) |
| 15 | Mail of Amu (armour) | Zeneth Robe | Kashis Robe | Axe of Sonova | Robe of Ema | Bow of Gote |
| 16 | Sword of Amu | Zeneth Lance | Kashis' Will (knife) | Sonova Vest | Ema Ring | Gote's Armor |

### Hidden deities

| Rank | Elvilla | Vugtis |
|---|---|---|
| 1 | Luck +50% | Counter 50% |
| 2 | Phys Hit +30% | Merchant (money, big) |
| 3 | **Equip Coin +2** | Phys Dmg +30% |
| 4 | DEV +50% | Phys Dmg taken −30% |
| 5 | **Seven Guard** (no bad status) | Armor Break 25% |
| 6 | Jump +3 | Weapon Break 25% |
| 7 | CF Dmg taken −30% | Accessory Break 25% |
| 8 | **Absorb 100%** | Coin Break 25% |
| 9 | Phys Evade +30% | Life and Death (stronger at low HP) |
| 10 | CF Dmg +30% | Seven Pains (all bad status/hit) |
| 11 | Break Guard | Seven Guard |
| 12 | CF Success +30% | **Counter 100%** |
| 13 | EXP +50% | Break Guard |
| 14 | Elvilla's Garb | Star Blade (sword) |
| 15 | Celestial Ring; Final Guard (walkthrough lists both at 15) | Vugtis' Garb |
| 16 | | Break All (breaks all gear/hit) |

- **Elvilla ritual:** one character with Gote's Aid, Kashis' Aid and Lizard's Leg (Ema rank 14) equipped visits the temple in Aus or Tus.
- **Vugtis ritual:** Amu's Aid, Sonova's Aid and Bat's Wing (Zeneth rank 14) at the temple in Widden or Marfa.

## The temple in game (checked 17 Dec 2026, Aus temple, LV65 save, state `temple_aus`)

The temple menu is **Change Deity / Learn Skill / Status**. Both of the first two start with a character list, then a list of the 6 deities with the character's rank ("Dev N") with each, and the deity's portrait card.

**Learn Skill:** pick a deity (any deity, not only the current one) to see its 16 ranks.
- Ranks up to the character's rank show the skill's icon and name, with a one-line description at the top (for example "10% chance of weapon break/hit"; rank 16 Amu: "Sacred sword imbued with the strength of Amu.").
- **Every rank above it is shown as "??????????????"**, and so is its description. So the player can't see what's coming, which is the main difference from FFT's job screens.
- Aid's description is only "Amu grants divine protection".
- Every row is greyed out except the highlighted one. A skill you can learn now is the only kind that accepts Cross.

**Change Deity:** pick a deity to see a **before → after comparison**: Attack, Defend, Hit, CF At, CF Df, Evade, Weight, Movement Cost (red = worse, blue = better), next to that deity's skill list (same "?????" hiding). Example, Sandy (Amu, a fist weapon) → Ema: Attack 172 → 114, Defend 123 → 90, CF At 114 → 172, CF Df 132 → 176.
- **Not shown:** the stat the deity grows on level-up, its coin slots, its weapon good/bad list (only the effect on the current weapon shows up in the numbers), the matchups.
- **Some deities can't be chosen, with no message.** Pressing Cross on them does nothing.
  - **Opposed deities:** Sandy (Amu) can't pick Gote or Kashis; they're greyed out in the list. That matches the walkthrough's "Amu is opposed to Gote and Kashis". So a character can't switch straight to an opposed deity.
  - **Too soon after a change:** Fazz (Kashis, 0/100 DEV) couldn't pick anything, not even Sonova, which isn't opposed to Kashis. That fits the walkthrough's rule that you must gain a DEV rank after a change. The list didn't look greyed out for him.
- The current deity is greyed out as well.

## Goal 10b, step 1: why a deity can't be picked (`patches/deity-refuse.js`, 17 Dec 2026)

- **The refusal rules** are in `800df98c` (SHOP.BIN), which fills the screen's "allowed" words at `s1 + 72 + deity*4` (screen struct `800fb250`):
  - If the unit's flag 0x4000 is set (it changed deity and hasn't gained a DEV level since; a rank-up clears it, see exp.md), every deity is refused.
  - Otherwise the six main deities come from the table at `800f6c70`, 8 bytes per current deity. The current deity and its two opposed deities are 0.
  - Elvilla and Vugtis (bytes 6 and 7) also need the screen flags at +104 and two checks (`80057a74`, `80057af0`).
- **Change Deity's deity list** is state 10 of the temple (handler `800dda80`). On Cross with "allowed" 0, it used to play sound 6 (`800ddbe8`) and do nothing else.
- **The temple's states** run through the dispatcher `800e0854`, using the jump table `800da558` (101 entries; unused ones point to the exit `800e0998`). States: 1–6 menu, 10–12 Change Deity, 20–24 Learn Skill, 30, 99, 100.
- **Pop-up window:** this is how "Learned X" is built (`800e03a8`).
  - `w = 8005a97c(0)`, then set `w+12 = 1`, `w+36` = a line list `[line, 800da3a8 "\n"]`, `+16..+28 = 0`, `+116 = 0` and `+112` = screen +16 − 10.
  - Then call `8005aa04(800cf450)`.
  - A wait state calls `80057884()` (a button was pressed), then `8005b120(0)` (close).
- **The patch:**
  - `800ddbe8` jumps to a cave that plays the same sound and picks the reason. Flag 0x4000 gives "Gain a DEV level first."; the current deity (unit +100) gives "This is the current deity."; anything else gives "Opposed to the current deity."
  - The cave then opens the window and switches to the new state 25 (jump table entry `800da5bc`).
  - State 25 waits for a press, closes the window and returns to state 10.
- **Space used:**
  - Code: `800ebb50`–`800ebc0f` (48 words, full). These were two functions that nothing calls, branches to or points to in SHOP.BIN or SLUS. Execution breakpoints didn't fire while using Shop, Coin and Recruit.
  - Texts: `800e51fc`–`800e5267` (108 bytes, full). This is the end of the unused "Sell what?" function; seal-describe.js uses its first 156 bytes.
- **Tested in DuckStation (Aus temple, LV65 save):**
  - Sandy (Amu) → Gote: "Opposed to the current deity."
  - Sandy → Amu: "This is the current deity."
  - Cross closes the pop-up, the list works as before, and Circle backs out.
  - Sandy → Ema still shows the stat comparison, "Coins will be removed. Proceed?" and the change.
  - Right after that change, Sandy → Zeneth (not opposed to Ema): "Gain a DEV level first."
- Screenshots: `deity-refuse-opposed.png`, `deity-refuse-rank.png`.
- **Tool added the same day:** `ds.js watch <addr> x` sets an execution breakpoint (GDB Z0).
- **Still free in SHOP.BIN after this:** `800de4b0`–`800de4bf` (16 bytes, the old "?????" description branch) and `800da52c` (16 bytes, the "??????????????" string). Both became unused with goal 10a.

## What Aid does, and level-up stat growth (found 17 Dec 2026)

- **Skill ids** (name table `8008caa0`, 12 bytes per id: name pointer, icon byte, …):
  - 0–3 EXP+, 4–7 DEV+, 8–11 HP+, 12–15 Luck+, 16–18 Phys Evade+, 19–21 Phys Hit+, 22–24 CF Success+.
  - 25–27 Phys Dmg+, 28–30 Phys Dmg−, 31–33 CF Dmg+, 34–36 CF Dmg−, 37–41 Counter, 42–45 Absorb, 46–48 Jump, 49–50 Equip Coin.
  - 51–65 status on hit, 66–74 breaks, 75–88 guards, 89–91 money, 92 Arms Master, 93 Champion, 94 Life and Death, 95 Refined Attack, 96 Refined CF, 97 Hawk's Eye, 98 Firm Stance.
  - **99–104 Aid** (Amu, Ema, Sonova, Zeneth, Gote, Kashis), 105 Lizard's Leg, 106 Bat's Wing; 107+ equipment.
- **Rank tables:** `8008cfa4`, 16 ids per deity, deity order Amu, Ema, Sonova, Zeneth, Gote, Kashis, Elvilla, Vugtis.
- **"Skill equipped"** is `80059874(unit, id)`: it looks through the 3 halfwords at unit +142. **"Learned"** is `8004cffc(unit+28, id)`.
- **Skill descriptions** come from the skill-manual records: `80010ef8 + (id + 269) × 28`, where +4 is the manual name and +24 the description. A skill and its manual share one description.
- **Unit stats:** +96 HP, +108 max HP, +110 STR, +112 SPI, +114 CON, +116 DEX, +118 AGL, +120 LUK. These match Sandy's Status screen.
- **Level-up stat gain** (inside `8003c778`): for each stat k (0–5 = STR, SPI, CON, DEX, AGL, LUK), `8003d068(unit, s2, k)` runs.
  - It reads the deity's grade for that stat from `8008c074` (6 bytes per deity; 0 = best).
  - It rolls 0–15 against the odds at `8008c0a4`, which depend on the grade and a second argument.
  - It then adds the gain from `8008c108`. Grades 0–1 give 2–5 points, grades 2–4 give 1–4. The average is about 3 for grade 0, about 1.75 for grade 3, and about 1.1 for grade 4.
  - **Grades (STR, SPI, CON, DEX, AGL, LUK):**

    | Deity | Grades |
    |---|---|
    | Amu | 0 3 1 3 2 2 |
    | Ema | 3 0 4 2 1 1 |
    | Sonova | 0 4 0 3 3 2 |
    | Zeneth | 2 1 2 3 3 0 |
    | Gote | 1 3 3 0 1 3 |
    | Kashis | 2 2 3 1 0 2 |
    | Elvilla | 1 0 2 1 1 1 |
    | Vugtis | 0 1 0 2 2 1 |

  - Each deity's grade-0 stats are its "own" stats: Sonova has two (STR and CON). The hidden deities are good at everything.
- **Aid:** after the gains, `8003ca0c`–`8003cb48` adds **+1 to one stat for each equipped Aid** (up to 999):
  - Amu's Aid → STR, Ema's → SPI, Sonova's → CON, Gote's → DEX, Kashis' → AGL, Zeneth's → LUK.
  - Lizard's Leg (105) and Bat's Wing (106) each add +1 STR the same way.
  - Nothing else uses ids 99–104, apart from the ritual checks (`80057a74`, `80057af0`, using "learned").
  - So Aid speeds up one stat's growth by roughly 30–90%, for as long as it's equipped. That's why the walkthrough says "equipping lots of Aid will make your character much stronger".
- **Tested 17 Dec 2026 (LV65 save, Fazz's battle turn):**
  - I put Amu's Aid in Fazz's first skill slot (unit +142 = 99) and set his EXP to 99, then he used a Healing Fruit on himself.
  - The execution breakpoint at `8003ca24` (the Amu's Aid +1) fired with s0 = Fazz. STR went 224 → 227.

## Goal 10c: clearer descriptions (`patches/aid-describe.js`, 17 Dec 2026)

- The six Aid descriptions now read "+1 extra STR at every level-up" (SPI, CON, LUK, DEX, AGL), in place of "X grants divine protection". Each has room for 31 characters; the change is in SLUS data.
- Checked in the temple: Ema's Aid shows "+1 extra SPI at every level-up". Screenshot `aid-describe.png`.
- Not changed yet: Lizard's Leg and Bat's Wing ("Necessary for ritual of …") don't mention their +1 STR.

## Which skills are worth having (assessment, 17 Dec 2026)

From the effects alone; not yet measured in the code.
- **Ema** (mages): Equip Coin +1 (8), Refined CF (11: coins cost 20% less RAP), CF Dmg +10/+20%, Absorb 30/50%.
- **Sonova** (tanks): HP +20/30/50%, Phys Dmg taken −10/−20%, Refined Attack (12: attacks cost 20% less RAP).
- **Amu** (fighters): Phys Dmg +10/+20%, Arms Master (5: wider critical zone on the timing bar).
- **Kashis:** Jump +1 (3; the walkthrough says some maps need it), DEV +10/20/30%, Phys Evade.
- **Gote:** EXP +10/20/30%, Counter 50% (11), Hawk's Eye (4: hidden items).
- **Zeneth:** mostly luck, money and status-on-hit; the weakest list.
- **Filler:** the many 10% steps (Luck +10%, Counter 10%, status 10%/hit), the break/guard skills, and the duplicates of a lower rank.
- **Ranks 14–16 are unique equipment.** This is a strong motivator that the game hides.
- **Elvilla and Vugtis** hold the best skills and are only reached through the rituals.

## Ideas for the hack (to agree one at a time)

1. **Show what's coming:** let Learn Skill and Change Deity show every rank's name and description, with unreached ranks dimmed instead of "?????". **Built: goal 10a, below.**
2. **Say what a deity does:** stat growth, coin slots, good/bad weapons; and why a deity can't be picked (opposed / gain a rank first). **The "why" part is built: goal 10b step 1, above.**
3. **Clearer descriptions,** starting with Aid (after finding what it does). **Aid built: goal 10c, above.**
4. **Later, rebalance:** merge the 10% steps, drop dead skills.

## Temple code (SHOP.BIN, found 17 Dec 2026)

- **List builder `800e01c4(screen, deity)`:** for each of the 16 ranks, it takes the skill id from `8008cfa4 + deity*16 + rank` (ids ≥ 107 are equipment). It then writes:
  - the name pointer to `80095ea8`;
  - the icon to `800fb548`;
  - the type byte to `800fb538` (0 = skill, 1 = equipment);
  - the enabled halfword to `800ce818` (0 = greyed out, can't be learned).
- A learned skill (`8004cffc(unit+28, id)` returns 1) is disabled. A rank above the character's rank (unit +88 + deity) used to get type −1 and the name "??????????????" (message table `800f6c38`, entry 13 → `800da52c`).
- Change Deity uses the same builder, so it shows the same list.
- **List drawer:** SLUS `80043170`. Type 0 draws the skill icon, type 1 the equipment icon, anything else the generic "S" icon (sprite 73). Unselected rows draw greyed out; only the highlighted row is bright.
- **Description box:** `800de30c`. Type 0 shows the skill text (`80010ef8` table, (id + 269) × 28 + 24, plus two special cases for ids 105 and 106). Type 1 shows the equipment text. Anything else shows "?????".
- **Learning:** pressing Cross on a row with enabled = 0 does nothing. On an enabled row it asks "Proceed to learn this skill?", then shows "Learned X".
- Unit rank bytes: Sandy's record has them at `800976c0` on the LV65 save (Amu, Ema, Sonova, Zeneth, Gote, Kashis).

## Goal 10a: show every rank (`patches/skill-preview.js`, 17 Dec 2026)

- Unreached ranks keep their real name and get type 2 (skill) or 3 (equipment). They stay disabled. The description box uses only bit 0 of the type.
- An unreached rank therefore reads as **"S" icon + real name**, greyed out, and its real description shows when highlighted. A learned skill keeps its own icon.
- **Tested in DuckStation (Aus temple, LV65 save, patched in RAM):**
  - Fazz → Sonova (rank 3): ranks 4–16 show Decoin 10% … Sonova Vest, each with its description.
  - Pressing Cross on an unreached rank does nothing.
  - Change Deity (Sandy → Ema) shows the same list next to the stat comparison.
  - With Sandy's Ema rank raised to 2, Absorb 10% could be learned as before ("Learned Absorb 10%"), and the list then showed it greyed out.
- Screenshots: `skill-preview.png`, `skill-preview-equipment.png`.

## Open questions

- Whether the hidden deities appear in the list once unlocked (Leia worships Vugtis on this save).
