// Boot: a real game on keyboard turns, or one staged screenshot scene.
//   ?shot=cover|quest|return|end  renders that scene (seed fixed, see shots.js)
//   ?seed=NNN                      plays a fresh run on that seed
// With no query, the game opens on its title screen.
import { FIELD } from './config.js';
import { createGame } from './state.js';
import { handleKey } from './input.js';
import { draw } from './render.js';
import { stageShot, SHOT_SEED } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : SHOT_SEED;

let game;

function announce(message) {
  status.textContent = message;
}

function restart() {
  game = createGame(seed);
  game.screen = 'play';
  announce('A new climb. Seed ' + seed + '.');
}

function runShot(name) {
  game = stageShot(name);
  draw(ctx, game);
  const outcome = game.over ? (game.outcome.won ? 'victory' : 'death') : 'in progress';
  announce(`Screenshot scene ${name}. Seed ${game.seed}. ${outcome}.`);
  // Draw once more after fonts settle, so the capture never catches a fallback font.
  document.fonts.ready.then(() => draw(ctx, game));
}

function runGame() {
  game = createGame(seed);
  announce('When the Mountain Calls. Press Enter to climb.');

  function frame() {
    requestAnimationFrame(frame);
    draw(ctx, game);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') return;
    event.preventDefault();
    const before = game.screen + (game.over ? ':over' : '');
    handleKey(game, event.key, restart);
    if (game.screen !== before) announce(game.over ? 'The run ends.' : 'Playing.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play') announce('Paused — the mountain waits.');
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
