[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hz2008729-star/abyssal-reel/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hz2008729-star/abyssal-reel/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# ⚙ ABYSSAL REEL — salvage fishing in the cyber deep

Built for the make.fun bounty
["Make the best fishing game"](https://make.fun/bounty/best-fishing-game-20261213-1200)
(best-fishing-game-20261213-1200).

The trench below the rig is full of machines that swim. You are the salvage
angler on the dock: charge a cast into neon water, steer a glowing lure past
riveted mechanical fish, strike when the bite ring crosses green — then hold
the tension sweet-spot while an overclocked Sawfin Shark surges against your
line. Every catch is weighed, counted in the salvage log and sold; the day's
worth buys rod, line, lure and reel upgrades in the workshop before tomorrow's
deeper water.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no dependencies.

- **Cast** — hold mouse / Space to charge, release to launch (trajectory shown)
- **Lure** — steer with mouse / WASD, click or `J` to jiggle and attract fish
- **Strike** — press Space / click when the shrinking ring crosses the green
- **Fight** — hold to reel, release to give line; keep tension in the green
  sweet-spot to drain stamina, stay out of the red SNAP zone, and answer
  surge QTEs with ← / → before the line parts
- **Workshop** — `B` or the log button: 4 upgrade tracks × 5 levels

## The game

- **8 mechanical species** — Copper Sprat to the ABYSS LEVIATHAN, each with a
  depth band, fight profile and scrap value; gilded / overclocked /
  ghost-signal mutations multiply the payout and the temper
- **A full day loop** — 8 casts, a salvage log that always shows what the day
  was worth, best-catch tracking, day-end haul summary, deeper richer days
- **Readable fights** — tension gauge with slack / sweet-spot / snap zones,
  fish stamina, line integrity, distance, surge telegraphs with QTE prompts
- Synthesised WebAudio sound, seeded runs (`?seed=`), deterministic
  screenshot scenes (`?shot=fight|cast|caught|shop`)

## Layout

- `game/src/species.js` — fauna, mutations, upgrades as data
- `game/src/state.js` — pure game rules (cast → lure → bite → fight → log)
- `game/src/render.js` — all Canvas drawing
- `game/src/audio.js` — synthesised sound, no audio files
- `game/src/main.js` — boot, input, screenshot scenes
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes dossier)

MIT licensed.
