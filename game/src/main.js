// main.js — boot and the frame loop. Sizes the canvas to the window while
// keeping the 1280x720 survey sheet intact, routes ?shot= presets and the
// ?playtest=1 driver, and exposes a read-only snapshot hook for QA.

import { VIEW } from './config.js';
import { attachInput } from './input.js';
import { drawBackdrop, drawMaze } from './render-maze.js';
import { drawDecisionStrip, drawOverlays, drawPanel } from './render-hud.js';
import { applyShot, runPlaytest } from './shots.js';
import { createGame, playerTile, updateGame } from './state.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const game = createGame(seed);

const shot = params.get('shot');
if (shot) applyShot(game, shot);
else if (params.get('playtest')) runPlaytest(game);

attachInput(canvas, game);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  if (!game.shotMode) updateGame(game, dt); // staged shots hold their pose
  drawBackdrop(ctx, game);
  drawMaze(ctx, game);
  drawPanel(ctx, game);
  drawDecisionStrip(ctx, game);
  drawOverlays(ctx, game);
  const status = document.getElementById('status');
  if (status && !params.get('playtest')) {
    status.textContent = `${game.level.name}. ${game.phase}. ${Math.floor(game.time)} seconds, ${game.steps} steps.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Read-only QA snapshot: phase, clock, steps, tile and Survey coverage.
window.__hedgewright = {
  snapshot() {
    return {
      phase: game.phase, level: game.levelIndex + 1,
      time: Number(game.time.toFixed(2)), steps: game.steps,
      tile: playerTile(game), hearts: game.hearts,
      sealTaken: game.sealTaken, gateOpen: game.gateOpen,
      tideglass: game.tideglassFound,
      explored: game.explored.size,
      mazeTiles: game.maze.width * game.maze.height,
      score: game.finalScore, rank: game.finalRank,
    };
  },
};
