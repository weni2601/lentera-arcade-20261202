# LENTERA — Penjaga Kunang

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/weni2601/lentera-arcade-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/weni2601/lentera-arcade-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original offline arcade game for the make.fun bounty "Make the best arcade game". You are a paper lantern at the bottom of a night sky: catch falling fireflies for score, dodge falling embers. One rule, readable in a second — catch light, avoid embers.

Scoring pays for risk: firefly +10, rare golden firefly +50; combo multiplier ×1–×5; graze (catch at the lantern's edge) doubles the catch; near-miss ember +5. An ember hit costs 1 life and resets the combo. 8 waves of escalation, 14 seconds each: straight drops → zigzag → clusters/arcs → heavy rain with fast embers.

## Controls

- Move: ←/→ or A/D, or the mouse
- Dash: Space (1.2 s cooldown)
- Pause: P / Esc — restart instantly: R

## Play

Open `game/index.html` in a desktop browser — static files only, no build step, no network requests. `main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see LICENSE.
