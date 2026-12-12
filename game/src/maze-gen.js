// maze-gen.js — grows a hedge maze and proves it solvable. Generation is a
// recursive-backtracker over cells, braided with extra loops so routes are a
// choice, then BFS places the gate, its seal, tide channels, poppy tolls and
// tideglass where the proof says they belong. Pure logic, no DOM: the Node
// test imports this file directly.

import { TILE } from './config.js';
import { makeRng, shuffleInPlace } from './rng.js';

export const tileIndex = (maze, x, y) => y * maze.width + x;
export const tileAt = (maze, x, y) =>
  (x < 0 || y < 0 || x >= maze.width || y >= maze.height)
    ? TILE.WALL : maze.tiles[tileIndex(maze, x, y)];

export function isPassable(tile, gateOpen) {
  if (tile === TILE.WALL) return false;
  if (tile === TILE.GATE) return gateOpen;
  return true;
}

// Breadth-first shortest path between two tiles, or null. The one solver the
// game, the click-to-walk input, the screenshot staging and the tests share.
export function bfsPath(maze, from, to, gateOpen) {
  const { width, height } = maze;
  const prev = new Int32Array(width * height).fill(-2);
  const queue = [from.y * width + from.x];
  prev[queue[0]] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === to.y * width + to.x) break;
    const cx = cur % width, cy = Math.floor(cur / width);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = ny * width + nx;
      if (prev[ni] !== -2) continue;
      if (!isPassable(maze.tiles[ni], gateOpen)) continue;
      prev[ni] = cur; queue.push(ni);
    }
  }
  const target = to.y * width + to.x;
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) {
    path.push({ x: cur % width, y: Math.floor(cur / width) });
  }
  return path.reverse();
}

export function bfsDistances(maze, from, gateOpen) {
  const { width, height } = maze;
  const dist = new Int32Array(width * height).fill(-1);
  const queue = [from.y * width + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % width, cy = Math.floor(cur / width);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = ny * width + nx;
      if (dist[ni] !== -1 || !isPassable(maze.tiles[ni], gateOpen)) continue;
      dist[ni] = dist[cur] + 1; queue.push(ni);
    }
  }
  return dist;
}

function carveCells(level, rng) {
  const { cols, rows } = level;
  const width = cols * 2 + 1, height = rows * 2 + 1;
  const tiles = new Uint8Array(width * height).fill(TILE.WALL);
  const visited = new Uint8Array(cols * rows);
  const stack = [{ cx: 0, cy: rows - 1 }];
  visited[(rows - 1) * cols] = 1;
  tiles[(2 * (rows - 1) + 1) * width + 1] = TILE.FLOOR;
  while (stack.length) {
    const top = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = top.cx + dx, ny = top.cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited[ny * cols + nx]) options.push({ cx: nx, cy: ny, dx, dy });
    }
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(rng() * options.length)];
    tiles[(2 * top.cy + 1 + next.dy) * width + (2 * top.cx + 1 + next.dx)] = TILE.FLOOR;
    tiles[(2 * next.cy + 1) * width + (2 * next.cx + 1)] = TILE.FLOOR;
    visited[next.cy * cols + next.cx] = 1;
    stack.push(next);
  }
  // Braid: knock through some walls so a wrong turn can loop back instead of
  // always dead-ending — route choice, not just backtracking.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (tiles[y * width + x] !== TILE.WALL) continue;
      const horizontal = tiles[y * width + x - 1] !== TILE.WALL && tiles[y * width + x + 1] !== TILE.WALL;
      const vertical = tiles[(y - 1) * width + x] !== TILE.WALL && tiles[(y + 1) * width + x] !== TILE.WALL;
      if ((horizontal || vertical) && rng() < level.braid) tiles[y * width + x] = TILE.FLOOR;
    }
  }
  return { width, height, tiles };
}

function floorNeighbours(maze, x, y) {
  let count = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (tileAt(maze, x + dx, y + dy) !== TILE.WALL) count++;
  }
  return count;
}

