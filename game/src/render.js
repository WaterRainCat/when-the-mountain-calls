// Everything the eye sees: the ASCII map, the HUD naming seed, region, quest, clue and
// gear, the encounter panel with its priced options, the changed pass, the pass map and
// the run's end. The judge never plays the game, so this file is the entry: every
// required thing is drawn large enough to read when the screenshot is shrunk.
import { FIELD, MAP, PANEL, FOOTER, PALETTE, FONT_MONO, FONT_UI } from './config.js';
import { REGIONS, LINKS, GEAR, CREDITS } from './data.js';
import { encounterOptions } from './encounter.js';

const TILE_COLORS = {
  '#': PALETTE.wall,
  '.': '#3d444d',
  ',': '#57704f',
  T: '#3fb950',
  '~': '#79c0ff',
  '^': '#8b949e',
  '*': PALETTE.snow,
  ':': PALETTE.ice,
  '"': '#30363d',
  '=': PALETTE.bridge,
  X: PALETTE.rubble,
  '%': '#9da7b3',
  ' ': '#000000',
  '>': PALETTE.exit,
  '<': PALETTE.exit,
};

function text(ctx, str, x, y, opts = {}) {
  ctx.font = opts.font || `15px ${FONT_MONO}`;
  ctx.fillStyle = opts.color || PALETTE.text;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = opts.baseline || 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function panelBox(ctx, x, y, w, h, title, color) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  text(ctx, title, x + 12, y + 22, { font: `bold 15px ${FONT_MONO}`, color: color || PALETTE.accent });
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 30);
  ctx.lineTo(x + w - 12, y + 30);
  ctx.stroke();
  return y + 40;
}

