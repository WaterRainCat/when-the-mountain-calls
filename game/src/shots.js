// The screenshot scenes behind ?shot=cover|quest|return|end. Each one plays the real
// rules forward from a fresh world for a fixed seed, steered by an autopilot that
// walks the shortest path to each objective — pick up the gear, read the cairn,
// face the beast, finish the quest, come home — so every frame is what a real game
// looks like and the same seed always gives the same frame. No scene is drawn by
// hand: each is the game's own renderer over a state the engine produced.
import { createGame, startGame, move, chooseEncounter, attemptQuest, useHerbs, pushLog } from './state.js';
import { findPath, exitToward } from './path.js';
import { GEAR } from './data.js';

export const SHOT_SEED = 20261211;

// Walk toward (targetRegion, tx, ty), one engine step at a time, resolving any beast
// that lunges in the way. Returns 'arrived', 'encounter' (still open),
// 'quest' (the quest prompt is open), 'over' or 'stuck'.
function walkTo(game, targetRegion, tx, ty, opts = {}) {
  const recent = [];
  for (let step = 0; step < 600 && !game.over; step += 1) {
    if (game.encounter) {
      // Stop only on the target beast's encounter; an incidental beast on the
      // road is resolved and the walk goes on.
      if (opts.stopOnEncounter && (!opts.targetBeast || game.encounter.beast === opts.targetBeast)) return 'encounter';
      resolveIncidental(game);
      continue;
    }
    if (game.questPrompt) return 'quest';
    if (game.region === targetRegion && game.x === tx && game.y === ty) return 'arrived';
    if (game.hp <= 6 && game.herbs > 0) useHerbs(game);
    let path;
    if (game.region !== targetRegion) {
      const exit = exitToward(game, targetRegion);
      if (!exit) return 'stuck';
      path = findPath(game, exit.x, exit.y, { avoidBeasts: true });
      // A beast may be standing in the only corridor: walk straight at it and
      // the encounter opens, instead of declaring the pass shut.
      if (!path) path = findPath(game, exit.x, exit.y, {});
    } else {
      path = findPath(game, tx, ty, { avoidBeasts: true, targetBeast: opts.targetBeast || null });
      if (!path) path = findPath(game, tx, ty, {});
    }
    if (!path || path.length === 0) {
      // Already standing on the target, or no way through.
      if (game.region === targetRegion && game.x === tx && game.y === ty) return 'arrived';
      return 'stuck';
    }
    // A chasing beast can body-block a corridor and make the avoiding path flip
    // back and forth forever. If the next step revisits a tile from the last
    // few steps, stop avoiding: walk straight at the beast and face it.
    const next = { x: game.x + path[0][0], y: game.y + path[0][1] };
    if (recent.some((p) => p.x === next.x && p.y === next.y && p.region === game.region)) {
      const exit = game.region !== targetRegion ? exitToward(game, targetRegion) : null;
      const direct = exit
        ? findPath(game, exit.x, exit.y, {})
        : findPath(game, tx, ty, {});
      if (direct && direct.length > 0) path = direct;
    }
    recent.push({ x: game.x, y: game.y, region: game.region });
    if (recent.length > 6) recent.shift();
    move(game, path[0][0], path[0][1]);
  }
  return game.over ? 'over' : 'stuck';
}

// An incidental beast on the road: pin it if pitons can be spared, else strike.
// The HP cost is the price of the shortcut the autopilot took.
function resolveIncidental(game) {
  if (!game.encounter) return;
  if (game.pitons > 1) chooseEncounter(game, '3');
  else chooseEncounter(game, '1');
}

function gearSpot(game, gearId) {
  for (const region of game.world.regions) {
    const item = region.gear.find((g) => g.gear === gearId && !g.taken);
    if (item) return { region: region.index, x: item.x, y: item.y };
  }
  return null;
}

function nearestBeast(game, regionIndex) {
  const region = game.world.regions[regionIndex];
  const alive = region.beasts.filter((b) => b.alive);
  if (alive.length === 0) return null;
  return alive[0];
}

