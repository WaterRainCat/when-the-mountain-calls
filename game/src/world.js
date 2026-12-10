// Seeded generation of the pass: nine connected regions, each a tile map, with the
// quest site, the true clue, the gear and the beasts placed by the seed. Nothing here
// knows about turns or input; it only builds the mountain.
import { makeRng } from './rng.js';
import { REGIONS, LINKS, QUEST_TYPES, QUEST_ORDER, GEAR_PLACEMENT, BEASTS } from './data.js';
import { MAP } from './config.js';

const COLS = MAP.cols;
const ROWS = MAP.rows;

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill('#'));
}

function carveRoom(grid, x, y, w, h) {
  for (let j = y; j < y + h; j += 1) {
    for (let i = x; i < x + w; i += 1) {
      if (i > 0 && i < COLS - 1 && j > 0 && j < ROWS - 1) grid[j][i] = '.';
    }
  }
}

function carveH(grid, x1, x2, y) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x += 1) {
    if (x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1 && grid[y][x] === '#') grid[y][x] = '.';
  }
}

function carveV(grid, y1, y2, x) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y += 1) {
    if (x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1 && grid[y][x] === '#') grid[y][x] = '.';
  }
}

function floorTiles(grid) {
  const out = [];
  for (let y = 1; y < ROWS - 1; y += 1) {
    for (let x = 1; x < COLS - 1; x += 1) {
      if (grid[y][x] === '.') out.push({ x, y });
    }
  }
  return out;
}

function scatter(grid, rng, theme) {
  for (let y = 1; y < ROWS - 1; y += 1) {
    for (let x = 1; x < COLS - 1; x += 1) {
      if (grid[y][x] !== '.') continue;
      const r = rng.random();
      if (theme === 'meadow' && r < 0.22) grid[y][x] = ',';
      else if (theme === 'pine' && r < 0.08) grid[y][x] = 'T';
      else if (theme === 'pine' && r < 0.2) grid[y][x] = ',';
      else if (theme === 'ice' && r < 0.16) grid[y][x] = ':';
      else if (theme === 'ice' && r < 0.3) grid[y][x] = '*';
      else if (theme === 'chapel' && r < 0.14) grid[y][x] = '"';
      else if (theme === 'hollow' && r < 0.12) grid[y][x] = '*';
      else if (theme === 'roost' && r < 0.1) grid[y][x] = 'T';
      else if (theme === 'summit' && r < 0.25) grid[y][x] = '*';
      else if (r < 0.06) grid[y][x] = '^';
    }
  }
}

// A chasm cuts the Bell Hollow in two: only the old bridge crosses it. The bridge
// is the one tile where the crevasse can be crossed at all.
function carveChasm(grid, rng) {
  const bx = 22 + rng.int(0, 2);
  for (let y = 2; y < ROWS - 2; y += 1) grid[y][bx] = ' ';
  const bridgeY = 6 + rng.int(0, ROWS - 14);
  grid[bridgeY][bx] = '=';
  // Carve the whole bridge row open, so the bridge is a real crossing, not a dead end.
  for (let x = 1; x < COLS - 1; x += 1) {
    if (x !== bx && grid[bridgeY][x] === '#') grid[bridgeY][x] = '.';
  }
  return { x: bx, y: bridgeY };
}

// Pines (T) are walkable: you push through the branches.
const WALKABLE = new Set(['.', ',', '*', '^', ':', '"', '=', '>', '<', '%', 'T']);

// The nearest walkable tile to (sx, sy), for anchors that land on an unwalkable
// tile (the chasm can cut through a room's centre).
function nearestWalkableTile(grid, sx, sy) {
  if (WALKABLE.has(grid[sy][sx])) return { x: sx, y: sy };
  for (let r = 1; r <= 8; r += 1) {
    for (let y = Math.max(0, sy - r); y <= Math.min(ROWS - 1, sy + r); y += 1) {
      for (let x = Math.max(0, sx - r); x <= Math.min(COLS - 1, sx + r); x += 1) {
        if (WALKABLE.has(grid[y][x])) return { x, y };
      }
    }
  }
  return null;
}

