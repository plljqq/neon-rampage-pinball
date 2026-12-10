# Neon Rampage

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/plljqq/neon-rampage-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/plljqq/neon-rampage-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

A pinball table that runs in a desktop browser from its own static files, with no build step and
no network request.

## Play

```bash
node serve.ts          # serves game/ on http://localhost:8080
```

- **Z** / **Left arrow** — left flipper
- **M** / **Right arrow** — right flipper
- **Space** — start a game
- **P** — pause
- **N** — nudge the table

## What's in it

Three bumpers and two slingshots score; knock both drop targets down to light the ramp and raise
the multiplier; the ramp pays a bonus. Three balls to a game, and the best score is kept in the
browser.

| File | Job |
|---|---|
| `game/src/table.js` | Where everything on the table sits, in the 1280x720 playfield |
| `game/src/physics.js` | The ball against the walls, bumpers, slingshots, targets and flippers |
| `game/src/world.js` | Score, multiplier, targets, ramp, balls, and what a step reports |
| `game/src/render.js` | Drawing the table, the ball, the HUD and the panels |
| `game/src/main.js` | The one loop: fixed 1/120 s steps, four screens |
| `game/src/shots.js` | The scenes behind `?shot=start|play|end` for the screenshots |
| `main.ts` | Hands the game in and writes the dossier the judge reads |

## Handing it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This entry is for the [make.fun best pinball game bounty](https://make.fun/bounty/best-pinball-game-20261208-1600).
