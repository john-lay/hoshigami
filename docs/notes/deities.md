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

## Open questions

- **What an "Aid" skill does.** The game only says "X grants divine protection". The walkthrough says "equipping lots of Aid will make your character much stronger", and suggests Ema's Aid for a Sonova unit that's weak to coins. Perhaps it gives that deity's elemental protection. Needs the code.
- What the temple's Learn Skill and Change Deity screens show today (the whole list? only the next skill? any description of the deity?).
- Where the skill table and its descriptions live (for a later patch).
