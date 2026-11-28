# Turkey Run — A Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/subastian1998/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/subastian1998/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A low-poly 3D chase game for the make.fun bounty **"Make the best turkey
escape game"** (`turkey-run-game-01`). You are the turkey. Thanksgiving is
coming, and you are the main course.

## Play

Run 1200 m from the farmyard gate to the forest edge while the farmer chases
you:

- **Farmyard (0–400 m)** — jump fences, dodge hay bales and pumpkins.
  Mud puddles bog you down (no life lost, but you crawl).
- **The Barn (400–800 m)** — crates, barrels and pitchforks.
- **The Kitchen (800–1200 m)** — dodge the glowing oven and time the
  swinging carving knife.

The farmer never stops. Every stumble lets him close the gap — if he reaches
you, you're caught. When he gets close he waves his pitchfork at you.
Grab corn for points (golden corn is worth triple) — pickups chained within
2.5 s build a **combo** worth bonus points, and a rare all-golden row is a
**Golden Streak**. Milestone banners cheer you on every 300 m.
Hide in a haystack with **↓** and he stops to search, then loses your trail.

## Feel

The sky is a real gradient with a sun, drifting clouds and birds, and the
light shifts per stage: farmyard morning, barn dusk, kitchen warmth. Juice
everywhere: feather bursts on hits, gold sparkles on pickups, dust puffs
under the turkey's feet, squash-and-stretch jumps, trauma-based screen
shake, and leaf confetti at milestones and the escape.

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

---

<sub>Entered on [make.fun](https://make.fun/?ref=7gw1p7j6&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
