// The run itself: one adventurer, keyboard turns, the quest, the clue, the gear and
// the way back. Every rule the brief asks for lives here, driven by the world the
// generator built.
import { generateWorld, applyReturnChange, tileAt, beastAt, gearAt } from './world.js';
import { GEAR, BEASTS, DEATH_LINES } from './data.js';
import { PLAYER_MAX_HP } from './config.js';
import { resolveEncounter } from './encounter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Pines (T) are walkable: you push through the branches. Walls, streams, the
// crevasse void and rubble are not.
const IMPASSABLE = new Set(['#', '~', ' ', 'X']);

export function createGame(seed) {
  const world = generateWorld(seed);
  const game = {
    world,
    seed,
    screen: SCREEN_TITLE,
    region: world.start.region,
    x: world.start.x,
    y: world.start.y,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    turns: 0,
    pitons: 1,
    herbs: 0,
    gear: new Set(),
    clueFound: false,
    questDone: false,
    returning: false,
    over: false,
    outcome: null,
    visited: new Set([0]),
    beastsFaced: 0,
    gearFound: 0,
    encounter: null,
    questPrompt: false,
    showMap: false,
    log: [],
  };
  pushLog(game, 'You stand at the foot of the mountain. Nine regions lie above you.');
  pushLog(game, `Seed ${seed}. Quest: ${world.quest.verb} — ${world.quest.title}.`);
  pushLog(game, 'Find the cairn in region 3. It holds a true clue.');
  return game;
}

export function pushLog(game, line) {
  game.log.push(line);
  if (game.log.length > 6) game.log.shift();
}

export function startGame(game) {
  game.screen = SCREEN_PLAY;
  pushLog(game, 'The climb begins. Arrow keys or WASD to move. M for the pass map.');
}

function beastStep(game, beast) {
  // A beast within seven tiles closes in, one step, after the climber moves.
  const dist = Math.abs(beast.x - game.x) + Math.abs(beast.y - game.y);
  if (dist > 7 || dist === 0) return;
  const region = game.world.regions[game.region];
  const options = [];
  const dx = Math.sign(game.x - beast.x);
  const dy = Math.sign(game.y - beast.y);
  if (dx !== 0) options.push([beast.x + dx, beast.y]);
  if (dy !== 0) options.push([beast.x, beast.y + dy]);
  if (dx !== 0 && dy !== 0) options.push([beast.x + dx, beast.y + dy]);
  for (const [nx, ny] of options) {
    if (nx === game.x && ny === game.y) continue;
    const tile = region.grid[ny] && region.grid[ny][nx];
    if (!tile || IMPASSABLE.has(tile) || tile === '"' || tile === ':' || tile === '=') continue;
    // Beasts never camp an exit, the quest site, the cairn or a piece of gear:
    // the way through the pass must always stay walkable.
    if (tile === '>' || tile === '<') continue;
    if (region.questSite && region.questSite.x === nx && region.questSite.y === ny) continue;
    if (region.cairn && region.cairn.x === nx && region.cairn.y === ny) continue;
    if (region.gear.some((item) => !item.taken && item.x === nx && item.y === ny)) continue;
    if (beastAt(game.world, game.region, nx, ny)) continue;
    beast.x = nx;
    beast.y = ny;
    return;
  }
}

function afterPlayerStep(game) {
  // Beasts close in; any that reaches the climber lunges and opens an encounter.
  const region = game.world.regions[game.region];
  for (const beast of region.beasts) {
    if (!beast.alive) continue;
    beastStep(game, beast);
    if (Math.abs(beast.x - game.x) + Math.abs(beast.y - game.y) === 1) {
      openEncounter(game, beast);
      return;
    }
  }
  if (game.hp <= 0) endRun(game, false, 'Your strength gave out on the climb.');
}

export function openEncounter(game, beast) {
  if (game.encounter || game.over) return;
  game.encounter = { beast };
  pushLog(game, BEASTS[beast.kind].intro);
}

