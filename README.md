# clockwork-manor

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/asdjiajuu/clockwork-manor/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/asdjiajuu/clockwork-manor/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

THE CLOCKWORK MANOR — a point-and-click mystery: explore a manor, collect items, solve an eight-step puzzle chain, crack the clock's secret code and steal the Star Sapphire.

## Run it

```sh
# open game/index.html in a desktop browser — static files, no build, no network
```

## How to play

- **Click** the world to explore: doors, furniture, the fireplace, the sundial.
- **Click an inventory item**, then click something in the scene to use it on it.
- **H** asks for a hint (−50 points). **P** pauses, **M** mutes, **R** restarts.
- The puzzle chain: brass key → library → candle → light it → brass gear → sundial + oil → silver key → desk drawer → clockwork heart → the clock's code (three clues: desk note, torn page, sundial plaque) → the secret room → the Star Sapphire.
- Score: +100 per puzzle solved, plus a time bonus on victory. Best score is saved in your browser.

## Files

- `game/index.html` + `game/src/` — the game (plain static files, no assets, no network)
- `tests/logic.test.mjs` — 13 logic tests, including a full playthrough (`node --test tests/logic.test.mjs`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output dir and writes `dossier.json`
- `screenshots/` — 4 real captures of the game running

---

<sub>Entered on [make.fun](https://make.fun/?ref=keen-quasar-41&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
