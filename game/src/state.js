// state.js — the run itself: who stands where, what the clock and the step
// counter say, and every rule that makes a wrong turn cost something. The
// renderer only reads this; the input module only writes intentions into it.

import { FIELD, TILE, TUNING } from './config.js';
import { LEVELS, TOTAL_PAR_SECONDS, surveyorRank } from './levels.js';
import { bfsPath, generateMaze, tileAt, tileIndex } from './maze-gen.js';
import { sfx } from './audio.js';

export function createGame(seed = 7) {
  const game = {
    seed, phase: 'title', // title | playing | level-clear | victory
    levelIndex: 0, maze: null, tileSize: 28, originX: 0, originY: 0,
    player: null, warden: null,
    keys: new Set(), clickPath: [], facing: 1, walkPhase: 0, moving: false,
    time: 0, levelTime: 0, steps: 0, levelSteps: 0,
    hearts: TUNING.heartsPerLevel, kitesLeft: 0, kiteTimer: 0, wind: TUNING.windMax,
    sealTaken: false, gateOpen: false, tideglassFound: 0, tideglassTotal: 0,
    explored: new Set(), chalk: new Set(), trail: new Set(), sprungThorns: new Set(),
    checkpoint: null, invulnerable: 0, hurtFlash: 0, penaltyFloaters: [],
    message: '', messageTimer: 0, animTime: 0, shotMode: false, speedScale: 1,
    levelResults: [], finalScore: 0, finalRank: '', petals: [],
  };
  startLevel(game, 0, true);
  return game;
}

export function tileCenter(game, x, y) {
  return {
    x: game.originX + (x + 0.5) * game.tileSize,
    y: game.originY + (y + 0.5) * game.tileSize,
  };
}
export function playerTile(game) {
  return {
    x: Math.floor((game.player.x - game.originX) / game.tileSize),
    y: Math.floor((game.player.y - game.originY) / game.tileSize),
  };
}

export function startLevel(game, levelIndex, freshRun = false) {
  const level = LEVELS[levelIndex];
  game.levelIndex = levelIndex;
  game.level = level;
  game.maze = generateMaze(level, game.seed + levelIndex * 1013);
  game.tileSize = Math.floor(Math.min(FIELD.width / game.maze.width, FIELD.height / game.maze.height));
  game.originX = FIELD.x + Math.floor((FIELD.width - game.tileSize * game.maze.width) / 2);
  game.originY = FIELD.y + Math.floor((FIELD.height - game.tileSize * game.maze.height) / 2);
  const startPx = tileCenter(game, game.maze.start.x, game.maze.start.y);
  game.player = { x: startPx.x, y: startPx.y, tileX: game.maze.start.x, tileY: game.maze.start.y };
  game.checkpoint = { ...game.maze.start };
  game.clickPath = []; game.keys.clear();
  game.hearts = TUNING.heartsPerLevel;
  game.kitesLeft = level.kites; game.kiteTimer = 0; game.wind = TUNING.windMax;
  game.sealTaken = false; game.gateOpen = !level.gate;
  game.explored = new Set(); game.chalk = new Set(); game.trail = new Set();
  game.sprungThorns = new Set(); game.penaltyFloaters = [];
  game.levelTime = 0; game.levelSteps = 0; game.invulnerable = 0; game.hurtFlash = 0;
  if (freshRun) {
    game.time = 0; game.steps = 0; game.tideglassFound = 0; game.levelResults = [];
    game.tideglassTotal = LEVELS.reduce((sum, l) => sum + l.tideglass, 0);
  }
  game.warden = null;
  if (game.maze.wardenPath && game.maze.wardenPath.length > 1) {
    const first = game.maze.wardenPath[0];
    const px = tileCenter(game, first.x, first.y);
    game.warden = { x: px.x, y: px.y, pathIndex: 0, direction: 1, alert: 0 };
  }
  revealAround(game, game.maze.start.x, game.maze.start.y, TUNING.revealRadius);
  say(game, level.lesson, 5);
}