// Carve an L corridor (horizontal then vertical) from (x1, y1) to (x2, y2). The chasm
// column is never carved except on its bridge row: a run that would cross the chasm
// detours to the bridge row, crosses there, and comes back.
function carveCorridor(grid, x1, y1, x2, y2, chasm) {
  const put = (x, y) => {
    if (x < 1 || x >= COLS - 1 || y < 1 || y >= ROWS - 1) return;
    if (chasm && x === chasm.x && y !== chasm.y) return;
    const c = grid[y][x];
    if (c === '>' || c === '<' || c === '=') return;
    grid[y][x] = '.';
  };
  const hRun = (xa, xb, y) => {
    for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x += 1) put(x, y);
  };
  const vRun = (ya, yb, x) => {
    for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y += 1) put(x, y);
  };
  const crosses = chasm && ((x1 < chasm.x && x2 > chasm.x) || (x1 > chasm.x && x2 < chasm.x));
  if (crosses && y1 !== chasm.y) {
    const nearX = x1 < chasm.x ? chasm.x - 1 : chasm.x + 1;
    const farX = x1 < chasm.x ? chasm.x + 1 : chasm.x - 1;
    hRun(x1, nearX, y1);
    vRun(y1, chasm.y, nearX);
    hRun(nearX, farX, chasm.y);
    vRun(chasm.y, y1, farX);
    hRun(farX, x2, y1);
    vRun(y1, y2, x2);
  } else {
    hRun(x1, x2, y1);
    vRun(y1, y2, x2);
  }
}

// Guarantee every walkable tile can be reached from the first room: the chasm can
// cut a corridor, and a room can end up stranded. Each pass carves the stranded
// tiles back to the reached set; it always terminates because each pass connects
// at least one tile.
function repairConnectivity(region, chasm) {
  const grid = region.grid;
  const key = (x, y) => `${x},${y}`;
  // Each carve connects at least the stranded tile it starts from, so the loop
  // ends after at most one carve per walkable tile; the cap is a safety net.
  for (let carve = 0; carve < 400; carve += 1) {
    const reached = new Set();
    const start = nearestWalkableTile(grid, region.rooms[0].x, region.rooms[0].y);
    if (!start) return;
    const queue = [start];
    reached.add(key(start.x, start.y));
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
        if (reached.has(key(nx, ny))) continue;
        if (!WALKABLE.has(grid[ny][nx])) continue;
        reached.add(key(nx, ny));
        queue.push({ x: nx, y: ny });
      }
    }
    let stranded = null;
    // The scan covers the edges too: an exit tile on the border can be stranded.
    for (let y = 0; y < ROWS && !stranded; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (WALKABLE.has(grid[y][x]) && !reached.has(key(x, y))) {
          stranded = { x, y };
          break;
        }
      }
    }
    if (!stranded) return;
    let best = null;
    let bd = Infinity;
    for (const k of reached) {
      const [rx, ry] = k.split(',').map(Number);
      const d = Math.abs(rx - stranded.x) + Math.abs(ry - stranded.y);
      if (d < bd) {
        bd = d;
        best = { x: rx, y: ry };
      }
    }
    if (!best) return;
    carveCorridor(grid, stranded.x, stranded.y, best.x, best.y, chasm);
  }
}

