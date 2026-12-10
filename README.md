# Neon Rampage

A pinball table that runs in a desktop browser from its own static files, with no build step and
no network request. Played with the keyboard: **Z** and **M** (or the arrow keys) swing the
flippers, **Space** starts, **P** pauses.

- Bumpers, slingshots, drop targets, a lit ramp, a multiplier and a three-ball game.
- `game/` is the game: plain ES modules, one job per file.
- `main.ts` hands it in, writing the dossier the judge reads.
