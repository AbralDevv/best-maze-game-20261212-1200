// input.js — keyboard and mouse intentions. WASD/arrows answer at once,
// click walks a ghost route, right-click or C chalks, F flies the kite,
// Shift scrambles on wind, R restarts the survey, Enter advances screens.

import { toggleMute, unlockAudio } from './audio.js';
import { advanceFromClear, launchKite, orderWalkTo, playerTile, say, startLevel, toggleChalkAt } from './state.js';

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'dash', ShiftRight: 'dash',
};

export function attachInput(canvas, game) {
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function tileFromPoint(point) {
    return {
      x: Math.floor((point.x - game.originX) / game.tileSize),
      y: Math.floor((point.y - game.originY) / game.tileSize),
    };
  }

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (KEYMAP[event.code]) { game.keys.add(KEYMAP[event.code]); event.preventDefault(); return; }
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') {
      if (game.phase !== 'playing') { advanceFromClear(game); event.preventDefault(); }
    } else if (event.code === 'KeyC') {
      const here = playerTile(game); toggleChalkAt(game, here.x, here.y);
    } else if (event.code === 'KeyF') launchKite(game);
    else if (event.code === 'KeyR' && game.phase === 'playing') {
      const keepTime = game.time, keepSteps = game.steps, keepGlass = game.tideglassFound;
      startLevel(game, game.levelIndex);
      game.time = keepTime; game.steps = keepSteps; game.tideglassFound = keepGlass;
      say(game, 'Survey restarted — the clock keeps your earlier wandering.');
    } else if (event.code === 'KeyM') say(game, toggleMute() ? 'Sound off.' : 'Sound on.');
  });
  window.addEventListener('keyup', (event) => {
    if (KEYMAP[event.code]) game.keys.delete(KEYMAP[event.code]);
  });
  window.addEventListener('blur', () => game.keys.clear());

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    unlockAudio();
    if (game.phase !== 'playing') { advanceFromClear(game); return; }
    const tile = tileFromPoint(canvasPoint(event));
    if (event.button === 2) toggleChalkAt(game, tile.x, tile.y);
    else orderWalkTo(game, tile.x, tile.y);
  });
}
