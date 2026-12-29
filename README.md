# Hoshigami: Reforged

A fan patch for *Hoshigami: Ruining Blue Earth* (PlayStation, US version, SLUS-01375). It keeps the game and its challenge but cuts out the grinding and the extra menu presses, and it explains what the game used to hide.

![The title screen, with REFORGED under the logo](screenshots/title-reforged.png)

## What it changes

- **No grinding:** EXP and DEV ×2, leftover EXP carries over, characters behind the party catch up, and enemies scale to the party's average level.
- **Shorter battles:** party attacks do ×1.5 damage, and story battles have about a third fewer enemies.
- **Permadeath switch:** a new Settings row, off by default, so fallen characters come back after the battle.
- **Fewer presses:** Navigation is off by default, there's no Move / Cancel or Use Item / Cancel box, and the menu opens on End once RAP is spent.
- **Coins:** shop coins start with 2 casts, two-seal engraving is never random, MCP shows the coin's potential, and rare seals are sold from chapter 3.
- **Seals explained:** the engrave screen suggests the pair that levels a coin up, and the shop says what each seal does.
- **Deities explained:** the temple shows every rank's skill, says why a deity can't be picked, and says what Aid does.
- **Also:** double battle money, and healing items heal twice as much for half the RAP.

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