export function say(game, text, seconds = 3.5) {
  game.message = text; game.messageTimer = seconds;
}

// The Survey fills as you go: ink every tile within sight of the cartographer.
export function revealAround(game, cx, cy, radius) {
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= game.maze.width || y >= game.maze.height) continue;
      if (Math.hypot(x - cx, y - cy) <= radius) game.explored.add(tileIndex(game.maze, x, y));
    }
  }
}

function isSolid(game, tileX, tileY) {
  const tile = tileAt(game.maze, tileX, tileY);
  return tile === TILE.WALL || (tile === TILE.GATE && !game.gateOpen);
}

function collides(game, px, py) {
  const radius = game.tileSize * 0.31;
  const minX = Math.floor((px - radius - game.originX) / game.tileSize);
  const maxX = Math.floor((px + radius - game.originX) / game.tileSize);
  const minY = Math.floor((py - radius - game.originY) / game.tileSize);
  const maxY = Math.floor((py + radius - game.originY) / game.tileSize);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!isSolid(game, tx, ty)) continue;
      const left = game.originX + tx * game.tileSize, top = game.originY + ty * game.tileSize;
      const nearX = Math.max(left, Math.min(px, left + game.tileSize));
      const nearY = Math.max(top, Math.min(py, top + game.tileSize));
      if (Math.hypot(px - nearX, py - nearY) < radius) return true;
    }
  }
  return false;
}

export function toggleChalkAt(game, tileX, tileY) {
  if (tileAt(game.maze, tileX, tileY) === TILE.WALL) return;
  const i = tileIndex(game.maze, tileX, tileY);
  if (game.chalk.has(i)) game.chalk.delete(i); else game.chalk.add(i);
  sfx.chalk();
}

export function launchKite(game) {
  if (game.phase !== 'playing') return;
  if (game.kitesLeft <= 0) { say(game, 'No kites left — chalk and memory must do.'); sfx.denied(); return; }
  game.kitesLeft--; game.kiteTimer = TUNING.kiteSeconds;
  const here = playerTile(game);
  revealAround(game, here.x, here.y, TUNING.kiteRadius);
  if (game.warden) game.warden.alert = 2.5; // the kite is a bargain: it draws the Warden's eye
  say(game, 'Kite survey! The Survey inks a wide circle — and the Warden looks up.');
  sfx.kite();
}

export function orderWalkTo(game, tileX, tileY) {
  if (game.phase !== 'playing') return false;
  if (tileAt(game.maze, tileX, tileY) === TILE.WALL) return false;
  const path = bfsPath(game.maze, playerTile(game), { x: tileX, y: tileY }, game.gateOpen);
  if (!path || path.length < 2) {
    if (game.maze.gate && !game.gateOpen) say(game, 'No way through — the sealed gate wants its seal first.');
    return false;
  }
  game.clickPath = path.slice(1);
  return true;
}

function addPenalty(game, seconds, label, atTile) {
  game.time += seconds; game.levelTime += seconds;
  const px = tileCenter(game, atTile.x, atTile.y);
  game.penaltyFloaters.push({ x: px.x, y: px.y - game.tileSize, text: `+${seconds}s ${label}`, life: 1.6 });
  game.hurtFlash = 0.35;
}