function buildRegion(index, rng, quest) {
  const def = REGIONS[index];
  const grid = emptyGrid();
  const rooms = [];
  const roomCount = 7;
  for (let n = 0; n < roomCount; n += 1) {
    const w = rng.int(8, 14);
    const h = rng.int(5, 8);
    const x = rng.int(2, COLS - w - 3);
    const y = rng.int(2, ROWS - h - 3);
    carveRoom(grid, x, y, w, h);
    rooms.push({ x: x + Math.floor(w / 2), y: y + Math.floor(h / 2), w, h });
  }
  // Chain the rooms so every room is reachable from every other.
  for (let n = 1; n < rooms.length; n += 1) {
    const a = rooms[n - 1];
    const b = rooms[n];
    carveH(grid, a.x, b.x, a.y);
    carveV(grid, a.y, b.y, b.x);
  }
  // Two extra cross-links, so the map reads as a place and not a single file.
  for (let n = 0; n < 2; n += 1) {
    const a = rng.pick(rooms);
    const b = rng.pick(rooms);
    if (a === b) continue;
    carveV(grid, a.y, b.y, a.x);
    carveH(grid, a.x, b.x, b.y);
  }
  scatter(grid, rng, def.theme);

  // Exits: one on each edge the region's links use. The chain runs west-east; the
  // two shortcuts run south-north.
  const exits = [];
  const addExit = (x, y, to, dir) => {
    grid[y][x] = dir === 'west' ? '<' : '>';
    exits.push({ x, y, to, dir });
  };
  const nearestRoom = (tx, ty) => rooms.reduce((best, r) => {
    const d = Math.abs(r.x - tx) + Math.abs(r.y - ty);
    const bd = Math.abs(best.x - tx) + Math.abs(best.y - ty);
    return d < bd ? r : best;
  }, rooms[0]);
  const carveExitPath = (ex, ey) => {
    const r = nearestRoom(ex, ey);
    // Carve to the interior tile next to the exit: the carvers never write on the
    // edge itself, and the exit tile is set by addExit just after.
    const ix = ex === 0 ? 1 : ex === COLS - 1 ? COLS - 2 : ex;
    const iy = ey === 0 ? 1 : ey === ROWS - 1 ? ROWS - 2 : ey;
    carveH(grid, r.x, ix, r.y);
    carveV(grid, r.y, iy, ix);
  };
  for (const [a, b] of LINKS) {
    if (a === index) {
      if (b === index + 1) { // chain forward: east edge
        const ey = 4 + rng.int(0, ROWS - 9);
        carveExitPath(COLS - 1, ey);
        addExit(COLS - 1, ey, b, 'east');
      } else if (b === index + 2) { // shortcut: south edge
        const ex = 6 + rng.int(0, COLS - 13);
        carveExitPath(ex, ROWS - 1);
        addExit(ex, ROWS - 1, b, 'south');
      }
    }
    if (b === index) {
      if (a === index - 1) { // chain back: west edge
        const ey = 4 + rng.int(0, ROWS - 9);
        carveExitPath(0, ey);
        addExit(0, ey, a, 'west');
      } else if (a === index - 2) { // shortcut back: north edge
        const ex = 6 + rng.int(0, COLS - 13);
        carveExitPath(ex, 0);
        addExit(ex, 0, a, 'north');
      }
    }
  }

  let chasm = null;
  if (index === 6) chasm = carveChasm(grid, rng);

  repairConnectivity({ grid, rooms }, chasm);

  return { index, name: def.name, theme: def.theme, blurb: def.blurb, grid, exits, rooms, chasm, gear: [], beasts: [], cairn: null, questSite: null };
}

