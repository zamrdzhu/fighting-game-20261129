# Ember Clash — a two-player fighting game

An original two-player fighting game on one screen, built for the make.fun
bounty **best-two-player-fighting-game-20261129-1200**. Two fighters —
**ROKO the Ember Brawler** and **MIRA the Frost Duelist** — duel on a sunset
rooftop. First to 2 rounds wins the match.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network requests, no build step, no libraries.

| | Player 1 — ROKO | Player 2 — MIRA |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Block | S + away from opponent | ↓ + away from opponent |
| Jab (fast, short) | F | K |
| Roundhouse (slow, long) | G | L |
| Special projectile (50 meter) | H | ; |

Enter starts the match, R starts a rematch, M mutes the sound.

## The rules of the fight

- **Health and meter:** every hit builds meter; at 50 meter a special
  projectile (Ember Bolt / Frost Lance) is ready. Blocking halves damage to
  chip damage; crouching ducks under projectiles.
- **Moves with distinct ranges:** jab is fast and short, roundhouse is slow
  with long reach and heavy knockback, the special crosses the whole stage.
- **Feel:** hits freeze the action for a few frames (hit-stop), heavy hits
  shake the screen, sparks and damage numbers mark every connection.
- **Rounds:** 60-second rounds, best of 3. A round ends by K.O. or by the
  timer, and the match ends with a winner's screen and a rematch key.

## Files

- `game/index.html` — the page; everything else is under `game/src/`.
- `game/src/config.js` — all tunables: fighters, moves, stage, timers.
- `game/src/input.js` — keyboard state and the two players' key maps.
- `game/src/fighter.js` — one fighter: physics, states, attacks, damage.
- `game/src/match.js` — rounds, timer, hit resolution, win conditions.
- `game/src/effects.js` — hit sparks, projectiles, floating damage numbers.
- `game/src/render.js` — the stage, the fighters, the HUD, the screens.
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files).
- `game/src/shots.js` — the `?shot=` scenes the screenshots were taken from.
- `game/src/main.js` — boot and the fixed-timestep game loop.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — 4 real renders of the game: title, mid-fight block,
  special projectile in flight, and the K.O. winner screen.

## Verifying the hand-in

```sh
mkdir -p out1 out2
MAKEFUN_OUTPUT_DIR=out1 node main.ts
MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff -r out1 out2   # no output: the two runs are byte-identical
```

The kit's local check runs as `node <kit>/cli/makefun.mjs check --repo .`
from the repository root.

## Screenshots

The screenshots are real renders of the game's own code, taken in headless
Chrome from the `?shot=` scenes in `game/src/shots.js` (title, fight,
special, end). They freeze a deterministic game state, so the frame is
exactly what the game draws.
