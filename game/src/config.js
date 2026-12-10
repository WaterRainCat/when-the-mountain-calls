// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 800 };

// Map grid: 46 columns x 30 rows of 16px tiles, drawn at the left of the screen.
export const MAP = { cols: 46, rows: 30, tile: 16, x: 16, y: 96 };
// Side panel: quest, clue, gear and the log.
export const PANEL = { x: 768, y: 96, width: 496, height: 480 };
// Bottom strip: controls and the credits line.
export const FOOTER = { x: 16, y: 596, width: 1248, height: 188 };

export const PLAYER_MAX_HP = 20;

export const PALETTE = {
  backdrop: '#0d1117',
  hud: '#161b22',
  panel: '#161b22',
  panelBorder: '#3a4556',
  text: '#e6edf3',
  muted: '#8b949e',
  dim: '#6e7681',
  accent: '#f2c94c',
  hp: '#e5534b',
  hpGood: '#3fb950',
  player: '#ffd60a',
  beast: '#ff7b72',
  wraith: '#a371f7',
  gear: '#79c0ff',
  quest: '#ff9e64',
  clue: '#56d4dd',
  exit: '#3fb950',
  wall: '#484f58',
  floor: '#2d333b',
  snow: '#c9d1d9',
  ice: '#79c0ff',
  dark: '#1f242c',
  bridge: '#d29922',
  rubble: '#8b949e',
  overlay: 'rgba(13, 17, 23, 0.92)',
  good: '#3fb950',
  bad: '#e5534b',
  warn: '#f2c94c',
};

export const FONT_MONO = '"DejaVu Sans Mono", "Noto Sans Mono", ui-monospace, monospace';
export const FONT_UI = '"DejaVu Sans", system-ui, sans-serif';
