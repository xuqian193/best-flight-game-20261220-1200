# WETLINE 6,137 — don't drop on the fire — wet the line ahead of it

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/xuqian193/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/xuqian193/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

An entry for the make.fun **best-flight-game-20261220-1200** bounty. A noon
water-bomber sortie over a lake valley: scoop 6,137 litres off the water low
and slow, haul it uphill with a stall speed that rises with every litre,
lead the wind so the plume lands on the flames, and hold the fireline off
eight shore cabins.

## The sortie

- **Scoop window** — under 95 ft, 68–115 kt, wings level over the lake;
  hold SPACE and the probes drag you slower as the tank fills.
- **Heavy aeroplane** — a full 6,137 L tank raises the stall from 62 to
  84 kt. Climb gentle, turn wide, or meet the pines.
- **Lead the drop** — the plume keeps your speed, falls, and drifts with
  the wind. The white ring marks where it will really land (kept on screen);
  the banner counts the lead and drift in metres.
- **A living fireline** — the head fire creeps west, embers spot ahead of
  it, cabins heat up and burn if you ignore them. Doused ground steams.
- **6 contracts** — fire under 75% down to under 18%, wind 6 → 18 kt.
- **4 refits** — 8,137 L belly tank, foam concentrate, high-lift props,
  twin scoop probes, bought with contract cash between sorties.
- **Fuel and hull** — make a low gear-down pass over the south-shore dirt strip to
  refuel and patch up. Scooping beats the hull; so do the trees.

## Controls

Arrows / A-D bank · W-S pitch · Shift/Ctrl throttle · SPACE scoop ·
B drop · G gear · F flaps · C chase/cockpit camera · P pause ·
mouse drag steers. Desktop browser, keyboard + mouse, no network.

## Run it

Open `game/index.html`, or `node serve.ts` then visit the local address it
prints. Tests: `node --test tests/game.test.mjs`. Screenshots:
`node shoot.mjs` (seeded real renders into `screenshots/`).

## Layout

`game/src/` one job per file — `config`, `random`, `world`, `flight-model`,
`fireline`, `scoop-and-drop`, `instruments`, `render`, `input`, `audio`,
`shots`, `main`. `main.ts` hands the entry in; `vendor/makefun-game.ts`
is the make.fun kit library, unmodified. MIT licensed.
