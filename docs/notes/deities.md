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
- On the LV65 save every reached skill was already learned (dimmed); not yet seen: how a reached-but-not-learned skill looks.

**Change Deity:** pick a deity to see a **before → after comparison**: Attack, Defend, Hit, CF At, CF Df, Evade, Weight, Movement Cost (red = worse, blue = better), next to that deity's skill list (same "?????" hiding). Example, Sandy (Amu, a fist weapon) → Ema: Attack 172 → 114, Defend 123 → 90, CF At 114 → 172, CF Df 132 → 176.
- **Not shown:** the stat the deity grows on level-up, its coin slots, its weapon good/bad list (only the effect on the current weapon shows up in the numbers), the matchups.
- **Some deities can't be chosen, with no message.** Pressing Cross on them does nothing.
  - **Opposed deities:** Sandy (Amu) can't pick Gote or Kashis; they're greyed out in the list. That matches the walkthrough's "Amu is opposed to Gote and Kashis". So a character can't switch straight to an opposed deity.
  - **Too soon after a change:** Fazz (Kashis, 0/100 DEV) couldn't pick anything, not even Sonova, which isn't opposed to Kashis. That fits the walkthrough's rule that you must gain a DEV rank after a change. The list didn't look greyed out for him.
- The current deity is greyed out as well.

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

1. **Show what's coming:** let Learn Skill and Change Deity show every rank's name and description, with unreached ranks dimmed instead of "?????".
2. **Say what a deity does:** stat growth, coin slots, good/bad weapons; and why a deity can't be picked (opposed / gain a rank first).
3. **Clearer descriptions,** starting with Aid (after finding what it does).
4. **Later, rebalance:** merge the 10% steps, drop dead skills.

## Open questions

- **What an "Aid" skill does.** The game only says "X grants divine protection". The walkthrough says "equipping lots of Aid will make your character much stronger", and suggests Ema's Aid for a Sonova unit that's weak to coins. Perhaps it gives that deity's elemental protection. Needs the code.
- Where the skill table, its names and descriptions live, and where the temple code writes the "?????" (for idea 1).
- How a reached-but-not-learned skill looks in Learn Skill.
- Whether the hidden deities appear in the list once unlocked (Leia worships Vugtis on this save).
