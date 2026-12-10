// Keyboard input: one keypress, one turn. Arrow keys, WASD and vi keys all move;
// digits answer an encounter; E, H, M and R are the verbs.
import { move, chooseEncounter, attemptQuest, useHerbs, startGame } from './state.js';

const MOVE_KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export function handleKey(game, key, restart) {
  if (key === 'Enter' && game.screen === 'title') {
    startGame(game);
    return;
  }
  if ((key === 'r' || key === 'R') && (game.screen === 'over' || game.screen === 'play')) {
    restart();
    return;
  }
  if (game.screen !== 'play' || game.over) return;
  if (game.encounter) {
    if (key >= '1' && key <= '4') chooseEncounter(game, key);
    return;
  }
  if (game.questPrompt) {
    if (key === 'e' || key === 'E') attemptQuest(game);
    else if (key === 'Escape') game.questPrompt = false;
    return;
  }
  if (key === 'm' || key === 'M') {
    game.showMap = !game.showMap;
    return;
  }
  if (key === 'h' || key === 'H') {
    // H is herbs, not a move key: vi's h is left, so herbs only fire on capital H.
    if (key === 'H') {
      useHerbs(game);
      return;
    }
  }
  const dir = MOVE_KEYS[key];
  if (dir) move(game, dir[0], dir[1]);
}
