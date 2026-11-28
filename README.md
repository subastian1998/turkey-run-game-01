# Turkey Run — A Thanksgiving Escape

A low-poly 3D chase game for the make.fun bounty **"Make the best turkey
escape game"** (`turkey-run-game-01`). You are the turkey. Thanksgiving is
coming, and you are the main course.

## Play

Run 1200 m from the farmyard gate to the forest edge while the farmer chases
you:

- **Farmyard (0–400 m)** — jump fences, dodge hay bales and pumpkins.
- **The Barn (400–800 m)** — crates, barrels and pitchforks.
- **The Kitchen (800–1200 m)** — dodge the glowing oven and time the
  swinging carving knife.

The farmer never stops. Every stumble lets him close the gap — if he reaches
you, you're caught. Grab corn for points (golden corn is worth triple).
Hide in a haystack with **↓** and he stops to search, then loses your trail.

## Controls

| Input | Action |
|---|---|
| ← → or A / D | Steer between lanes |
| SPACE / ↑ / W | Jump |
| ↓ / S | Hide in a haystack |
| P / Esc | Pause |
| M | Mute |
| R | Restart after an end screen |
| Mouse | Click left / right to steer, middle to jump; on-screen buttons work too |

## Tech

- Three.js 0.184 (vendored as `game/vendor/three.min.js` — no CDN, no
  network requests at all).
- All art is original low-poly geometry built in code; all sound is
  synthesised with WebAudio (no audio files).
- Fixed 60 Hz simulation, seeded RNG (`?seed=N`), deterministic screenshot
  scenes (`?shot=title|chase|kitchen|escaped|caught`).

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Hand in with `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).

## License

MIT — see `LICENSE`.
