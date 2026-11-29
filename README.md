# Demolition Yard — Physics Sandbox

[![best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/JACKETAGENT-ID/physics29-vocaine/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/JACKETAGENT-ID/physics29-vocaine/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A 2D canvas physics sandbox set in a demolition yard. Stack crates, beams,
steel blocks and live barrels into towers, pyramids, walls and bridges —
then knock them down with a swinging wrecking ball and an aimable cannon.
Barrels explode and chain-react; every topple and every blast scores.

- **Build:** toolbar spawns crates, beams, steel, barrels and boulders;
  click to drop, drag any piece (or the wrecking ball itself) with the
  mouse; one-click presets raise a tower, pyramid, wall or bridge.
- **Demolish:** steer the tower crane with ← →, haul the ball and let it
  swing; aim the cannon with ↑ ↓ and fire with Space.
- **Challenge mode:** a fixed seeded tower, five shells, 1,500 points to
  clear it.
- **Feel:** a hand-written impulse physics engine (SAT collision, friction,
  restitution, sleeping bodies, rope constraint), dust and debris particles,
  floating score popups, and synthesised WebAudio thuds, clanks and booms —
  no assets, no network, everything under `game/`.

[Leaderboard](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

## Play

Serve `game/` with any static server (for example
`python3 -m http.server` inside `game/`) and open `index.html`.

## Files

- `game/` — the game: `index.html` + `styles.css` plus one module per job
  (`engine.js`, `parts.js`, `crane.js`, `render.js`, `effects.js`,
  `sound.js`, `input.js`, `ui.js`, `scenes.js`, `game.js`, `main.js`).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored `buildDossier`.
- `screenshots/` — real renders of the game running in a browser.
