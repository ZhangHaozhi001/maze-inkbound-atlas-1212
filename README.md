# Inkbound Atlas

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ZhangHaozhi001/maze-inkbound-atlas-1212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ZhangHaozhi001/maze-inkbound-atlas-1212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A lantern maze for the desktop browser, built for the make.fun
[best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) bounty.

You are the last cartographer of the Gilded Dark. Your lantern charts
each maze as you walk: the parchment map in the sidebar inks in where
you have been, and stays blank where you have not. Gather every ember
key to unbar the gate, spend flares to flood the dark with light,
leave chalk marks at the junctions you fear, gather ember motes
that shave two seconds off the clock, and mind the shades —
one touch unmakes your route and sends you back to the start with
ten seconds added to the clock. Every run is timed and step-counted
against par, and rated one to three stars.

## The five charts

1. **Mossgate** — a gentle green maze, two keys, no shades.
2. **Violet Hollow** — the first shade starts hunting your lantern.
3. **Ember Vault** — copper walls, two shades, tighter light.
4. **Tideglass Deep** — four keys under teal glass.
5. **The Gilded Dark** — the largest chart, three shades, gold on black.

Each maze is generated from a fixed seed, so every player races the
same corridors and par means the same thing for everyone.

## Controls

- **WASD / arrow keys** — walk the corridors (hold to keep walking)
- **Click a tile** — chart the shortest route and follow it
- **F** — light a flare, widening the lantern for a few seconds
- **Q** — leave or lift a chalk mark
- **R** restart · **P** pause · **M** mute · swipe on touch screens

## Running it

The game is plain static files with no build step and no network
requests. Serve the `game/` folder with any static server and open
`index.html`, or open the file directly in a desktop browser.

`main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`
with the kit library in `vendor/`.

## Source layout

- `game/src/maze.js` — generation, braiding, breadth-first routes
- `game/src/state.js` — a run: keys, shades, fog, par, stars
- `game/src/render.js` — walls, lantern light, actors, gate
- `game/src/minimap.js` — the parchment chart that fills as you go
- `game/src/input.js` — keyboard, mouse and touch intents
- `game/src/audio.js` — synthesized footsteps, chimes and stings
- `game/src/levels.js` — the five charts and their palettes
- `game/src/main.js` — loop, movement, screens and HUD

MIT licensed. All art is drawn in code; all sound is synthesized.
