# spot-the-difference-pasar-malam

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/fajartmtm/spot-the-difference-pasar-malam/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/fajartmtm/spot-the-difference-pasar-malam/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Pasar Malam — Spot the Difference: an original Indonesian night-market spot-the-difference game with 4 hand-coded canvas scenes (coffee stall, fairground, fruit stall, fishing pier), 7 differences per level, hints, timer, score, generated WebAudio sounds, and mouse + keyboard play, fully offline.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 — or open game/index.html directly
```

## How it works

Every scene is drawn twice from the same code in `game/game.js`; the
right-hand picture flips exactly seven details, each declared with its
click target in the level's `diffs` list. Found differences get a green
ring and check on both pictures, the remaining counter counts down, wrong
clicks cost points, and three hints per level pulse one unfound spot.
`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sa3ekpgs&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
