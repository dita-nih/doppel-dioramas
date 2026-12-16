# Postcard Twins

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dita-nih/doppel-dioramas/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/dita-nih/doppel-dioramas/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game entered in the [make.fun best spot the difference game bounty](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400): twenty giant illustrated travel postcards — a lighthouse, a breaching whale, a sunset express, a hot-air balloon and sixteen more — each with one huge subject filling the frame and 10–15 giant changes (270 in total) hiding in its twin. Every postcard carries a perforated stamp corner, a postmark and paper grain, and finishing one collects its stamp for the album.

## How it plays

- **20 giant mutations**: recolour, vanish, appear, shift, resize, flip, pattern swap, sign trick, face swap, shadow stretch, count change, lit windows, accessory, reflection, glow shift, direction, beam on/off, silhouette swap, postmark and weather turn — profiled in the in-game Postcard Journal field guide.
- **Wipe-Compare**: drag the slider to split postcard A and B on one frame, so the giant subject's change is cut in two.
- **Flicker-Compare**: hold Space and the two postcards alternate in one frame, so changes pop.
- **3× Sync Lens**: a magnifier locked to the same spot on both postcards, cropped from a fresh panel render so clock hands and sign words stay crisp.
- **Hints**: Pulse quadrant, Reveal one, Freeze the clock — streaks earn more.
- **Scoring**: combo multipliers up to ×5, wrong taps cost 5 seconds, S/A/B/C grades, 1–3 stars per postcard (60 total), Sneaky meters and per-level challenge targets.
- **Modes**: Campaign (20-postcard postal route with stamp collection), Blitz 90, Zen, and Daily Seeds for days 1–30.
- Full keyboard play (arrows + Enter, W and [ ] for the wipe), mouse and touch, synthesised WebAudio sounds, achievements and a Postal Route map.

## Run it

Serve `game/` with any static server, or:

```sh
node serve.ts
# open http://localhost:8080
```

Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

Built for [make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400). MIT licensed — see LICENSE.
