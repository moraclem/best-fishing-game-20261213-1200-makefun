# GLACIERLINE — ice fishing through clear lake ice

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

A side cross-section of a frozen northern lake: aurora sky, shelter tent and
angler on the ice, and clear blue water below where every fish swims in view.
Pick one of six auger holes (reed shallows to deep basin) and one of four
watches (dawn to aurora night) — 20 species feed at different spots, depths
and hours, from pumpkinseed to lake sturgeon.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No build step, no network, no assets — all art and sound are generated in code.

1. **Pick** a hole and a watch with the chips at the top.
2. **Jig** — `SPACE` drops the jig; `W`/`S` or the mouse sets its depth.
   Tap `SPACE` in a steady rhythm near the shadow fish to build its
   interest. Mashing spooks it. When the bobber dips — **BITE!** — hit
   `SPACE` to set the hook.
3. **Fight** — hold `SPACE` or the mouse to reel. Read the LINE gauge and
   the fish's mood: reel while it rests, give line while it surges, steer
   with `A`/`D` away from timber and ice edges. Pin the red and the line
   snaps; go slack and the hook shakes free.
4. **Day** — land 8 counted catches to finish the day, fill the lodge
   order for a bonus, spend coins in the gear shop (rod, line, jig, auger,
   sonar, heater — each tier moves a real number), and fill the 20-species
   catch log. Progress persists in `localStorage`.

Keys: `L` log, `B` shop, `Esc` close panel.

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/species-catalog.js` — 20 species, 6 spots, 4 watches
- `game/src/ice-water-render.js` — sky/ice/water cross-section, fish painter
- `game/src/jig-and-bite.js` — attraction, rhythm, the bite window
- `game/src/fight-tension.js` — moods, tension, steering, failure reads
- `game/src/shop-and-log.js` — gear tiers, lodge order, log/shop panels
- `game/src/save-state.js` — versioned localStorage save
- `game/src/audio-synth.js` — synthesized bite/reel/splash sounds
- `game/src/main.js` — state machine, input, HUD, screenshot scenes
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier
- `screenshots/` — four real renders (`?shot=cover|fight|log|shop`)

MIT licensed. Tight lines — mind the red zone on a surge.
