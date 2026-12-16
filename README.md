# Postcards from the Twin Moons — Second Mailing

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/RenaLarsy/makefun-twin-moons-second-mailing/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/RenaLarsy/makefun-twin-moons-second-mailing/reward.svg)

A spot-the-difference postcard hunt. The Twin Moons mail office has sent a
second mailing — and every postcard arrived with a **misprinted twin**.
Twelve scenes, ten little changes hiding in each: **120 differences** to find.

![Gallery](screenshots/01-gallery.jpg)
![Gameplay](screenshots/02-gameplay.jpg)

## How to play

Open `game/index.html` in a browser (or serve the folder:
`python3 -m http.server 8000 --directory game`), pick a postcard from the
gallery, and compare the original against its misprinted twin.

- **Tap / click** a difference on *either* postcard. Found spots get a golden
  ring on both panels and fill the progress dots.
- Wrong taps shake the postcard, stamp a red ✕, and cost 25 points.
- You start each hunt at 1,000 points, gain 100 per find, and lose 2 points
  per second — so a fast, clean inspection pays.
- **Hints** (3 per postcard, −75 pts) pulse blue rings around a remaining
  difference. The **magnifier** zooms 2.3× wherever your pointer hovers —
  handy for sign text, crate numbers and clock faces.
- **Keyboard:** arrow keys move the marker, `Enter` marks a difference,
  `Tab` switches panels, `H` hint, `M` magnifier, `Esc` back to the gallery.
- Finish a postcard for 1★; finish quickly, cleanly and hint-free for 3★.
  Stars, best scores and best times are saved in `localStorage`.

## The twelve postcards

| # | Postcard | Setting |
|---|----------|---------|
| 1 | Harbor at First Light | mail boat, pier sign, quay lamps |
| 2 | Sunmarket Morning | market stalls, bunting, melon cart |
| 3 | Observatory Hill | dome, telescopes, crystal clusters |
| 4 | Mushroom Hollow | spotted-roof post office, fireflies |
| 5 | Oasis Rest Stop | camels, palms, one proud cactus |
| 6 | Snowbell Village | snowmen, frozen pond, decorated pine |
| 7 | Sky Island Post Route | balloon deliveries, rope bridge |
| 8 | Twilight Station | the 7:04 to Moonrise, platform signs |
| 9 | Garden Tea Party | four cups, one teapot, zero hurrying |
| 10 | Lighthouse Night | banded tower, night boat, shore lamps |
| 11 | Festival of Two Moons | ferris wheel, lanterns, prize cart |
| 12 | The Midnight Library | bookcases, globe, a suspicious kite |

Differences span nine kinds: **colour** changes, **missing** and **added**
objects, changed **sign text / numbers**, **moved** objects, **pattern**
changes, **count** changes (coconuts, teacups, bunting flags…), **flips**,
**size** changes and small **details** (a hat appears, a lamp goes out, a
clock jumps ahead). They are designed to be *readable*, not pixel-hunting:
every misprint is a clear, nameable change, and the win screen lists all ten.

## How it is built

- **Zero external assets.** No image files, no web fonts, no network calls.
  Every scene is painted procedurally on `<canvas>` from a shared painter
  (`game/src/paint.js`): twelve backdrop painters plus ~30 prop painters
  (houses, boats, creatures, stalls, trains, a ferris wheel, a camel…).
- Each scene is data (`game/src/scenes.js`): a list of placed props, ten of
  which carry a `diff` describing how the misprinted twin changes them.
  Both panels are painted by the *same* code with a seeded PRNG reset per
  paint, so the two postcards are identical outside the ten misprint spots.
- Game logic (`game/src/game.js`): gallery campaign map with live painted
  thumbnails, two-panel hunts, hint pulses, magnifier lens, keyboard marker,
  timer / score / stars, mistake feedback, WebAudio sound effects (no audio
  files), win overlay with the full difference list, responsive layout and
  `prefers-reduced-motion` support.
- `main.ts` is a deterministic dossier generator (Node stdlib only): it
  audits the scene data — exactly 10 differences per scene, labelled,
  hit-areas in bounds and unambiguous — fingerprints the game sources, and
  writes `dossier.json`. Run it with `node main.ts`; two runs produce
  identical bytes.

## Screenshots

| | |
|---|---|
| ![Gallery](screenshots/01-gallery.jpg) | ![Gameplay](screenshots/02-gameplay.jpg) |
| ![Hint and magnifier](screenshots/03-hint-magnifier.jpg) | ![Win screen](screenshots/04-win.jpg) |

## License

MIT — see [LICENSE](LICENSE).