function randomFloor(region, rng, minDistFrom) {
  const floors = floorTiles(region.grid).filter((t) => {
    if (minDistFrom && Math.abs(t.x - minDistFrom.x) + Math.abs(t.y - minDistFrom.y) < 6) return false;
    return true;
  });
  return rng.pick(floors.length > 0 ? floors : floorTiles(region.grid));
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const quest = QUEST_TYPES[QUEST_ORDER[seed % QUEST_ORDER.length]];
  const regions = REGIONS.map((_, i) => buildRegion(i, rng, quest));

  // The player starts in the first room of region 1.
  const startRoom = regions[0].rooms[0];
  const start = { region: 0, x: startRoom.x, y: startRoom.y };

  // Gear waits along the climb, one piece per region, in climbing order.
  for (const place of GEAR_PLACEMENT) {
    const region = regions[place.region];
    const spot = randomFloor(region, rng, place.region === 0 ? start : null);
    region.gear.push({ gear: place.gear, x: spot.x, y: spot.y, taken: false });
  }

  // The true clue: a cairn in region 3 (index 2).
  {
    const region = regions[2];
    const spot = randomFloor(region, rng, null);
    region.cairn = { x: spot.x, y: spot.y, read: false };
  }

  // The quest site, in the region the clue names.
  {
    const region = regions[quest.siteRegion];
    const spot = randomFloor(region, rng, null);
    region.questSite = { x: spot.x, y: spot.y, resolved: false };
  }

  // Beasts: the pass gets busier as you climb. Region 1 is safe; the Maw nests in
  // region 8 (index 7) when the quest is the beast, and a troll guards the summit.
  const beastPlan = [
    [], // 1: safe
    ['goat'], // 2
    ['goat', 'goat'], // 3
    ['goat', 'wraith'], // 4
    ['wraith', 'wraith'], // 5
    ['wraith', 'troll'], // 6
    ['troll', 'goat'], // 7
    ['troll'], // 8
    ['troll'], // 9
  ];
  if (quest.id === 'beast') beastPlan[7] = ['maw', 'goat'];
  beastPlan.forEach((kinds, ri) => {
    const region = regions[ri];
    for (const kind of kinds) {
      const spot = randomFloor(region, rng, ri === 0 ? start : null);
      region.beasts.push({ id: `${kind}-${ri}-${spot.x}-${spot.y}`, kind, x: spot.x, y: spot.y, alive: true });
    }
  });

  return { seed, quest, regions, start, changed: [], returnChanged: false };
}