export function move(game, dx, dy) {
  if (game.screen !== SCREEN_PLAY || game.over || game.encounter || game.questPrompt) return;
  const nx = game.x + dx;
  const ny = game.y + dy;
  const region = game.world.regions[game.region];
  const tile = tileAt(game.world, game.region, nx, ny);
  if (tile === '#' || tile === undefined) return;

  const beast = beastAt(game.world, game.region, nx, ny);
  if (beast) {
    openEncounter(game, beast);
    return;
  }
  if (IMPASSABLE.has(tile)) {
    if (tile === 'X') pushLog(game, 'Rubble. That way is gone.');
    else if (tile === '~') pushLog(game, 'The stream is too fast to cross here.');
    else if (tile === ' ') pushLog(game, 'A crevasse. Nothing crosses that but the bridge.');
    return;
  }
  if (tile === '"' && !game.gear.has('lantern')) {
    pushLog(game, 'Dark ground. You need the LANTERN to go in there.');
    return;
  }
  if (tile === '>' || tile === '<') {
    changeRegion(game, nx, ny);
    return;
  }
  game.x = nx;
  game.y = ny;
  game.turns += 1;
  if (tile === ':') {
    if (game.gear.has('crampons')) pushLog(game, 'Crampons bite the ice. Steady.');
    else {
      game.hp -= 1;
      pushLog(game, 'Ice. Your boots slip and the fall costs you. (−1 HP)');
    }
  } else if (tile === '=') {
    if (game.gear.has('rope')) pushLog(game, 'You cross the old bridge on the rope, steady and slow.');
    else {
      game.hp -= 3;
      pushLog(game, 'The old bridge planks give under you. You haul yourself across. (−3 HP)');
    }
  }
  // The cairn holds the true clue: stepping on it reads it.
  const cairn = region.cairn;
  if (cairn && !cairn.read && nx === cairn.x && ny === cairn.y) {
    cairn.read = true;
    game.clueFound = true;
    pushLog(game, game.world.quest.clue);
  }
  // Gear on the ground is picked up by walking over it.
  const item = gearAt(game.world, game.region, nx, ny);
  if (item) {
    item.taken = true;
    game.gear.add(item.gear);
    game.gearFound += 1;
    if (item.gear === 'piton') {
      game.pitons += 2;
      pushLog(game, 'Found: PITONS (+2). You can PIN a lunging beast now.');
    } else {
      pushLog(game, `Found: ${GEAR[item.gear].name}. ${GEAR[item.gear].blurb}`);
    }
  }
  // The quest site waits. Step on it and the mountain asks what you came for.
  const site = region.questSite;
  if (site && !site.resolved && nx === site.x && ny === site.y) {
    game.questPrompt = true;
    pushLog(game, `You stand before ${game.world.quest.title}. Press E to attempt the quest, Esc to step back.`);
  }
  afterPlayerStep(game);
}

function changeRegion(game, ex, ey) {
  const region = game.world.regions[game.region];
  const exit = region.exits.find((e) => e.x === ex && e.y === ey);
  if (!exit) return;
  const target = game.world.regions[exit.to];
  // Arrive at the exit that leads back to where you came from.
  const back = target.exits.find((e) => e.to === game.region);
  game.region = exit.to;
  game.visited.add(exit.to);
  game.turns += 1;
  if (back) {
    game.x = back.x + (back.dir === 'west' ? 1 : back.dir === 'east' ? -1 : 0);
    game.y = back.y + (back.dir === 'north' ? 1 : back.dir === 'south' ? -1 : 0);
  } else {
    game.x = target.rooms[0].x;
    game.y = target.rooms[0].y;
  }
  pushLog(game, `Region ${exit.to + 1} of 9 — ${target.name}. ${target.blurb}`);
  // Coming home with the quest done ends the run in victory.
  if (game.returning && exit.to === 0) {
    endRun(game, true, 'You come down out of the pass as the light fails. The mountain lets you go.');
    return;
  }
  afterPlayerStep(game);
}

export function chooseEncounter(game, key) {
  if (!game.encounter) return;
  const lines = resolveEncounter(game, key);
  for (const line of lines) pushLog(game, line);
  if (game.hp <= 0) endRun(game, false, 'The beast took more than you had to give.');
}

export function attemptQuest(game) {
  if (!game.questPrompt) return;
  const quest = game.world.quest;
  if (!game.gear.has(quest.need)) {
    pushLog(game, quest.needText);
    game.questPrompt = false;
    return;
  }
  const region = game.world.regions[game.region];
  if (region.questSite) region.questSite.resolved = true;
  game.questDone = true;
  game.returning = true;
  game.questPrompt = false;
  pushLog(game, quest.resolve);
  pushLog(game, quest.done);
  const changes = applyReturnChange(game.world);
  pushLog(game, 'THE PASS HAS CHANGED behind you. The way down is not the way up.');
  for (const c of changes.slice(0, 2)) pushLog(game, c.note);
}

export function useHerbs(game) {
  if (game.herbs <= 0) {
    pushLog(game, 'No herbs to use.');
    return;
  }
  if (game.hp >= game.maxHp) {
    pushLog(game, 'You are already hale. Save the herbs.');
    return;
  }
  game.herbs -= 1;
  game.hp = Math.min(game.maxHp, game.hp + 4);
  game.turns += 1;
  pushLog(game, 'You chew the bitter herbs. (+4 HP)');
}

export function endRun(game, won, cause) {
  game.over = true;
  game.screen = SCREEN_OVER;
  game.outcome = {
    won,
    cause: won ? cause : `${cause} ${DEATH_LINES[game.seed % DEATH_LINES.length]}`,
    turns: game.turns,
    regions: game.visited.size,
    gear: game.gearFound,
    beasts: game.beastsFaced,
    quest: game.world.quest,
    questDone: game.questDone,
  };
}
