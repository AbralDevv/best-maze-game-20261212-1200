# Hedgewright — a chalk & tide maze

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/AbralDevv/best-maze-game-20261212-1200/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/AbralDevv/best-maze-game-20261212-1200/reward.svg)](https://make.fun)

Built for the [make.fun](https://make.fun) best maze game competition.

Survey three daylight hedge mazes as the cartographer of the hedge. The
parchment **Survey** inks itself as you walk, your **chalkline** marks where
you have been, and the one gold thing in the garden — the **Sun Gate** —
is always the way out. Every run is timed and counted.

## The three surveys

1. **The Chalk Garden** — find the gate seal, chalk your turns, learn the hedge.
2. **Slack Water Rows** — tide channels slow you down; plank causeways are
   fast, and tideglass hides in the wet dead ends.
3. **The Warden's Round** — dusk shade, a sealed gate, and a straw scarecrow
   who patrols the fastest line home. Caught: +10 seconds, back to your
   checkpoint — but your chalk survives.

Wrong turns cost: coral poppy tolls bite (+5s, one heart), slack water
slows, and a kite survey is a bargain — it inks a wide circle of the Survey
at once, and the Warden looks up.

## Controls

- **WASD / arrows** — walk · **Shift** — scramble (spends wind)
- **Click a path** — walk there along a ghost route
- **C / right-click** — chalk an ✕ (copied onto the Survey)
- **F** — fly a kite survey · **R** — restart survey · **M** — mute
- **Enter** — begin / next survey / survey again

## Run it

```sh
node serve.ts            # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in output
```

Static files only, no network, no assets: every leaf, wave and poppy is
drawn procedurally on canvas, and every sound is a WebAudio bleep.
Screenshot presets live at `?shot=cover|flood|dark|victory&seed=7`;
`?playtest=1` drives the real click-to-walk input through all three
surveys to victory for headless QA.

## Source layout — one job per file

- `game/src/config.js` — geometry, tile codes, palette (gold = exit only)
- `game/src/rng.js` — seeded randomness and per-tile detail hashes
- `game/src/levels.js` — the three surveys and surveyor ranks
- `game/src/maze-gen.js` — maze growth, BFS solver, placement, solvability proof
- `game/src/state.js` — the run: movement, clock, steps, hazards, scoring
- `game/src/input.js` — keyboard and mouse intentions
- `game/src/render-maze.js` — the hedge garden, cartographer, Warden, kite
- `game/src/render-hud.js` — the Survey panel, decision strip, overlays
- `game/src/audio.js` — procedural WebAudio bleeps
- `game/src/shots.js` — deterministic screenshot staging and the playtest
- `game/src/main.js` — boot and the frame loop
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. An original game: names, art, sounds and levels are its own.