// The return journey: the pass is not the same mountain you climbed. Rockfall
// blocks old paths on the Traverse and the Steps, fog rolls into the Chapel, and a
// fallen wall opens a new gap at the Cairn. Every change is recorded so the panel
// can list it. Rockfall only lands on interior floor tiles (all four neighbours
// walkable), so it can never wall off the only way through — the way down must
// stay open. The chasm bridge is deliberately left standing: the climber still
// needs it to get home.
export function applyReturnChange(world) {
  if (world.returnChanged) return [];
  world.returnChanged = true;
  const changes = [];
  const walkableHere = (region, x, y) => {
    const t = region.grid[y] && region.grid[y][x];
    return t === '.' || t === ',' || t === '*' || t === '^' || t === ':' || t === '"' || t === '%' || t === '=';
  };
  // A change stands only if it does not seal part of the region off: rubble on an
  // articulation point would strand the climber on the way home, so such a change
  // is reverted on the spot and never recorded. (Blocking a tile always costs
  // exactly one from the count — the tile itself — so only a larger drop reverts.)
  const set = (ri, x, y, to, note) => {
    const region = world.regions[ri];
    const from = region.grid[y][x];
    if (from === to) return;
    const anchor = region.rooms[0];
    const before = to === 'X' ? countReachable(region, anchor.x, anchor.y) : 0;
    region.grid[y][x] = to;
    if (to === 'X' && countReachable(region, anchor.x, anchor.y) < before - 1) {
      region.grid[y][x] = from;
      return;
    }
    const change = { region: ri, x, y, from, to, note };
    changes.push(change);
    world.changed.push(change);
  };
  // Interior floor tiles: blocking one can never disconnect the region, because
  // its four neighbours still connect around it.
  const interiorTiles = (region) => {
    const out = [];
    for (let y = 2; y < ROWS - 2; y += 1) {
      for (let x = 2; x < COLS - 2; x += 1) {
        if ((region.grid[y][x] !== '.' && region.grid[y][x] !== ',') || !walkableHere(region, x, y)) continue;
        if (walkableHere(region, x - 1, y) && walkableHere(region, x + 1, y)
          && walkableHere(region, x, y - 1) && walkableHere(region, x, y + 1)) out.push({ x, y });
      }
    }
    return out;
  };
  // 1. Rockfall on the Long Traverse (region 4, index 3).
  {
    const region = world.regions[3];
    const tiles = interiorTiles(region);
    for (let i = 0; i < Math.min(4, tiles.length); i += 1) {
      const t = tiles[(i * 5 + 2) % tiles.length];
      set(3, t.x, t.y, 'X', 'Rockfall blocks the old path on the Traverse.');
    }
  }
  // 2. The Icefall Steps: a slab slides down (region 5, index 4).
  {
    const region = world.regions[4];
    const tiles = interiorTiles(region);
    for (let i = 0; i < Math.min(4, tiles.length); i += 1) {
      const t = tiles[(i * 7 + 3) % tiles.length];
      set(4, t.x, t.y, 'X', 'A slab of ice has slid across the Steps.');
    }
  }
  // 3. Fog rolls into the Sunken Chapel (region 6, index 5): floor becomes fog-drift.
  {
    const region = world.regions[5];
    const floors = floorTiles(region.grid);
    for (let i = 0; i < Math.min(14, floors.length); i += 1) {
      const t = floors[(i * 7) % floors.length];
      set(5, t.x, t.y, '%', 'Fog has rolled into the Chapel. You can barely see your boots.');
    }
  }
  // 4. A fallen wall at the Cairn opens a new gap (region 3, index 2): three wall
  //    tiles become floor, a shortcut that was not there on the way up.
  {
    const region = world.regions[2];
    const room = region.rooms[0];
    for (let i = 0; i < 3; i += 1) {
      const x = room.x - 1;
      const y = room.y + i;
      if (region.grid[y] && region.grid[y][x] === '#') {
        set(2, x, y, '.', 'A fallen wall at the Cairn has opened a new gap.');
      }
    }
  }
  return changes;
}

export function tileAt(world, regionIndex, x, y) {
  const region = world.regions[regionIndex];
  if (!region || x < 0 || x >= COLS || y < 0 || y >= ROWS) return '#';
  return region.grid[y][x];
}

// Tiles the climber can stand on. Pines (T) are walkable: you push through them.
const CONNECT_WALKABLE = new Set(['.', ',', '*', '^', ':', '"', '=', '>', '<', '%', 'T']);

// How many walkable tiles can be reached from (sx, sy) in this region. A tile with
// four walkable neighbours can still be the only bridge between two halves of a
// region (an articulation point), so any change that turns a tile to rubble is
// checked against this count before it is allowed to stand.
export function countReachable(region, sx, sy) {
  const grid = region.grid;
  const key = (x, y) => `${x},${y}`;
  // The anchor may itself sit on an unwalkable tile (the chasm can cut through a
  // room's centre): start from the nearest walkable tile instead. Never seed the
  // search with the unwalkable tile itself — it would act as a phantom bridge
  // between the two sides of the chasm.
  const anchor = nearestWalkableTile(grid, sx, sy);
  if (!anchor) return 0;
  sx = anchor.x;
  sy = anchor.y;
  const seen = new Set([key(sx, sy)]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (seen.has(key(nx, ny))) continue;
      if (!CONNECT_WALKABLE.has(grid[ny][nx])) continue;
      seen.add(key(nx, ny));
      queue.push({ x: nx, y: ny });
    }
  }
  return seen.size;
}

export function beastAt(world, regionIndex, x, y) {
  return world.regions[regionIndex].beasts.find((b) => b.alive && b.x === x && b.y === y) || null;
}

export function gearAt(world, regionIndex, x, y) {
  return world.regions[regionIndex].gear.find((g) => !g.taken && g.x === x && g.y === y) || null;
}

export { BEASTS };
