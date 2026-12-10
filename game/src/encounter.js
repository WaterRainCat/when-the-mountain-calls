// Encounters: the heart of the game. One beast, four priced ways out. Every option is
// legal and every option costs something different, so the choice — not the dice —
// decides how the encounter ends. No randomness here: the costs are printed on the
// screen before the player picks.
import { BEASTS, ENCOUNTER_OPTIONS } from './data.js';
import { countReachable } from './world.js';

// The four options as the screen shows them, with the PIN line honest about how many
// pitons the climber still carries.
export function encounterOptions(game) {
  return ENCOUNTER_OPTIONS.map((opt) => {
    if (opt.key === '3') {
      return { ...opt, cost: `−1 PITON (you carry ${game.pitons})`, available: game.pitons > 0 };
    }
    return { ...opt, available: true };
  });
}

function applyLoot(game, beast) {
  if (beast.kind === 'goat') {
    game.herbs += 1;
    return 'You take its trail rations. (+1 herb)';
  }
  if (beast.kind === 'wraith') {
    game.hp = Math.min(game.maxHp, game.hp + 2);
    return 'The meltwater is cold and clean. (+2 HP)';
  }
  if (beast.kind === 'troll') {
    game.hp = Math.min(game.maxHp, game.hp + 3);
    return 'Behind it: a cache of dried meat. (+3 HP)';
  }
  return 'The roost is yours.';
}

// Resolve one chosen option. Returns the lines the log should print. The beast is
// removed from the world by every option except STEP AWAY, which leaves it waiting.
export function resolveEncounter(game, key) {
  const enc = game.encounter;
  if (!enc) return [];
  const beast = enc.beast;
  const def = BEASTS[beast.kind];
  const lines = [];
  if (key === '1') {
    // STRIKE: pay in blood, keep the loot.
    game.hp -= beast.kind === 'maw' ? 5 : 3;
    beast.alive = false;
    lines.push(`You strike the ${def.name}. It gets its horns in first. (−${beast.kind === 'maw' ? 5 : 3} HP)`);
    lines.push(applyLoot(game, beast));
    game.beastsFaced += 1;
  } else if (key === '2') {
    // SHOVE: the beast dies, the span dies with it, and the loot with the span.
    // But a span that is the only way through is left standing: the mountain
    // takes the beast, not the road home.
    beast.alive = false;
    const region = game.world.regions[game.region];
    const before = countReachable(region, game.x, game.y);
    region.grid[beast.y][beast.x] = 'X';
    // Blocking the tile itself always costs one from the count; only a larger
    // drop means the span was the only way through.
    if (countReachable(region, game.x, game.y) < before - 1) {
      region.grid[beast.y][beast.x] = '.';
      lines.push(`You shove the ${def.name} off the ledge. The span groans but holds — no loot, but the way stays open.`);
    } else {
      game.world.changed.push({ region: game.region, x: beast.x, y: beast.y, from: '.', to: 'X', note: 'The span collapsed under the shove.' });
      lines.push(`You shove the ${def.name} off the ledge. The span goes with it — no loot, and that way is rubble now.`);
    }
    game.beastsFaced += 1;
  } else if (key === '3') {
    // PIN: spend the last iron, take no damage, keep the beast alive but pinned.
    if (game.pitons <= 0) {
      lines.push('No piton left. You cannot pin it.');
      return lines;
    }
    game.pitons -= 1;
    beast.alive = false;
    lines.push(`You drive a piton through its lunge and pin the ${def.name} to the rock. No blood. The piton stays in the mountain. (−1 piton)`);
    game.beastsFaced += 1;
  } else if (key === '4') {
    // STEP AWAY: give ground, pay a little, and the beast is still there.
    game.hp -= 1;
    const dx = Math.sign(game.x - beast.x);
    const dy = Math.sign(game.y - beast.y);
    const nx = game.x + dx;
    const ny = game.y + dy;
    const tile = game.world.regions[game.region].grid[ny] && game.world.regions[game.region].grid[ny][nx];
    if (tile === '.' || tile === ',' || tile === '*' || tile === '^' || tile === '%') {
      game.x = nx;
      game.y = ny;
    }
    lines.push('You give ground and stumble into the rockfall behind you. (−1 HP) The beast is still there, waiting.');
  }
  game.encounter = null;
  return lines;
}