// The climb, in order, as far as `stops` asks: piton, cairn + rope, lantern,
// crampons, herbs, then the quest site. Each stop is a walkTo; the quest prompt
// that opens at the site is left open for the caller to attempt.
function climbToQuest(game, stops) {
  const order = [
    { gear: 'piton' },
    { gear: 'rope' },
    { gear: 'lantern' },
    { gear: 'crampons' },
    { gear: 'herbs' },
  ];
  for (const stop of order) {
    if (!stops.includes(stop.gear)) continue;
    const spot = gearSpot(game, stop.gear);
    if (!spot) continue;
    const res = walkTo(game, spot.region, spot.x, spot.y, {});
    if (res === 'quest') return 'quest';
    if (res === 'over') return 'over';
  }
  const cairn = game.world.regions[2].cairn;
  if (stops.includes('cairn') && cairn && !cairn.read) {
    const res = walkTo(game, 2, cairn.x, cairn.y, {});
    if (res === 'quest') return 'quest';
    if (res === 'over') return 'over';
  }
  if (stops.includes('site')) {
    const site = game.world.regions[game.world.quest.siteRegion].questSite;
    const res = walkTo(game, game.world.quest.siteRegion, site.x, site.y, {});
    if (res === 'quest') return 'quest';
    if (res === 'over') return 'over';
  }
  return 'ok';
}

function beginShot(name) {
  const game = createGame(SHOT_SEED);
  startGame(game);
  return game;
}

// 1-cover: the ordinary encounter, four priced ways out. The climber carries a
// piton (found in region 2) and faces a beast on the Long Traverse (region 4).
// The panel lists every option with its cost — strike, shove, pin, step away.
function stageCover() {
  const game = beginShot('cover');
  climbToQuest(game, ['piton']);
  const beast = nearestBeast(game, 3);
  if (!beast) return game;
  walkTo(game, 3, beast.x, beast.y, { targetBeast: beast, stopOnEncounter: true });
  return game;
}

// 2-quest: the pass map after the true clue is found — all nine regions, the quest
// marked, the clue printed, the gear still to find.
function stageQuest() {
  const game = beginShot('quest');
  climbToQuest(game, ['piton', 'rope', 'cairn']);
  game.showMap = true;
  pushLog(game, 'The pass, laid out. M closes the map.');
  return game;
}

// 3-return: the quest is done and the pass has changed. The climber is back on the
// Long Traverse, where the bridge is rubble and the banner says so.
function stageReturn() {
  const game = beginShot('return');
  climbToQuest(game, ['piton', 'rope', 'lantern', 'crampons', 'herbs', 'cairn', 'site']);
  if (game.questPrompt) attemptQuest(game);
  if (!game.returning) return game;
  // Walk home as far as the Traverse, then stop beside the rubble: the changed
  // pass is the picture, so the climber stands next to it.
  const rubble = game.world.changed.find((c) => c.region === 3 && c.to === 'X');
  if (rubble) {
    const region = game.world.regions[3];
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: rubble.x + dx, y: rubble.y + dy }))
      .find((t) => {
        const tile = region.grid[t.y] && region.grid[t.y][t.x];
        return tile === '.' || tile === ',' || tile === '*' || tile === '^' || tile === '%';
      });
    if (near) walkTo(game, 3, near.x, near.y, {});
  } else {
    const room = game.world.regions[3].rooms[0];
    walkTo(game, 3, room.x, room.y, {});
  }
  return game;
}

// 4-end: the whole run, home to the foothills. The end screen reports the outcome.
function stageEnd() {
  const game = beginShot('end');
  climbToQuest(game, ['piton', 'rope', 'lantern', 'crampons', 'herbs', 'cairn', 'site']);
  if (game.questPrompt) attemptQuest(game);
  if (!game.returning) return game;
  walkTo(game, 0, game.world.regions[0].rooms[0].x, game.world.regions[0].rooms[0].y, {});
  return game;
}

export function stageShot(name) {
  if (name === 'cover') return stageCover();
  if (name === 'quest') return stageQuest();
  if (name === 'return') return stageReturn();
  if (name === 'end') return stageEnd();
  return stageCover();
}

export { GEAR };
