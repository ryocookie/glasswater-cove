# Glasswater Cove

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=glasswater-cove)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ryocookie/glasswater-cove/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=glasswater-cove#leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ryocookie/glasswater-cove/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=glasswater-cove#leaderboard)

An alpine fishing day in the browser: cast from a wooden dock on a glassy mountain
lake, watch fish circle your bobber, hook the bite, and win the tension fight to land
seven species — from the humble Pebble Perch to the legendary Aurora Koi. Every catch
banks coins; spend them at the dockside shop on rod, line, and lure upgrades, and fish
from dawn to golden hour, when the big ones wake.

![Glasswater Cove — mid-fight, catch log open](screenshots/1-cover.jpg)

## How to play

- **Aim** with the mouse or `A`/`D` / arrow keys. The Shallows, Open Water, and the
  Deep Drop hold different fish.
- **Cast**: hold `Space` or the mouse button to charge power, release to throw.
- **Hook**: when the bobber dips and the `!` flashes, press `Space` or click fast.
- **Fight**: hold to reel, release to let tension fall. Keep the needle in the green;
  ease off when the fish surges or the line snaps. Let it run too far and it shakes free.
- **Shop** (`B`): buy rod, line, and lure upgrades with `1`/`2`/`3` or a click.
  Better gear reels faster, holds more tension, and stirs rarer fish.
- **Log** (`L`): the day's catches and what the day was worth. `Esc` closes panels,
  `M` mutes, `Enter` confirms and starts the next day.
- Dawn and golden hour are prime time for heavy fighters. Add `?seed=N` to the URL
  for a fixed lake.

## Run it

Static files, no build step, no network requests:

```
node serve.ts
```

then open <http://localhost:8080>. Or serve `game/` with any static HTTP server.

## Build the make.fun dossier

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/dossier.json` (and copies `game/` + `screenshots/`) exactly as the
grader does.

## Retake screenshots / play-test

```
node tools/shots.mjs          # writes screenshots/ from shots.json (needs Playwright)
node tools/shots.mjs --play   # real-input play-test + autopilot full day + shop buy
```

Screenshot scenes live behind `?shot=cover|cast|fight|shop&seed=7`; each plays the
real rules forward with an autopilot angler, so every frame is the game itself.

## Source layout

- `game/index.html` — the page; everything it loads is under `game/`.
- `game/src/world.js` — the lake simulation: casting, bites, the tension fight,
  the catch ledger, gear effects, and the day clock.
- `game/src/species.js` — the seven fish and the shop's three upgrade tracks.
- `game/src/render.js` — sky, peaks, water, dock, angler, fish, and the line.
- `game/src/hud.js` — day clock and purse, tension meter, catch card, log, shop,
  title, and day-end summary.
- `game/src/input.js` — keyboard and mouse folded into one intent per frame.
- `game/src/audio.js` — synthesized WebAudio splashes, bites, reels, and jingles.
- `game/src/shots.js` — the autopilot angler and the screenshot scenes.
- `game/src/random.js` — the seeded RNG behind `?seed=N`.
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in (copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`).
- `tools/shots.mjs` — screenshot taker and play-test (not part of the game).

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=glasswater-cove) on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=glasswater-cove).