function onEnterTile(game, tileX, tileY) {
  const maze = game.maze;
  game.steps++; game.levelSteps++;
  game.trail.add(tileIndex(maze, tileX, tileY));
  revealAround(game, tileX, tileY, TUNING.revealRadius);
  const tile = tileAt(maze, tileX, tileY);
  if (tile === TILE.WATER) sfx.splash(); else if (game.levelSteps % 2 === 0) sfx.step();

  if (maze.seal && !game.sealTaken && tileX === maze.seal.x && tileY === maze.seal.y) {
    game.sealTaken = true; game.gateOpen = true;
    game.checkpoint = { x: tileX, y: tileY };
    say(game, 'Gate seal found! Stone grinds somewhere — the sealed gate stands open.', 4.5);
    sfx.seal(); setTimeout(() => sfx.gate(), 180);
  }
  for (const glass of maze.tideglass) {
    if (!glass.taken && glass.x === tileX && glass.y === tileY) {
      glass.taken = true; game.tideglassFound++;
      say(game, `Tideglass! ${game.tideglassFound} of ${game.tideglassTotal} gathered.`);
      sfx.tideglass();
    }
  }
  if (tile === TILE.THORN && !game.sprungThorns.has(tileIndex(maze, tileX, tileY))) {
    game.sprungThorns.add(tileIndex(maze, tileX, tileY));
    game.hearts--;
    addPenalty(game, TUNING.thornPenaltySeconds, 'POPPY TOLL', { x: tileX, y: tileY });
    say(game, `Poppy toll! Thorns bite: +${TUNING.thornPenaltySeconds}s, one heart gone. Chalk the dead end.`, 4);
    sfx.poppy();
    if (game.hearts <= 0) {
      say(game, 'Out of hearts — the hedge spits you back to the start of this survey.', 4.5);
      const keepTime = game.time, keepSteps = game.steps, keepGlass = game.tideglassFound;
      startLevel(game, game.levelIndex);
      game.time = keepTime; game.steps = keepSteps; game.tideglassFound = keepGlass;
      game.phase = 'playing';
    }
  }
  if (tile === TILE.EXIT) finishLevel(game);
}

export function finishLevel(game) {
  game.levelResults.push({
    name: game.level.name, seconds: game.levelTime, steps: game.levelSteps,
    parSeconds: game.level.parSeconds,
  });
  game.clickPath = [];
  if (game.levelIndex >= LEVELS.length - 1) {
    game.phase = 'victory';
    const timeBonus = Math.max(0, Math.round((TOTAL_PAR_SECONDS * 1.4 - game.time) * 8));
    game.finalScore = game.tideglassFound * 150 + timeBonus + game.hearts * 100;
    game.finalRank = surveyorRank(game.time, game.tideglassFound, game.tideglassTotal);
    game.petals = Array.from({ length: 90 }, (_, i) => ({
      x: (i * 137.5) % 1280, y: (i * 89.3) % 720, drift: 12 + (i % 7) * 5, spin: i * 0.7,
    }));
    sfx.victory();
  } else {
    game.phase = 'level-clear';
    sfx.levelClear();
  }
}

export function advanceFromClear(game) {
  if (game.phase === 'level-clear') { startLevel(game, game.levelIndex + 1); game.phase = 'playing'; }
  else if (game.phase === 'victory' || game.phase === 'title') {
    startLevel(game, 0, true); game.phase = 'playing';
  }
}

