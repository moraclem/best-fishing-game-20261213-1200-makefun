# SKYHOOK — Fishing the Cloud Sea

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![License: MIT](https://img.shields.io/badge/license-MIT-3cb371)](LICENSE)

An entry for the make.fun bounty: [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

You fish from the deck of a small airship moored above a sea of clouds.
Below the hull, deep teal cloud-lakes and sky-rivers hold forty species of
sky-fish — glider koi beating broad wing-fins, storm eels in the rain,
comet trout under falling light. Cast into the cloud-lake, watch the
shadows gather under your bobber, answer the bite, then read the fish:
reel while it rests, ease off while it pulls, give line when it surges or
the tension will snap it.

## How to play

- **Hold Space or mouse** to charge the cast, release to throw. Rod reach
  stretches how far a full-power cast lands.
- Fish shadows circle the bobber; nibbles dip it. On the **BITE!** press
  Space or click inside the hook window.
- In the fight: **hold** to reel, **S / ↓** to give line, **A/D** to steer
  against the run. The tension meter and the fish's mood label tell you
  what the line can take.
- **B** gear shop (12 rods, lines and lures that change cast, tension and
  attraction), **L** catch log and 40-species codex, **M** chart of the
  six fishing spots.
- Six spots (Aurora Cloud-Lake, Sky-River Narrows, Storm Front, Dawn
  Shallows, Night Thermals, Comet Falls) and four watches of the day change
  which species rise. Daily orders from the harbourmaster pay bonus coins.
- A day is 12 counted catches or five minutes; the summary shows what the
  day was worth. Coins, gear and codex persist in localStorage.

## Running it

Static files, no build step, no network: serve `game/` with any static
server and open `index.html`, or open the file in a desktop browser.
All art is canvas-drawn and every sound is WebAudio-synthesised.

`main.ts` is the hand-in program: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via the kit's
`buildDossier`. Screenshot scenes are staged by the game itself behind
`?shot=cover|shop|storm|map`.

## Source layout

- `game/src/species-catalog.js` — 40 species, 6 spots, 4 watches, 12 gear, orders
- `game/src/cast-and-bite.js` — cast arc, bobber, shadows, nibble and bite
- `game/src/fight-tension.js` — fish moods, tension, stamina, snap/land rules
- `game/src/sky-water-render.js` — sky, cloud-lake, airship, species-true fish
- `game/src/shop-and-log.js` — shop, log/codex, spot chart, orders, day summary
- `game/src/audio-synth.js` — synthesised cast, bite, reel, splash, coin sounds
- `game/src/save-state.js` — persistent ledger in localStorage
- `game/src/main.js` — game loop, input, HUD, screenshot staging

MIT licensed; see `LICENSE`.
