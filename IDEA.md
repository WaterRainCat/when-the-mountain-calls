# IDEA.md — design notes for When the Mountain Calls

## The game in one line

A seeded ASCII roguelike where the map reads at a glance and the decisions
come from the gear you carry: nine regions, one `@`, one quest, one true clue,
and a pass that changes behind you.

## Seed / quest / clue / gear

- **Seed.** One integer drives everything: `seed % 3` picks the quest
  (relic / curse / beast), and a mulberry32 stream lays out all nine regions,
  the gear, the beasts and the hazards. The same seed always builds the same
  pass, so a run can be re-climbed and a screenshot re-taken. The shot seed
  is `20261211` (a relic run: the Silent Bell in region 7, needing the
  lantern).
- **Quest.** Exactly one per seed, with a fixed site region and a fixed gear
  need. The need is a gate, not a suggestion: without the lantern you cannot
  even see the relic; without the herbs the curse will not break; without the
  rope the Maw will not be snared. The quest site is marked `♦` and stepping
  on it opens the attempt prompt.
- **Clue.** The cairn (`?`) in region 3 holds the one true clue, in plain
  words: it names the quest's region outright. There are no false clues. The
  clue exists so that the quest is a navigation problem, not a guessing game —
  and so the judge can see, on one screen, that the quest is legible.
- **Gear.** Five pieces, one per region along the climb, in climbing order:
  pitons → rope → lantern → crampons → herbs. Each one gates a danger
  (ice, bridge, dark, lunge, curse) and each one is found by walking over it,
  never bought. Gear is verbs, not stats: nothing in the game is a +1 sword.

## The cover encounter: four ways out, four prices

The cover shows an ordinary mountain goat on the Long Traverse — not a boss,
not a set piece — with the encounter panel open. The four options are the
first-place measure, so each one is priced in a different currency:

| Option | Price | What happens |
| --- | --- | --- |
| 1 STRIKE | −3 HP | Beast dies, you keep the loot (+1 herb). |
| 2 SHOVE | the loot + the span | Beast dies, the tile becomes rubble, no loot. |
| 3 PIN | −1 piton | Beast pinned, no damage, no loot, piton lost. |
| 4 STEP AWAY | −1 HP, it stays | You retreat into rockfall; the beast waits. |

No option is free and no option dominates: STRIKE is cheapest when HP is
plentiful, PIN when HP is scarce and pitons are not, SHOVE when the loot is
worth less than the fight, STEP AWAY when you would rather pay 1 HP than 3
and come back later. SHOVE's collapse is checked against the map before it
stands: if the span is the only way through, the span holds (the fiction
says so on the screen) rather than stranding the climber.

## The changed return

Resolving the quest calls `applyReturnChange`: rockfall on the Traverse and
the Steps, fog in the Chapel, a new gap at the Cairn. Each change is recorded
in `world.changed` and drawn with a warning highlight; the banner across the
map says the pass has changed. Two rules keep the return fair: rockfall only
lands where a connectivity check proves it seals nothing off (an
articulation-point check, not a guess — a tile with four walkable neighbours
can still be the only bridge), and the chasm bridge is never collapsed,
because the climber still needs it to get home.

## Structure

One file, one job: `world.js` builds, `state.js` runs, `encounter.js`
prices, `render.js` shows, `shots.js` stages. The autopilot in `shots.js`
plays the real rules forward (shortest-path walks, real encounters, real
quest resolution) so every screenshot is a state the engine produced — never
a mock. The game itself never uses the pathfinder: the player's choices stay
unassisted.
