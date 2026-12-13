# Ember Cove — One Day's Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/maxinung/makefun-fishing-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/maxinung/makefun-fishing-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game that runs entirely in the browser. You have one
day at Ember Cove, from six in the morning until eight at night, to fill
your creel and beat the day's goal. Cast from three spots, read the
water, and land what you hook before the light goes.

## Play

Open `game/index.html` in a desktop browser — no build step, no network,
no downloads. Or serve the `game/` folder with any static file server.

Hold to charge your cast, then release. Fish test the bait with small
nibbles before the real plunge — strike on the plunge, not the nibble.
Once a fish is on, reel it in while watching two meters: tension, which
snaps the line if it redlines, and distance, which only closes while
you keep pressure on without overdoing it.

## What is in the cove

- Ten species across three spots, from easy harbor fish to rare deep
  catches worth real coin.
- A catch log that counts every fish and a creel you sell at the harbor,
  so the day's worth is always on screen.
- A shop for better rod, line and lures, a journal of what you have
  caught, and a daily goal to chase.
- Sound synthesised live with WebAudio — water, splashes, the reel —
  with no audio files and no external assets.

## Source layout

The game is plain scripts under `game/src/`, one job per file: `data`
(species, spots, shop), `fish-art` (drawing the fish), `render` (the
cove and the line), `ui` (meters, log and panels), `audio` (synthesised
sound) and `main` (the day loop and screens).

`main.ts` at the repository root is the entry program: it copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with
the vendored make.fun library in `vendor/`. Run it locally with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

Built for the make.fun best-fishing-game bounty. Join make.fun with
referral code **d14sycdw**.
