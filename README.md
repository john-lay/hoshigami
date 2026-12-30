# Hoshigami: Reforged

A fan patch for *Hoshigami: Ruining Blue Earth* (PlayStation, US version, SLUS-01375) that aims to let you play the whole story without ever entering the Towers of Trial: the hack is meant to remove the need to grind there, and the shops sell the key rare seals. It keeps the game and its challenge, cuts out extra menu presses, and explains what the game used to hide.

![The title screen, with REFORGED under the logo](screenshots/title-reforged.png)

## What it changes

- **No grinding:** EXP and DEV ×2 with leftovers carried over, a catch-up bonus for characters behind the party, at least 10 base EXP even against lower-level enemies, and enemies that scale to the party's average level (never more than 2 above).
- **Shorter battles:** party attacks do ×1.5 damage, and story battles have over a third fewer enemies (at most 9), with each battle's mix of units kept.
- **Clearer turn order:** a thin line under each portrait in the turn bar, blue for your party and red for enemies.
- **Restart a battle:** press Select while no unit's menu is open.
- **Permadeath switch:** a new Settings row, off by default, so fallen characters come back after the battle.
- **Fewer presses:** Navigation is off by default, there's no Move / Cancel or Use Item / Cancel box, and the menu opens on End once RAP is spent.
- **Coins:** shop coins start with 2 casts, two-seal engraving is never random, MCP shows the coin's potential, and the Temple of Earth's hidden coin is the Forbidden coin Galema.
- **Rare seals:** sold in shops in stages from chapter 3, and given as rewards by seven chapter 2–3 story battles before that.
- **Seals explained:** the engrave screen suggests the pair that levels a coin up, or says what the coin is still missing (e.g. "Needs AOE 5") and which seal raises it, and the shop says what each seal does.
- **Deities explained:** the temple shows every rank's skill, says why a deity can't be picked, and says what Aid does.
- **Tutorial updated:** the coin pages explain potential, casts and engraving, and the Tower of Trial page no longer says rare seals can't be bought.
- **More money for coins and seals:** battle money is doubled, slow battles are no longer punished without limit, healing and cure items cost half as much, and the rare seals cost 3,000–5,000.
- **Also:** healing items heal twice as much, and healing and cure items cost half the RAP; and a REFORGED subtitle on the title screen.

![Suggested seals on the engrave screen](screenshots/seal-suggest.png)

![Every skill a deity teaches, shown at the temple](screenshots/skill-preview.png)

![The damage preview shows the ×1.5 party damage](screenshots/player-damage-preview.png)

More screenshots, with captions: [screenshots/](screenshots/README.md).

## Building

There's no ready-made patch download yet. The repo holds only the patches and tools, no game data, so you need your own disc image of the US version.

1. Put the BIN/CUE image in `game/Hoshigami - Ruining Blue Earth/`, with the .cue named `Hoshigami - Ruining Blue Earth.cue`.
2. Run `node tools/build.js` to check every patch against the disc and write a `.ppf`.
3. Run `node tools/make-disc.js` for a fully patched disc image in `out/release/`, or `sh tools/make-eboot.sh` for a PSP / PS Vita (Adrenaline) EBOOT.

The details are in [docs/notes/workflow.md](docs/notes/workflow.md).

## More

- [goals.md](goals.md): what each change is for, and its status.
- [docs/notes/](docs/notes/): how the game works, from reverse engineering.
