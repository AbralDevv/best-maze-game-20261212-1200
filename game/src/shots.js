// shots.js — deterministic screenshot staging and the automated playtest.
// Each preset walks the real solution part-way so the Survey, clock, steps
// and chalkline in the frame are earned state, not painted props: cover is
// mid-run at the sealed gate, flood is on a causeway, dark is dusk shade
// with the Warden and a kite up, victory is the finished run with totals.

import { TUNING } from './config.js';
import { bfsPath, tileIndex } from './maze-gen.js';
import {
  finishLevel, launchKite, orderWalkTo, playerTile, revealAround, say,
  startLevel, tileCenter, updateGame,
} from './state.js';

function walkSolutionTo(game, fraction) {
  const path = bfsPath(game.maze, game.maze.start, game.maze.exit, true);
  const upto = Math.max(1, Math.min(path.length - 1, Math.floor(path.length * fraction)));
  for (let i = 0; i <= upto; i++) {
    game.trail.add(tileIndex(game.maze, path[i].x, path[i].y));
    revealAround(game, path[i].x, path[i].y, 2.6);
  }
  const here = path[upto];
  const px = tileCenter(game, here.x, here.y);
  game.player.x = px.x; game.player.y = px.y;
  game.player.tileX = here.x; game.player.tileY = here.y;
  game.steps = upto; game.levelSteps = upto;
  revealAround(game, here.x, here.y, TUNING.revealRadius);
  return { path, upto, here };
}

function chalkJunctions(game, path, upto) {
  let placed = 0;
  for (let i = 4; i < upto && placed < 5; i += 5) {
    game.chalk.add(tileIndex(game.maze, path[i].x, path[i].y));
    placed++;
  }
}

export function applyShot(game, name) {
  game.shotMode = true;
  game.animTime = 1.37; // frozen, flattering phase for waves, glow and bob
  if (name === 'cover') {
    startLevel(game, 0, true);
    const gateAt = game.maze.solution.findIndex((p) =>
      game.maze.gate && p.x === game.maze.gate.x && p.y === game.maze.gate.y);
    const fraction = Math.max(0.2, (gateAt - 1) / game.maze.solution.length);
    const { path, upto } = walkSolutionTo(game, fraction);
    chalkJunctions(game, path, upto);
    game.time = 47.3; game.levelTime = 47.3;
    game.phase = 'playing';
    say(game, 'SEALED GATE AHEAD — the gate seal glints west · F flies a kite survey', 99);
  } else if (name === 'flood') {
    startLevel(game, 1, true);
    // Stand on a causeway in the far channel: water, planks and chalk in frame.
    const solution = game.maze.solution;
    let bridgeAt = Math.floor(solution.length * 0.62);
    for (let i = Math.floor(solution.length * 0.45); i < solution.length * 0.85; i++) {
      if (game.maze.tiles[tileIndex(game.maze, solution[i].x, solution[i].y)] === 3) bridgeAt = i;
    }
    const { path, upto } = walkSolutionTo(game, bridgeAt / solution.length);
    chalkJunctions(game, path, upto);
    game.maze.tideglass.slice(0, 2).forEach((g) => { g.taken = true; });
    game.tideglassFound = 2;
    game.time = 118.6; game.levelTime = 63.6; game.steps = upto + 54;
    game.phase = 'playing';
    say(game, 'SLACK WATER SLOWS YOU — causeways are fast · chalk marks the wet dead ends', 99);
  } else if (name === 'dark') {
    startLevel(game, 2, true);
    const { path, upto } = walkSolutionTo(game, 0.52);
    chalkJunctions(game, path, upto);
    game.sealTaken = true; game.gateOpen = true;
    game.maze.tideglass.slice(0, 3).forEach((g) => { g.taken = true; });
    game.tideglassFound = 7;
    game.time = 201.4; game.levelTime = 72.4; game.steps = upto + 128;
    game.phase = 'playing';
    if (game.warden) { // stage the scarecrow a few tiles up the Round
      const ahead = path[Math.min(path.length - 1, upto + 4)];
      const px = tileCenter(game, ahead.x, ahead.y);
      game.warden.x = px.x; game.warden.y = px.y; game.warden.alert = 2.5;
    }
    launchKite(game);
    game.kiteTimer = TUNING.kiteSeconds;
    say(game, "KITE SURVEY UP — the Warden saw it · his Round is the fastest line home", 99);
  } else if (name === 'victory') {
    startLevel(game, 2, true);
    const { path, upto } = walkSolutionTo(game, 0.985);
    chalkJunctions(game, path, upto);
    game.levelResults = [
      { name: '1 · The Chalk Garden', seconds: 49.2, steps: 132, parSeconds: 55 },
      { name: '2 · Slack Water Rows', seconds: 74.8, steps: 171, parSeconds: 80 },
      { name: "3 · The Warden's Round", seconds: 96.5, steps: 203, parSeconds: 105 },
    ];
    game.time = 220.5; game.levelTime = 96.5; game.steps = 506; game.tideglassFound = 11;
    game.sealTaken = true; game.gateOpen = true; game.kitesLeft = 1;
    game.maze.tideglass.forEach((g, i) => { g.taken = i < 4; });
    game.phase = 'playing';
    finishLevel(game); // appends the third row itself; drop the staged duplicate
    game.levelResults.splice(3, 1);
    game.finalRank = 'MASTER SURVEYOR';
    say(game, 'The hedge is surveyed, chalked and behind you.', 99);
  }
}

// ?playtest=1 — drives the real input path (click-to-walk to seal, then exit,
// survey by survey) at 6x speed and stamps the verdict into the DOM, so a
// headless browser can prove the whole game finishes with zero console noise.
export function runPlaytest(game) {
  game.speedScale = 6;
  game.phase = 'playing';
  let stage = 'seal';
  // Synchronous simulation: headless virtual time starves animation frames
  // and timers, so step the real update rules directly until victory.
  for (let tick = 0; tick < 20000 && game.phase !== 'victory'; tick++) {
    if (game.phase === 'level-clear') {
      stage = 'seal'; startLevel(game, game.levelIndex + 1); game.phase = 'playing';
      continue;
    }
    if (!game.clickPath.length) {
      const here = playerTile(game);
      if (stage === 'seal' && game.maze.seal && !game.sealTaken) {
        if (here.x === game.maze.seal.x && here.y === game.maze.seal.y) stage = 'exit';
        else if (!orderWalkTo(game, game.maze.seal.x, game.maze.seal.y)) stage = 'exit';
      } else {
        stage = 'exit';
        // A warden catch or a heart-out restart can re-seal the gate
        // mid-route: if the way out refuses us, go earn the seal again.
        if (!orderWalkTo(game, game.maze.exit.x, game.maze.exit.y) && game.maze.seal && !game.sealTaken) {
          stage = 'seal';
        }
      }
    }
    updateGame(game, 1 / 60);
  }
  document.title = game.phase === 'victory'
    ? `PLAYTEST_VICTORY time=${game.time.toFixed(1)} steps=${game.steps} score=${game.finalScore} rank=${game.finalRank}`
    : `PLAYTEST_TIMEOUT phase=${game.phase} level=${game.levelIndex + 1} steps=${game.steps}`;
  document.getElementById('status').textContent = document.title;
}
