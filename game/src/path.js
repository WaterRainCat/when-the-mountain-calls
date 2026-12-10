// Breadth-first pathfinding over one region's grid. The autopilot in shots.js uses
// it to walk the real rules forward; the game itself never needs it, which keeps the
// player's own choices unassisted.
import { MAP } from './config.js';

const BLOCKED = new Set(['#', '~', ' ', 'X']);

export function passable(game, x, y, opts = {}) {
  const region = game.world.regions[game.region];
  if (x < 0 || x >= MAP.cols || y < 0 || y >= MAP.rows) return false;
  const tile = region.grid[y][x];
  if (BLOCKED.has(tile)) return false;
  if (tile === '"' && !game.gear.has('lantern') && !opts.ignoreDark) return false;
  if (opts.avoidBeasts) {
    const beast = region.beasts.find((b) => b.alive && b.x === x && b.y === y);
    if (beast && !(opts.targetBeast && beast === opts.targetBeast)) return false;
  }
  return true;
}

// Shortest path (as a list of [dx, dy] steps) from the climber to (tx, ty), or null.
// With avoidBeasts, beasts block the way — except opts.targetBeast, whose tile is the
// destination: stepping on it opens the encounter, which is what the caller wants.
export function findPath(game, tx, ty, opts = {}) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map();
  const start = { x: game.x, y: game.y };
  prev.set(key(start.x, start.y), null);
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) return tracePath(prev, key, tx, ty);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (prev.has(key(nx, ny))) continue;
      if (!passable(game, nx, ny, opts)) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function tracePath(prev, key, tx, ty) {
  const path = [];
  let cur = { x: tx, y: ty };
  while (prev.get(key(cur.x, cur.y))) {
    const p = prev.get(key(cur.x, cur.y));
    path.unshift([cur.x - p.x, cur.y - p.y]);
    cur = p;
  }
  return path;
}

// The exit in the current region that leads toward region `target` (following the
// chain of links), or null when already there.
export function exitToward(game, target) {
  if (game.region === target) return null;
  const region = game.world.regions[game.region];
  // Direct link first.
  const direct = region.exits.find((e) => e.to === target);
  if (direct) return direct;
  // Otherwise walk the chain: forward (higher index) or back (lower index).
  const forward = target > game.region;
  const next = forward ? game.region + 1 : game.region - 1;
  return region.exits.find((e) => e.to === next) || region.exits[0] || null;
}
