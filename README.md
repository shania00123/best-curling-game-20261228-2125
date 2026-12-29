# Glasshouse End — called-shot curling: 10 ends, 16 stones, 6 calls, 4 skips, 3 rinks

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/shania00123/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/shania00123/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Call the shot before you throw it. In **Glasshouse End** every delivery
starts with a call — DRAW, GUARD, FREEZE, TAKEOUT, RAISE or PEEL — and
making your call earns call points and builds the streak on the
scoreboard, while the match itself is honest curling: 8 stones each,
the free-guard zone for the first four stones, hammer last, blank ends
keep hammer, counting stones haloed gold, the measure when it is close,
and an extra end when it is tied.

Three rinks skate differently (keen Glasshouse ice, heavy Harbour ice
that curls everything, fast Aurora night ice), and four rival skips —
Mabel Quist, Tomas Rye, Ingrid Solberg and Theo Marchand — read the
house, call their own shots and miss by exactly as much as who they are
says they should. Stones curl late as they slow; sweeping stretches the
slide and straightens the line, leaving a polished brush trail behind
two working sweepers. Weight is named the way skips name it: guard,
draw, tee, hack, takeout, peel.

## How to play

Open `game/index.html` in a desktop browser (static files, no network,
no libraries), or `node serve.ts` and open http://localhost:8080.

- **Menu:** ←/→ rink · ↑/↓ rival skip · TAB ends (4/6/10) · ENTER take the ice
- **Call:** 1–6 choose DRAW / GUARD / FREEZE / TAKEOUT / RAISE / PEEL
- **Aim:** mouse moves the skip's broom; the dotted line is the predicted
  curl and rest position
- **Weight:** mouse wheel or ↑/↓ · **Turn:** Q in-turn, E out-turn, W straight
- **Deliver:** ENTER (or double-click) · **Sweep:** hold SPACE or mouse
  while the stone runs · **R** instant replay · **M** mute

## Run it

```sh
node serve.ts
# hand-in check:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