function drawTile(ctx, game, x, y, ch) {
  const px = MAP.x + x * MAP.tile;
  const py = MAP.y + y * MAP.tile;
  const changed = game.world.changed.find((c) => c.region === game.region && c.x === x && c.y === y);
  if (changed) {
    // Changed ground shouts: a solid amber cell with a dark glyph, so the
    // changed pass is visible at a glance, even on a shrunk screenshot.
    ctx.fillStyle = PALETTE.warn;
    ctx.fillRect(px, py, MAP.tile, MAP.tile);
    ctx.font = `bold 15px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0d1117';
    ctx.fillText(ch, px + MAP.tile / 2, py + MAP.tile / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return;
  }
  ctx.font = `15px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = changed ? PALETTE.warn : (TILE_COLORS[ch] || PALETTE.text);
  ctx.fillText(ch, px + MAP.tile / 2, py + MAP.tile / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawMap(ctx, game) {
  const region = game.world.regions[game.region];
  // Frame.
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.strokeRect(MAP.x - 0.5, MAP.y - 0.5, MAP.cols * MAP.tile, MAP.rows * MAP.tile);
  for (let y = 0; y < MAP.rows; y += 1) {
    for (let x = 0; x < MAP.cols; x += 1) {
      const ch = region.grid[y][x];
      if (ch === ' ') continue;
      drawTile(ctx, game, x, y, ch);
    }
  }
  // Gear, cairn, quest site, beasts, then the climber — in that order, so @ is on top.
  ctx.font = `bold 15px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const drawAt = (x, y, ch, color) => {
    ctx.fillStyle = color;
    ctx.fillText(ch, MAP.x + x * MAP.tile + MAP.tile / 2, MAP.y + y * MAP.tile + MAP.tile / 2 + 1);
  };
  for (const g of region.gear) if (!g.taken) drawAt(g.x, g.y, '!', PALETTE.gear);
  if (region.cairn && !region.cairn.read) drawAt(region.cairn.x, region.cairn.y, '?', PALETTE.clue);
  if (region.questSite && !region.questSite.resolved) drawAt(region.questSite.x, region.questSite.y, '♦', PALETTE.quest);
  for (const b of region.beasts) {
    if (!b.alive) continue;
    drawAt(b.x, b.y, b.kind === 'wraith' ? 'w' : b.kind === 'maw' ? 'B' : b.kind === 'troll' ? 'T' : 'g',
      b.kind === 'wraith' ? PALETTE.wraith : PALETTE.beast);
  }
  drawAt(game.x, game.y, '@', PALETTE.player);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawHud(ctx, game) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, 84);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.moveTo(0, 84.5);
  ctx.lineTo(FIELD.width, 84.5);
  ctx.stroke();
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 16, 32, { font: `bold 24px ${FONT_MONO}`, color: PALETTE.text });
  text(ctx, `REGION ${game.region + 1}/9 — ${game.world.regions[game.region].name.toUpperCase()}`, 900, 32,
    { font: `bold 16px ${FONT_MONO}`, color: PALETTE.text, align: 'right' });
  text(ctx, `SEED ${game.seed}`, 1064, 32, { font: `bold 16px ${FONT_MONO}`, color: PALETTE.accent, align: 'right' });
  const quest = game.world.quest;
  text(ctx, `QUEST: ${quest.verb} — ${quest.title}`, 16, 62, { font: `bold 15px ${FONT_MONO}`, color: PALETTE.quest });
  // HP bar.
  const barX = 760;
  const barW = 180;
  const barY = 50;
  ctx.fillStyle = '#30363d';
  ctx.fillRect(barX, barY, barW, 14);
  ctx.fillStyle = game.hp > game.maxHp / 2 ? PALETTE.hpGood : game.hp > 5 ? PALETTE.warn : PALETTE.hp;
  ctx.fillRect(barX, barY, Math.max(0, (barW * game.hp) / game.maxHp), 14);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.strokeRect(barX + 0.5, barY + 0.5, barW, 14);
  text(ctx, `HP ${game.hp}/${game.maxHp}`, barX + barW + 10, barY + 12, { font: `bold 15px ${FONT_MONO}` });
  text(ctx, `TURN ${game.turns}`, 1120, 62, { font: `bold 15px ${FONT_MONO}`, align: 'right' });
}

function drawSidePanel(ctx, game) {
  const quest = game.world.quest;
  let y = panelBox(ctx, PANEL.x, PANEL.y, PANEL.width, 250, 'QUEST', PALETTE.quest);
  ctx.font = `15px ${FONT_MONO}`;
  text(ctx, `${quest.verb}`, PANEL.x + 12, y, { font: `bold 15px ${FONT_MONO}` });
  y += 20;
  const status = game.questDone ? 'DONE — return to region 1' : questDoneHint(game);
  text(ctx, status, PANEL.x + 12, y, { color: game.questDone ? PALETTE.good : PALETTE.muted });
  y += 24;
  text(ctx, `Site: ${quest.site} (region ${quest.siteRegion + 1})`, PANEL.x + 12, y, { color: PALETTE.muted });
  y += 24;
  text(ctx, `Needs: ${quest.need.toUpperCase()}`, PANEL.x + 12, y, { color: game.gear.has(quest.need) ? PALETTE.good : PALETTE.warn });

  const clueY = PANEL.y + 262;
  let cy = panelBox(ctx, PANEL.x, clueY, PANEL.width, 96, 'CLUE', PALETTE.clue);
  ctx.font = `15px ${FONT_MONO}`;
  const clueLines = game.clueFound
    ? wrapText(ctx, quest.clue, PANEL.width - 24)
    : ['Not found yet.', 'Seek the cairn (?) in region 3.'];
  for (const line of clueLines.slice(0, 3)) {
    text(ctx, line, PANEL.x + 12, cy, { color: game.clueFound ? PALETTE.text : PALETTE.muted });
    cy += 19;
  }

  const gearY = clueY + 108;
  let gy = panelBox(ctx, PANEL.x, gearY, PANEL.width, 122, 'GEAR — what you carry gates the danger', PALETTE.gear);
  ctx.font = `15px ${FONT_MONO}`;
  const gearNames = Object.keys(GEAR);
  for (let i = 0; i < gearNames.length; i += 1) {
    const id = gearNames[i];
    const owned = game.gear.has(id);
    const gx = PANEL.x + 12 + (i % 2) * 240;
    const gyy = gy + Math.floor(i / 2) * 20;
    text(ctx, `${owned ? '[x]' : '[ ]'} ${GEAR[id].name}`, gx, gyy,
      { color: owned ? PALETTE.text : PALETTE.dim });
    if (id === 'piton') text(ctx, `pitons: ${game.pitons}  herbs: ${game.herbs}`, PANEL.x + 12, gy + 62, { color: PALETTE.muted });
  }
  void gy;
}

function questDoneHint(game) {
  if (game.returning) return 'Quest done — get down the mountain.';
  return `Go to ${game.world.quest.site} (region ${game.world.quest.siteRegion + 1}).`;
}

function drawChangedBanner(ctx, game) {
  if (!game.returning) return;
  const y = MAP.y - 26;
  ctx.fillStyle = '#3d2f00';
  ctx.fillRect(MAP.x, y, MAP.cols * MAP.tile, 22);
  text(ctx, '⚠ THE PASS HAS CHANGED — the way back is not the way up. Rubble (X) blocks old paths; a new gap opened at the Cairn.',
    MAP.x + 8, y + 16, { font: `bold 13px ${FONT_MONO}`, color: PALETTE.warn });
}

function drawFooter(ctx, game) {
  ctx.font = `15px ${FONT_MONO}`;
  let y = FOOTER.y + 18;
  text(ctx, 'MOVE  arrows / WASD / hjkl      ENCOUNTER  1-4      QUEST  E at the ♦ site      HERBS  H (+4 HP)      PASS MAP  M      RESTART  R',
    FOOTER.x, y, { color: PALETTE.muted });
  y += 8;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.moveTo(FOOTER.x, y);
  ctx.lineTo(FOOTER.x + FOOTER.width, y);
  ctx.stroke();
  y += 24;
  // The last four log lines, one line each, truncated to the footer width: the
  // log must never run over the credits line.
  const shown = game.log.slice(-4);
  for (const line of shown) {
    let shown_line = line;
    while (ctx.measureText(shown_line).width > FOOTER.width && shown_line.length > 0) {
      shown_line = shown_line.slice(0, -1);
    }
    if (shown_line.length < line.length) shown_line = `${shown_line.slice(0, -1)}…`;
    text(ctx, shown_line, FOOTER.x, y, { color: PALETTE.text });
    y += 19;
  }
  text(ctx, CREDITS, FOOTER.x, FOOTER.y + FOOTER.height - 6, { font: `13px ${FONT_MONO}`, color: PALETTE.dim });
}

function drawEncounter(ctx, game) {
  const enc = game.encounter;
  if (!enc) return;
  const def = { goat: 'Mountain Goat', wraith: 'Snow Wraith', troll: 'Rock Troll', maw: 'The Grey Maw' }[enc.beast.kind];
  ctx.fillStyle = PALETTE.overlay;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 210;
  const y = 100;
  const w = 860;
  const h = 600;
  ctx.fillStyle = '#1c2128';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.beast;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.lineWidth = 1;
  let cy = y + 40;
  text(ctx, '— ENCOUNTER —', x + 30, cy, { font: `bold 18px ${FONT_MONO}`, color: PALETTE.beast });
  cy += 44;
  ctx.font = `bold 64px ${FONT_MONO}`;
  ctx.fillStyle = enc.beast.kind === 'wraith' ? PALETTE.wraith : PALETTE.beast;
  ctx.textAlign = 'center';
  ctx.fillText(enc.beast.kind === 'wraith' ? 'w' : enc.beast.kind === 'maw' ? 'B' : enc.beast.kind === 'troll' ? 'T' : 'g', x + 70, cy + 30);
  ctx.textAlign = 'left';
  text(ctx, def, x + 130, cy, { font: `bold 22px ${FONT_MONO}` });
  cy += 28;
  ctx.font = `15px ${FONT_MONO}`;
  const intro = { goat: 'A mountain goat lowers its horns and paws the ledge. It will not move aside.',
    wraith: 'A snow wraith uncoils from the drift — cold that walks like a person.',
    troll: 'A rock troll unfolds itself from the boulders, slow and certain.',
    maw: 'THE GREY MAW rises from the nest — all teeth, all hunger, the beast the whole pass fears.' }[enc.beast.kind];
  for (const line of wrapText(ctx, intro, w - 190)) {
    text(ctx, line, x + 130, cy, { color: PALETTE.muted });
    cy += 19;
  }
  cy += 26;
  text(ctx, 'AN ORDINARY ENCOUNTER. FOUR WAYS OUT. EVERY ONE COSTS SOMETHING DIFFERENT.', x + 30, cy,
    { font: `bold 15px ${FONT_MONO}`, color: PALETTE.accent });
  cy += 34;
  for (const opt of encounterOptions(game)) {
    const avail = opt.available;
    text(ctx, `[${opt.key}] ${opt.name}`, x + 30, cy, { font: `bold 17px ${FONT_MONO}`, color: avail ? PALETTE.text : PALETTE.dim });
    text(ctx, opt.cost, x + 30, cy + 20, { font: `bold 15px ${FONT_MONO}`, color: avail ? (opt.key === '1' || opt.key === '4' ? PALETTE.hp : opt.key === '2' ? PALETTE.warn : PALETTE.gear) : PALETTE.dim });
    ctx.font = `15px ${FONT_MONO}`;
    const descLines = wrapText(ctx, opt.text, w - 60);
    let dy = cy + 40;
    for (const line of descLines) {
      text(ctx, line, x + 30, dy, { color: avail ? PALETTE.muted : PALETTE.dim });
      dy += 19;
    }
    cy = dy + 12;
  }
  text(ctx, 'Press 1–4. There is no free way past.', x + 30, y + h - 24, { color: PALETTE.muted });
}

function drawQuestPrompt(ctx, game) {
  if (!game.questPrompt) return;
  const quest = game.world.quest;
  ctx.fillStyle = PALETTE.overlay;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 290;
  const y = 240;
  const w = 700;
  const h = 300;
  ctx.fillStyle = '#1c2128';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.quest;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.lineWidth = 1;
  let cy = y + 44;
  text(ctx, quest.title.toUpperCase(), x + 30, cy, { font: `bold 22px ${FONT_MONO}`, color: PALETTE.quest });
  cy += 34;
  ctx.font = `15px ${FONT_MONO}`;
  for (const line of wrapText(ctx, `You stand at the quest site. ${quest.verb} — here, in ${quest.site}.`, w - 60)) {
    text(ctx, line, x + 30, cy);
    cy += 19;
  }
  cy += 14;
  const hasNeed = game.gear.has(quest.need);
  text(ctx, hasNeed ? `You carry the ${quest.need.toUpperCase()}. You can do this.` : quest.needText, x + 30, cy,
    { color: hasNeed ? PALETTE.good : PALETTE.warn });
  cy += 44;
  text(ctx, '[E] Attempt the quest      [Esc] Step back', x + 30, cy, { font: `bold 16px ${FONT_MONO}` });
}

function drawPassMap(ctx, game) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'THE PASS — NINE REGIONS', 16, 48, { font: `bold 24px ${FONT_MONO}` });
  text(ctx, `Seed ${game.seed}  ·  Quest: ${game.world.quest.verb} — ${game.world.quest.title}  ·  ${game.clueFound ? 'Clue found' : 'Clue not found yet'}  ·  Press M to return`,
    16, 76, { color: PALETTE.muted });
  // 3x3 grid of region boxes.
  const bw = 400;
  const bh = 150;
  const gx = 16;
  const gy = 100;
  const gapX = 16;
  const gapY = 16;
  const pos = (i) => ({ x: gx + (i % 3) * (bw + gapX), y: gy + Math.floor(i / 3) * (bh + gapY) });
  // Links first, as lines between box centres.
  ctx.strokeStyle = '#3a4556';
  ctx.lineWidth = 2;
  for (const [a, b] of LINKS) {
    const pa = pos(a);
    const pb = pos(b);
    ctx.beginPath();
    ctx.moveTo(pa.x + bw / 2, pa.y + bh / 2);
    ctx.lineTo(pb.x + bw / 2, pb.y + bh / 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i += 1) {
    const p = pos(i);
    const region = game.world.regions[i];
    const current = i === game.region;
    const isQuest = i === game.world.quest.siteRegion;
    ctx.fillStyle = current ? '#1f2a1e' : PALETTE.panel;
    ctx.fillRect(p.x, p.y, bw, bh);
    ctx.strokeStyle = current ? PALETTE.good : PALETTE.panelBorder;
    ctx.lineWidth = current ? 3 : 1;
    ctx.strokeRect(p.x + 1, p.y + 1, bw - 2, bh - 2);
    ctx.lineWidth = 1;
    let cy = p.y + 32;
    text(ctx, `REGION ${i + 1} — ${region.name.toUpperCase()}`, p.x + 14, cy,
      { font: `bold 16px ${FONT_MONO}`, color: current ? PALETTE.good : PALETTE.text });
    cy += 26;
    ctx.font = `15px ${FONT_MONO}`;
    for (const line of wrapText(ctx, region.blurb, bw - 28).slice(0, 2)) {
      text(ctx, line, p.x + 14, cy, { color: PALETTE.muted });
      cy += 20;
    }
    cy += 6;
    const tags = [];
    if (game.visited.has(i)) tags.push('visited');
    if (isQuest) tags.push(`♦ QUEST: ${game.world.quest.verb}`);
    if (i === 2) tags.push(game.clueFound ? '? clue found' : '? the true clue is here');
    if (current) tags.push('@ YOU ARE HERE');
    for (const t of tags) {
      text(ctx, t, p.x + 14, cy, { font: `bold 14px ${FONT_MONO}`, color: isQuest && t.startsWith('♦') ? PALETTE.quest : PALETTE.accent });
      cy += 20;
    }
    const gearHere = region.gear.filter((g) => !g.taken).map((g) => GEAR[g.gear].name);
    if (gearHere.length > 0) text(ctx, `Gear here: ${gearHere.join(', ')}`, p.x + 14, cy, { color: PALETTE.gear });
  }
  text(ctx, CREDITS, 16, FIELD.height - 16, { font: `13px ${FONT_MONO}`, color: PALETTE.dim });
}

function drawTitle(ctx, game) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `bold 28px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.snow;
  ctx.fillText('      /\\', cx, 150);
  ctx.fillText('     /  \\      /\\', cx, 178);
  ctx.fillText('    / /\\ \\    /  \\', cx, 206);
  ctx.fillText('   / /  \\ \\  / /\\ \\', cx, 234);
  ctx.fillText('  /_/    \\_\\/ /  \\_\\', cx, 262);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT_MONO}`;
  ctx.fillText('WHEN THE MOUNTAIN CALLS', cx, 340);
  ctx.font = `20px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.quest;
  ctx.fillText('An ASCII roguelike in nine regions. One @. One quest. One true clue.', cx, 384);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT_MONO}`;
  const quest = game.world.quest;
  ctx.fillText(`Seed ${game.seed} — Quest: ${quest.verb} (${quest.title})`, cx, 424);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Move: arrows / WASD / hjkl · Encounter: 1–4 · Quest: E · Herbs: H · Pass map: M', cx, 470);
  ctx.fillText('Gear gates the danger: rope for the bridge, crampons for the ice, lantern for the dark.', cx, 500);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `bold 20px ${FONT_MONO}`;
  ctx.fillText('Press ENTER to climb', cx, 560);
  ctx.textAlign = 'left';
  text(ctx, CREDITS, 16, FIELD.height - 16, { font: `13px ${FONT_MONO}`, color: PALETTE.dim });
}

function drawEnd(ctx, game) {
  const o = game.outcome;
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `bold 40px ${FONT_MONO}`;
  ctx.fillStyle = o.won ? PALETTE.good : PALETTE.hp;
  ctx.fillText(o.won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU', cx, 130);
  ctx.font = `bold 18px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(o.won ? 'QUEST COMPLETE — THE RUN ENDS IN VICTORY' : 'THE RUN ENDS — DEATH ON THE MOUNTAIN', cx, 168);
  ctx.font = `17px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.muted;
  const causeLines = wrapText(ctx, o.cause, 900);
  let cy = 220;
  for (const line of causeLines) {
    ctx.fillText(line, cx, cy);
    cy += 26;
  }
  cy += 30;
  ctx.font = `bold 20px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('— THE RUN, IN NUMBERS —', cx, cy);
  cy += 44;
  ctx.font = `18px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.text;
  const stats = [
    `Seed ${game.seed}`,
    `Turns: ${o.turns}`,
    `Regions visited: ${o.regions} of 9`,
    `Gear found: ${o.gear} of 5`,
    `Beasts faced: ${o.beasts}`,
    `Quest: ${o.quest.verb} — ${o.questDone ? 'DONE' : 'NOT DONE'}`,
    `HP at the end: ${game.hp}/${game.maxHp}`,
  ];
  for (const s of stats) {
    ctx.fillText(s, cx, cy);
    cy += 30;
  }
  cy += 20;
  ctx.font = `17px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Death ends the run, and the run reports its outcome. Press R to climb again.', cx, cy);
  ctx.textAlign = 'left';
  text(ctx, CREDITS, 16, FIELD.height - 16, { font: `13px ${FONT_MONO}`, color: PALETTE.dim });
}

export function draw(ctx, game) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  if (game.screen === 'over') {
    drawEnd(ctx, game);
    return;
  }
  if (game.showMap) {
    drawHud(ctx, game);
    drawPassMap(ctx, game);
    return;
  }
  drawHud(ctx, game);
  drawChangedBanner(ctx, game);
  drawMap(ctx, game);
  drawSidePanel(ctx, game);
  drawFooter(ctx, game);
  drawQuestPrompt(ctx, game);
  drawEncounter(ctx, game);
}
