# Doppel Dioramas II

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dita-nih/doppel-dioramas/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dita-nih/doppel-dioramas/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game entered in the [make.fun best spot the difference game bounty](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400): eighteen layered diorama worlds — a festival night market, a paper crane harbor, an ember volcano village, a rainy tram street and fourteen more — each hiding 10–15 sneaky changes (224 in total) in its twin panel. Edition II rebuilds the art with hill ridges, lit skylines, perspective plazas and large readable props, and grows the trick catalogue to sixteen mutation kinds.

## How it plays

- **16 sneaky mutations**: recolour, vanish, appear, shift, resize, flip, pattern swap, sign trick, face swap, shadow stretch, count change, lit windows, accessory, reflection, glow shift and direction — profiled in the in-game Hunt Journal.
- **Flicker-Compare**: hold Space and the two pictures alternate in one frame, so changes pop.
- **3× Sync Lens**: a magnifier locked to the same spot on both panels, cropped from a fresh panel render so clock hands and sign words stay crisp.
- **Hints**: Pulse quadrant, Reveal one, Freeze the clock — streaks earn more.
- **Scoring**: combo multipliers up to ×5, wrong taps cost 5 seconds, S/A/B/C grades, 1–3 stars per world (54 total), Sneaky meters and per-level challenge targets.
- **Modes**: Campaign (18 worlds, unlocks), Blitz 90, Zen, and Daily Seeds for days 1–30.
- Full keyboard play (arrows + Enter), mouse and touch, synthesised WebAudio sounds, achievements and a World Map.

## Run it

Serve `game/` with any static server, or:

```sh
node serve.ts
# open http://localhost:8080
```

Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

Built for [make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400). MIT licensed — see LICENSE.
