# Lantern Tide — The Duskwater Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/rosyidaibnu-ai/lantern-tide-fishing-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/rosyidaibnu-ai/lantern-tide-fishing-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

A fishing game for the browser, built for make.fun's best fishing game bounty.

Cast from a lantern-lit dock across three spots (Lantern Shallows, Reed Bend,
Moonlit Deep) and four times of day. Read the bobber: small nibbles tease, only
the true bite pulls it under with a gold ring. Fight the fish on line tension —
reel while it rests, ease off when it runs, or the line snaps. Every catch is
counted and logged by species, weight and coins; spend the day's earnings in
the dockside shop on rod, line and lure, each of which changes the next cast.
Fourteen casts a day; make the day worth 400 coins, and keep an eye out for
Old Lanternback in the deep water at night.

## Play

Serve `game/` with any static server, or from this directory:

```
node serve.ts
```

then open http://localhost:8080. Controls: hold/release SPACE or mouse to
charge and cast, strike and reel; 1–3 change spot, B opens the gear shop,
L opens the catch log.

## Layout

- `game/` — the game itself: `index.html` plus ES modules in `game/src/`,
  one job each (species table, casting and bite, reel fight, catch log and
  shop, lake/angler/HUD rendering, synthesized audio). No build step, no
  network, no dependencies.
- `main.ts` — hands the game and screenshots in, writing `dossier.json`.
- `screenshots/` — renders of the game (`?shot=cover|bite|shop|night`).
