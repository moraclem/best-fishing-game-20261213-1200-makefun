# TIDELEDGER — one dawn, four waters, 24 species

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/moraclem/best-fishing-game-20261213-1200-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete dawn-harbor fishing day in the browser: cast into four different
waters, read the bite, then fight the fish by reading its mood — reel when it
rests, give line when it runs — and write every catch into the ledger.

**Content:** 24 species (glass sprat to dawn swordfish, each with its own
silhouette, markings and fight), 4 fishing spots (Pier Steps, Coral Reef,
Mangrove Shade, Lighthouse Deep), 5 times of day that change what feeds,
11 pieces of tackle (3 rods that change the cast, 5 lures that change what
bites, 3 lines that change how much tension a fight can hold), daily kitchen
orders with bonuses, a species ledger with best weights, and a persistent
save. Sound is synthesized with WebAudio — no assets, no network.

## How to play

1. **Cast** — hold SPACE (or mouse) to charge power, release to throw.
   W/S sets how deep the lure sinks; depth decides who can bite.
2. **Bite** — nibbles tease the bobber. On the hard dip and the red **!**,
   press SPACE inside the shrinking ring to set the hook.
3. **Fight** — hold SPACE to reel, release to give line. Reel while the fish
   RESTS or is TIRED; give line while it RUNS or DIVES; hold steady through
   the LEAP. Tension past the white SNAP mark parts your line. Mashing loses.
4. **Day** — every 6 casts the light turns: dawn, morning, noon, dusk,
   night. Species feed at their own hours, depths and waters.
5. **Ledger** — coins buy gear, kitchen orders pay bonuses, and the log
   tracks all 24 species with star ratings and best weights.

## Controls

| Key | Action |
|---|---|
| SPACE / mouse hold | charge cast · hook · reel |
| W / S or ↑ / ↓ | lure depth |
| 1–4 | move to Pier / Reef / Mangrove / Lighthouse |
| B | tackle shop |
| L | catch ledger |
| H | help |
| P | pause |
| M | mute |
| R | start a new day |

Screenshots in `screenshots/`: a dawn swordfish leaping on the line at
Lighthouse Deep, a landed ember snapper on the reef, the four waters with
their resident species, and the tackle shop at night.

## Run it

Serve `game/` with any static server, or `node serve.ts` and open
http://localhost:8080. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` + `screenshots/` and writes `dossier.json`.