// Places everything that makes a run a decision, then re-proves the maze:
// seal reachable with the gate shut, exit reachable with it open.
export function generateMaze(level, seed) {
  const rng = makeRng(seed);
  const maze = carveCells(level, rng);
  maze.start = { x: 1, y: maze.height - 2 };
  maze.exit = { x: maze.width - 2, y: 1 };
  maze.tiles[tileIndex(maze, maze.exit.x, maze.exit.y)] = TILE.EXIT;

  const solution = bfsPath(maze, maze.start, maze.exit, true);
  maze.solution = solution;
  const onSolution = new Set(solution.map((p) => tileIndex(maze, p.x, p.y)));

  maze.gate = null; maze.seal = null;
  if (level.gate) {
    const gateSpot = solution[Math.floor(solution.length * 0.58)];
    maze.gate = { x: gateSpot.x, y: gateSpot.y };
    maze.tiles[tileIndex(maze, gateSpot.x, gateSpot.y)] = TILE.GATE;
    // The seal must be earnable before the gate: farthest dead-end the BFS
    // can still reach with the gate shut, preferring off-solution detours.
    const dist = bfsDistances(maze, maze.start, false);
    let best = null, bestScore = -1;
    for (let y = 1; y < maze.height - 1; y++) {
      for (let x = 1; x < maze.width - 1; x++) {
        const i = tileIndex(maze, x, y);
        if (dist[i] < 6 || maze.tiles[i] !== TILE.FLOOR) continue;
        const deadEnd = floorNeighbours(maze, x, y) === 1 ? 40 : 0;
        const detour = onSolution.has(i) ? 0 : 25;
        const score = dist[i] + deadEnd + detour + rng() * 4;
        if (score > bestScore) { bestScore = score; best = { x, y }; }
      }
    }
    maze.seal = best;
  }

  // Slack-water channels: whole bands flood, the solution's crossings become
  // plank causeways, and one spare causeway rewards exploring sideways.
  if (level.waterChannels > 0) {
    const channelRows = level.waterChannels === 2
      ? [Math.floor(level.rows / 3), Math.floor((2 * level.rows) / 3)]
      : [Math.floor(level.rows / 2)];
    for (const cy of channelRows) {
      for (let y = 2 * cy; y <= 2 * cy + 2; y++) {
        for (let x = 1; x < maze.width - 1; x++) {
          const i = tileIndex(maze, x, y);
          if (maze.tiles[i] === TILE.FLOOR) maze.tiles[i] = TILE.WATER;
        }
      }
      const crossings = solution.filter((p) => p.y >= 2 * cy && p.y <= 2 * cy + 2);
      for (const p of crossings) maze.tiles[tileIndex(maze, p.x, p.y)] = TILE.BRIDGE;
      const spare = [];
      for (let x = 1; x < maze.width - 1; x++) {
        if (maze.tiles[tileIndex(maze, x, 2 * cy + 1)] === TILE.WATER) spare.push(x);
      }
      if (spare.length) {
        const x = spare[Math.floor(rng() * spare.length)];
        for (let y = 2 * cy; y <= 2 * cy + 2; y++) {
          const i = tileIndex(maze, x, y);
          if (maze.tiles[i] === TILE.WATER) maze.tiles[i] = TILE.BRIDGE;
        }
      }
    }
  }

  // Dead ends off the solution earn the decorations: poppy tolls that cost
  // time, tideglass that pays score. Never on the seal, never on the way out.
  const deadEnds = [], openFloor = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      const i = tileIndex(maze, x, y);
      if (maze.tiles[i] !== TILE.FLOOR && maze.tiles[i] !== TILE.WATER) continue;
      if (onSolution.has(i)) continue;
      if (maze.seal && maze.seal.x === x && maze.seal.y === y) continue;
      (floorNeighbours(maze, x, y) === 1 ? deadEnds : openFloor).push({ x, y });
    }
  }
  shuffleInPlace(deadEnds, rng); shuffleInPlace(openFloor, rng);
  const spots = [...deadEnds, ...openFloor];
  maze.tideglass = spots.splice(0, level.tideglass).map((p) => ({ ...p, taken: false }));
  for (const spot of spots.splice(0, level.thorns)) {
    if (maze.tiles[tileIndex(maze, spot.x, spot.y)] === TILE.FLOOR) {
      maze.tiles[tileIndex(maze, spot.x, spot.y)] = TILE.THORN;
    }
  }

  // The Warden's Round: the scarecrow walks the middle of the solution, so
  // the fastest line is also the dangerous one.
  maze.wardenPath = null;
  if (level.warden) {
    const a = Math.floor(solution.length * 0.34);
    const b = Math.floor(solution.length * 0.82);
    maze.wardenPath = solution.slice(a, b + 1).filter((p) =>
      !(maze.gate && p.x === maze.gate.x && p.y === maze.gate.y));
  }

  maze.solution = bfsPath(maze, maze.start, maze.exit, true);
  return maze;
}

// The solvability proof, shared by the game boot check and the Node test.
export function proveMaze(maze) {
  const exitOpen = bfsPath(maze, maze.start, maze.exit, true);
  let sealReachable = true;
  if (maze.gate) {
    sealReachable = !!maze.seal && !!bfsPath(maze, maze.start, maze.seal, false);
  }
  const glassReachable = maze.tideglass.every((g) => !!bfsPath(maze, maze.start, g, true));
  return { exitOpen: !!exitOpen, sealReachable, glassReachable, solutionLength: exitOpen ? exitOpen.length : 0 };
}
