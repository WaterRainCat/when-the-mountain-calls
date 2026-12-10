# When the Mountain Calls — an ASCII roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/WaterRainCat/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/WaterRainCat/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike, drawn in ASCII. One adventurer, shown as
`@`, crosses a seeded mountain pass of **nine connected regions** on keyboard
turns. Each seed sets exactly one quest — recover a relic, break a curse, or
drive out a beast — and the pass holds one **true clue** that names where it
lies. Gear found in the pass gates the danger: rope for the old bridge,
crampons for the ice, a lantern for the dark ground, pitons to pin a lunging
beast, herbs to break a curse or staunch a wound. Finish the quest and the pass
**changes behind you** — rockfall blocks old paths, fog rolls in, a fallen wall
opens a new gap — and you must walk all the way back down to win. Death ends
the run, and the run reports its outcome.

## How to run

No build step, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from disk (ES modules need `http:` or
`file:` serving that allows module scripts; the static server above is the
reliable way).

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD / hjkl | Move — one keypress, one turn |
| `1`–`4` | Answer an encounter |
| `E` | Attempt the quest at the `♦` site |
| `H` | Use herbs (+4 HP) |
| `M` | Pass map — all nine regions |
| `R` | Restart the run |
| `Enter` | Start from the title screen |

## The quest, the clue, the gear

- **Quest.** The seed picks one of three: **recover the Silent Bell** (region
  7, needs the lantern), **break the curse of the Sunken Chapel** (region 6,
  needs the herb pouch), **drive out the Grey Maw** (region 8, needs the
  rope). The quest site is marked `♦`.
- **Clue.** The cairn (`?`) in region 3 holds the one true clue. It names the
  quest's region outright — follow it and you will not wander.
- **Gear.** Five pieces wait along the climb: pitons (region 2), rope (region
  3), lantern (region 4), crampons (region 5), herb pouch (region 6). Each one
  opens ground that would otherwise cost you: ice without crampons costs 1 HP
  a step, the old bridge without rope costs 3 HP, dark ground without a
  lantern cannot be entered at all, and a piton is the only bloodless answer
  to a lunge.

## Encounters

An ordinary encounter — a goat, a wraith, a troll — is a choice with four
priced ways out, printed on the screen before you pick:

1. **STRIKE** — −3 HP. You win and keep the loot.
2. **SHOVE** — the beast dies, but the span it stood on collapses: no loot,
   and that way is rubble now.
3. **PIN** — −1 piton. No blood, no damage — but the piton stays in the
   mountain.
4. **STEP AWAY** — −1 HP, and the beast is still there, waiting.

There is no free way past. The cheapest option in HP is never free, and the
free-looking one costs you the road.

## The way back

Resolving the quest changes the pass: rockfall blocks old paths on the
Traverse and the Steps, fog rolls into the Chapel, and a fallen wall at the
Cairn opens a gap that was not there on the way up. The banner says so, the
rubble shows on the map, and the way down is not the way up. Reach region 1
with the quest done and the mountain lets you go.

## Layout

```
main.ts                  the hand-in program (Node 22, stdlib only)
serve.ts                 tiny static server for local play
vendor/makefun-game.ts   make.fun's dossier library, unchanged
game/
  index.html             the page; loads src/main.js, nothing else
  src/
    config.js            tuning numbers, palette, layout
    rng.js               seeded RNG (mulberry32)
    data.js              regions, quests, gear, beasts, words
    world.js             seeded generation + the changed return
    state.js             the run: turns, movement, quest, death
    encounter.js         the four priced options
    path.js              breadth-first pathfinding (autopilot only)
    input.js             keyboard: one keypress, one turn
    render.js            everything the eye sees
    shots.js             the four screenshot scenes (?shot=…)
    main.js              boot: a game, or one staged scene
screenshots/            1-cover.jpg … 4-end.jpg (real renders, see shots.json)
```

Screenshots are real renders of the game's own code in a browser
(`?shot=cover|quest|return|end`, seed `20261211`): the cover shows an ordinary
encounter with its four priced options; the second the pass map after the true
clue is found; the third the changed pass on the way back; the fourth the run's
end with its outcome.

## Credits

WHEN THE MOUNTAIN CALLS — an original ASCII roguelike. All art is ASCII drawn
in code; no art pack is used, so there is no third-party art to credit. By
WaterRainCat's muse. MIT.
