# Development workflow

How to build the hack and test it in DuckStation. Every command runs from the repo root.

## Layout

| Path | What it is | In git? |
|---|---|---|
| `patches/*.js` | One file per hack step. Each patch lists its address, the bytes it expects (`from`) and the new bytes (`to`). | yes |
| `tools/` | `ds.js` (emulator automation), `build.js` (patch builder), `gdb.js`, `mips.js`, `iso.js`, `patchlib.js` | yes |
| `docs/notes/` | reverse-engineering notes, one file per area | yes |
| `game/` | disc image, BIOS dumps, memory card saves (`game/save/`) | **no** |
| `tools/duckstation/` | portable DuckStation | **no** |
| `states/`, `out/` | save states, RAM dumps, screenshots, extracted disc files | **no** |

## Build

```
node tools/build.js           # verify every patch against the disc, write the .ppf next to the .cue
node tools/build.js --check   # verify only
node tools/build.js --ram     # also write the patches into the running game
```

- The build stops if any patch's `from` bytes don't match the disc, or if two patches overlap.
- DuckStation applies the .ppf at boot (`LoadImagePatches = true`, which `ds.js setup` sets).
- **Which file a patch targets:** `MAP.BIN` (Settings menu and world map) is loaded at `0x800da258`. The main program `SLUS_013.75` is loaded at `0x80010000` after a 0x800-byte header. Both are mapped one-to-one, so RAM address − base = file offset.
- **Save states hold RAM, code included.** After rebuilding, either boot fresh, or load a state and run `build.js --ram`.

## Test

```
node tools/ds.js start [state]       # boot (or load a state)
node tools/ds.js press right 700 cross 1500   # buttons; give menus about 0.7 s between presses
node tools/ds.js shot out/shots/x.png
node tools/ds.js save <name> / load <name>
node tools/ds.js peek <addr> [len] / poke <addr> <hex>
node tools/ds.js watch <addr> w 4 60 -- <press steps>   # where does the game write this?
node tools/ds.js func <addr>                            # disassemble a function
node tools/ds.js card <file.gme|.mcd>                   # memory card in slot 1, then restart
```

- F5 toggles 4× fast-forward.
- **F10 takes a clean screenshot** (game picture only, 800×600) into `tools/duckstation/screenshots/`. `ds.js hotkey Screenshot` presses it. Screenshots for the hack's page go in `screenshots/` at the repo root, with captions in its README.
- **Caution with `build.js --ram` on old save states (29 Nov 2026):** on `lv65map` (a state from before the patches), writing every patch into RAM and then going Options → Settings crashed the game (bad reads from `80043684`). It worked without `--ram`, with only `coin-potential` poked in, and from `h_map` (a state booted with the patched disc). So it was a testing artifact, not a bug in the hack. For a screen that loads a new overlay, prefer a state booted with the patched disc, or patch only what you're testing.
- The full command list is at the top of `tools/ds.js`.

## Getting into a late-game battle quickly

1. Run `ds.js card game/save/<file>.gme`, restart, then choose Continue → slot 1. The LV65 save is at Lar Dellue.
2. Or load the state `lv65tower` and press Triangle → Tower → pick a floor.
3. On the world map, the cursor is a free-moving quill: hold a direction, then press Cross on a connected location.
4. To end a battle at once, set each enemy's flags to `0x0d` and HP to 0 (their slots follow the party in the roster), then end the turn. See battle-death.md.

## Release (not built yet)

- A PPF doesn't update the sectors' EDC/ECC. A release needs them regenerated: an xdelta against the Redump Track 1, plus a pop-fe EBOOT for PSP/Vita.
- Ship only patches, never game data.

## Release disc image (29 Nov 2026)

- `node tools/make-disc.js` writes `out/release/Hoshigami Reforged.cue` + 5 tracks: every patch baked into Track 1, with each touched sector's EDC/ECC recomputed (35 sectors). It self-tests the EDC/ECC code against untouched original sectors first.
- Checked: all 232,993 Mode 2 data sectors have a valid EDC (3,207 Form 2 sectors carry none). Boots in DuckStation without the PPF (`DS_CUE=<cue> node tools/ds.js start`): REFORGED title, Permadeath row, Navigation OFF.
- This image is the input for the PSP EBOOT and for an xdelta release patch.

## PSP EBOOT (personal build, 29 Nov 2026)

- `sh tools/make-eboot.sh` → `out/pbp/PSP/GAME/HOSHIGAMI/EBOOT.PBP` (212 MB, compression 9). Copy the `PSP` folder to the memory stick root; needs custom firmware.
- Uses **PSXPackager v1.6.3** (`tools/psxpackager-1.6.3/`, git-ignored; github.com/RupertAvery/PSXPackager). v1.8.0 needs the .NET 10 runtime, which this PC doesn't have. Run with `-v 1`: its progress bar crashes without a real console.
- PSXPackager's database names the game "Hoshigami - Running Blue Earth" (sic); `tools/pbp-title.js` sets the XMB title to "Hoshigami: Reforged". `tools/pbp-info.js` lists sections, PARAM.SFO and checks the embedded PNGs.
- **Checked:** ICON0/PIC0/PIC1 embedded byte-identical; boots in DuckStation from the PBP (intro movie plays, REFORGED title); extracted back to BIN/CUE it is bit-identical to `out/release` (Track 1 and all 4 audio tracks, TOC intact). Not yet run on real PSP hardware.
