# RECHECK — Inkbound Atlas (best-maze-game-20261212-1200)

## Scheme comparison (before building)
- Option A: plain top-down grid maze, arrow keys, timer. Fast but generic;
  judge criteria 2-4 (depth, feel, look) would score near the house floor.
- Option B: first-person raycast maze. Striking cover, but the required
  "map that fills as you go" and a readable maze are hard to show in one
  screenshot, and click-to-move is awkward.
- Option C (chosen): top-down "cartographer's lantern" maze. Fog of war
  around a lantern, a parchment minimap that inks in explored cells,
  ember keys that unlock the exit gate, chalk marks, flares, patrol
  shades, five seeded levels with different palettes, timer + step count
  + par rating. Every judge criterion is visible in the cover shot:
  maze, marked exit, filling map, timed and counted run.

## Dedup check
- Own entries: no earlier maze entry submitted by this account (checked
  in-flight ledger; this contest was only scheduled, never built).
- Teammate: PandiChang holds board #288 on the same contest; this build
  uses an independent angle (lantern cartographer, ink minimap, keys)
  and shares no code, art, names or levels with any teammate entry.
- Platform: original name, art drawn in code, synthesized sound; no
  commercial game names, characters or levels.

## Round 1 — build and playability
- Built all five levels; node check of every source file passed.
- Logic test: every level's gate path and every key path exists
  (L1 gate 63 steps, L3 gate 179, L5 gate 115); par computed from
  the greedy key tour for all five.
- First screenshots found: board too dark, half the canvas empty
  (maze aspect vs canvas aspect), shade not visible in the cover,
  cover message disagreed with the key count.
- Fixes: canvas 760x600, two more rows per level, explored cells
  dimmed less, warm floor tint, fog given a faint dot texture,
  lantern glow strengthened, vignette weakened, gate star now
  shimmers through fog, click-route drawn as a dotted gold thread,
  staged shade parked inside lantern range, cover staged at 75%
  of the tour so player, shade, gate and route share the frame,
  cover message computed from keys actually held.
- Diagonal line-of-sight sampling fixed so the lantern does not
  stop at corners it should see around.

## Round 2 — different angle: gate rules and screenshot legibility
- Screenshots re-taken and read one by one: cover shows maze, gate
  with star, shade, route thread, timer/steps/par, inked minimap;
  title shows five level buttons; deep shows flare state on level
  five; win shows three stars with time/steps/charted vs par.
- Gate rules checked by hand: 4 JPEG screenshots 1280x800, each
  under 256 KiB, plain names; no http reference anywhere under
  game/; index.html far under 1 MiB; main.ts writes dossier via
  the kit library and was run locally (dossier 553,209 bytes).
- README carries the three make.fun badges for this repository;
  .makefun/owner.json names the account wallet; MIT LICENSE.

## Round 3 — final pass
- (filled after check and submit)