function movePlayer(game, dt) {
  let dx = 0, dy = 0;
  if (game.keys.has('left')) dx -= 1;
  if (game.keys.has('right')) dx += 1;
  if (game.keys.has('up')) dy -= 1;
  if (game.keys.has('down')) dy += 1;
  if (dx || dy) game.clickPath = [];
  else if (game.clickPath.length) {
    // Waypoint capture radius scales with the frame's stride, so a fast
    // scramble (or the 6x playtest) cannot overshoot and oscillate; snapping
    // to the captured centre keeps corner turns orthogonal, never diagonal
    // into a hedge corner.
    const stride = TUNING.playerTilesPerSecond * game.tileSize * dt * TUNING.dashFactor;
    while (game.clickPath.length) {
      const target = tileCenter(game, game.clickPath[0].x, game.clickPath[0].y);
      const vx = target.x - game.player.x, vy = target.y - game.player.y;
      if (Math.hypot(vx, vy) > Math.max(3, stride * 0.62)) { dx = vx; dy = vy; break; }
      game.player.x = target.x; game.player.y = target.y;
      game.clickPath.shift();
      const snapped = playerTile(game);
      if (snapped.x !== game.player.tileX || snapped.y !== game.player.tileY) {
        game.player.tileX = snapped.x; game.player.tileY = snapped.y;
        onEnterTile(game, snapped.x, snapped.y);
        if (game.phase !== 'playing') return;
      }
    }
  }
  game.moving = !!(dx || dy);
  if (!game.moving) { game.wind = Math.min(TUNING.windMax, game.wind + TUNING.windRegen * dt); return; }
  const length = Math.hypot(dx, dy); dx /= length; dy /= length;
  if (dx) game.facing = dx > 0 ? 1 : -1;

  const here = playerTile(game);
  let speed = TUNING.playerTilesPerSecond * game.tileSize;
  if (tileAt(game.maze, here.x, here.y) === TILE.WATER) speed *= TUNING.waterSpeedFactor;
  const dashing = game.keys.has('dash') && game.wind > 1;
  if (dashing) { speed *= TUNING.dashFactor; game.wind = Math.max(0, game.wind - TUNING.windDrain * dt); }
  else game.wind = Math.min(TUNING.windMax, game.wind + TUNING.windRegen * dt);

  const stepX = dx * speed * dt, stepY = dy * speed * dt;
  if (!collides(game, game.player.x + stepX, game.player.y)) game.player.x += stepX;
  if (!collides(game, game.player.x, game.player.y + stepY)) game.player.y += stepY;
  game.walkPhase += dt * (dashing ? 15 : 10);

  const now = playerTile(game);
  if (now.x !== game.player.tileX || now.y !== game.player.tileY) {
    game.player.tileX = now.x; game.player.tileY = now.y;
    onEnterTile(game, now.x, now.y);
  }
}

function moveWarden(game, dt) {
  const warden = game.warden;
  if (!warden) return;
  const path = game.maze.wardenPath;
  const targetTile = path[warden.pathIndex + warden.direction] || path[warden.pathIndex];
  const target = tileCenter(game, targetTile.x, targetTile.y);
  const vx = target.x - warden.x, vy = target.y - warden.y;
  const dist = Math.hypot(vx, vy);
  const speed = game.tileSize * (warden.alert > 0 ? 2.6 : 1.9);
  if (dist < 3) {
    warden.pathIndex += warden.direction;
    if (warden.pathIndex >= path.length - 1) warden.direction = -1;
    if (warden.pathIndex <= 0) warden.direction = 1;
  } else {
    warden.x += (vx / dist) * speed * dt;
    warden.y += (vy / dist) * speed * dt;
  }
  if (warden.alert > 0) warden.alert -= dt;
  const caught = Math.hypot(game.player.x - warden.x, game.player.y - warden.y) < game.tileSize * 0.72;
  if (caught && game.invulnerable <= 0 && game.phase === 'playing') {
    addPenalty(game, TUNING.wardenPenaltySeconds, 'WARDEN!', playerTile(game));
    say(game, `Caught on the Warden's Round! +${TUNING.wardenPenaltySeconds}s and back to your checkpoint. Chalk survives.`, 4.5);
    sfx.warden();
    const back = tileCenter(game, game.checkpoint.x, game.checkpoint.y);
    game.player.x = back.x; game.player.y = back.y;
    game.player.tileX = game.checkpoint.x; game.player.tileY = game.checkpoint.y;
    game.clickPath = []; game.invulnerable = 2.5;
    revealAround(game, game.checkpoint.x, game.checkpoint.y, TUNING.revealRadius);
  }
}

export function updateGame(game, rawDt) {
  const dt = Math.min(rawDt, 0.05) * game.speedScale;
  game.animTime += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;
  if (game.hurtFlash > 0) game.hurtFlash -= dt;
  if (game.invulnerable > 0) game.invulnerable -= dt;
  if (game.kiteTimer > 0) game.kiteTimer -= dt;
  game.penaltyFloaters = game.penaltyFloaters.filter((f) => (f.life -= dt) > 0);
  if (game.phase !== 'playing') return;
  game.time += dt; game.levelTime += dt;
  movePlayer(game, dt);
  if (game.phase === 'playing') moveWarden(game, dt);
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60), secs = whole % 60;
  const tenths = Math.min(9, Math.round((seconds - whole) * 10));
  return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
}
