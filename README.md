# Night Market Dragon — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/joko30-maker/night-market-dragon/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/joko30-maker/night-market-dragon/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference game in vanilla JavaScript and canvas, built for the
make.fun "Make the best spot the difference game" bounty. A little dragon
circles a lantern-lit night market, and the picture on the right has quietly
changed: find every difference across three levels (7, 8, then 10), with
animated markers on both panels, a remaining counter, hints, a par-time
pressure bar, wrong-click penalties and WebAudio chimes. Every pixel is drawn
in code — no image, font or sound files, and no network requests.

## Play

Serve the `game/` folder with any static server and open it in a desktop
browser:

```sh
cd game && python3 -m http.server 8080
```

Then open `http://localhost:8080`. Click a difference on either picture to
mark it. Keys: **H** hint, **R** restart, **Esc** pause.

## Layout

- `game/index.html`, `game/style.css` — page shell and HUD
- `game/src/scene.js` — procedural night-market scene and its variants
- `game/src/levels.js` — level palettes, par times, difference data
- `game/src/game.js` — hunt state, clicks, markers, timer, hints
- `game/src/audio.js` — WebAudio sound synth
- `game/src/main.js` — boot, screens, keyboard
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library
