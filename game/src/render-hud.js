// render-hud.js — the parchment Survey panel: the map that inks itself as
// you walk, the big clock, the counted steps, hearts, seal, kites and wind,
// plus the decision strip and the title / level-clear / victory overlays.
// The finish is shown, totals and rank included — a run must look finished.

import { COLOUR, PANEL, STRIP, TILE, TUNING } from './config.js';
import { TOTAL_PAR_SECONDS } from './levels.js';
import { tileIndex } from './maze-gen.js';
import { formatTime, playerTile } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function compassWord(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'east' : 'west';
  return dy > 0 ? 'south' : 'north';
}

// The diegetic decision strip: what the hedge is asking you to decide now.
export function decisionText(game) {
  if (game.messageTimer > 0 && game.message) return game.message;
  const here = playerTile(game);
  if (game.maze.gate && !game.gateOpen && game.maze.seal && !game.sealTaken) {
    const seal = game.maze.seal;
    return `SEALED GATE — the gate seal glints ${compassWord(seal.x - here.x, seal.y - here.y)} · F flies a kite survey · C chalks a turn`;
  }
  if (game.warden) {
    const dist = Math.hypot(game.player.x - game.warden.x, game.player.y - game.warden.y) / game.tileSize;
    if (dist < 5) return "THE WARDEN'S ROUND IS CLOSE — break his line or spend your wind (Shift)";
  }
  if (game.level.waterChannels > 0) {
    return 'SLACK WATER SLOWS YOU — causeways are fast, tideglass hides in the wet dead ends';
  }
  return 'FOLLOW THE GOLD BEAM — chalk dead ends with C so the hedge cannot fool you twice';
}

function drawSurveyMap(ctx, game, x, y, width) {
  const maze = game.maze;
  const cell = Math.floor(Math.min(width / maze.width, 252 / maze.height));
  const mapW = cell * maze.width, mapH = cell * maze.height;
  const ox = x + Math.floor((width - mapW) / 2), oy = y;
  ctx.fillStyle = '#e8d9ae';
  roundRect(ctx, ox - 6, oy - 6, mapW + 12, mapH + 12, 8); ctx.fill();
  ctx.fillStyle = COLOUR.surveyPaper; ctx.fillRect(ox, oy, mapW, mapH);
  for (let ty = 0; ty < maze.height; ty++) {
    for (let tx = 0; tx < maze.width; tx++) {
      const i = tileIndex(maze, tx, ty);
      if (!game.explored.has(i)) { // un-inked parchment, clearly darker than inked paths
        ctx.fillStyle = (tx + ty) % 2 ? '#c9ab6d' : '#d3ba82';
        ctx.fillRect(ox + tx * cell, oy + ty * cell, cell, cell);
        continue;
      }
      const tile = maze.tiles[i];
      ctx.fillStyle = tile === TILE.WALL ? COLOUR.surveyWall
        : tile === TILE.WATER ? COLOUR.water
        : tile === TILE.BRIDGE ? COLOUR.bridge
        : tile === TILE.THORN ? COLOUR.poppy
        : '#fffbe9';
      if (tile === TILE.WALL) ctx.fillRect(ox + tx * cell + 1, oy + ty * cell + 1, cell - 2, cell - 2);
      else ctx.fillRect(ox + tx * cell, oy + ty * cell, cell, cell);
    }
  }
  ctx.strokeStyle = 'rgba(23,53,43,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(ox + 0.5, oy + 0.5, mapW - 1, mapH - 1);
  // Chalk crosses copy onto the Survey — your marks survive every setback.
  ctx.strokeStyle = '#17352b'; ctx.lineWidth = 2;
  for (const i of game.chalk) {
    const tx = i % maze.width, ty = Math.floor(i / maze.width);
    const cx = ox + (tx + 0.5) * cell, cy = oy + (ty + 0.5) * cell, r = cell * 0.34;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke();
  }
  if (maze.seal && !game.sealTaken && game.explored.has(tileIndex(maze, maze.seal.x, maze.seal.y))) {
    ctx.fillStyle = COLOUR.poppyDark; ctx.font = `900 ${cell + 4}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillText('§', ox + (maze.seal.x + 0.5) * cell, oy + (maze.seal.y + 0.5) * cell + 1);
    ctx.textAlign = 'left';
  }
  // The way out is always marked in gold, explored or not.
  const ex = ox + (maze.exit.x + 0.5) * cell, ey = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = COLOUR.gold; ctx.strokeStyle = COLOUR.goldDeep; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLOUR.ink; ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EXIT', ex, ey - cell * 0.95); ctx.textAlign = 'left';
  const here = playerTile(game);
  ctx.fillStyle = COLOUR.coral; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ox + (here.x + 0.5) * cell, oy + (here.y + 0.5) * cell, cell * 0.52, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  const exploredPct = Math.round((game.explored.size / (maze.width * maze.height)) * 100);
  return { mapBottom: oy + mapH + 8, exploredPct };
}

export function drawPanel(ctx, game) {
  const { x, y, width, height } = PANEL;
  ctx.save();
  ctx.fillStyle = 'rgba(23,53,43,0.2)';
  roundRect(ctx, x + 5, y + 7, width, height, 16); ctx.fill();
  ctx.fillStyle = COLOUR.parchment;
  roundRect(ctx, x, y, width, height, 16); ctx.fill();
  ctx.strokeStyle = COLOUR.parchmentEdge; ctx.lineWidth = 3; ctx.stroke();

  ctx.fillStyle = COLOUR.ink; ctx.textBaseline = 'middle';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText('THE SURVEY', x + 22, y + 30);
  ctx.font = '600 14px system-ui, sans-serif'; ctx.fillStyle = COLOUR.inkSoft;
  ctx.fillText('inked as you walk', x + 158, y + 32);

  const { mapBottom, exploredPct } = drawSurveyMap(ctx, game, x + 20, y + 52, width - 40);

  let cursor = mapBottom + 14;
  ctx.fillStyle = COLOUR.inkSoft; ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`SURVEY INKED ${exploredPct}%`, x + 22, cursor);
  ctx.fillStyle = '#e8d9ae'; roundRect(ctx, x + 170, cursor - 7, width - 192, 13, 6); ctx.fill();
  ctx.fillStyle = COLOUR.teal;
  roundRect(ctx, x + 170, cursor - 7, Math.max(10, (width - 192) * exploredPct / 100), 13, 6); ctx.fill();
  cursor += 30;

  // The clock is the largest number on the panel: timed and counted, always.
  ctx.fillStyle = COLOUR.ink; ctx.font = '900 52px Georgia, serif';
  ctx.fillText(formatTime(game.time), x + 20, cursor + 22);
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = COLOUR.inkSoft;
  ctx.fillText(`this survey ${formatTime(game.levelTime)}`, x + 196, cursor + 8);
  ctx.fillText(`par ${game.level.parSeconds}s · total par ${TOTAL_PAR_SECONDS}s`, x + 196, cursor + 32);
  cursor += 66;

  ctx.font = '900 25px Georgia, serif'; ctx.fillStyle = COLOUR.ink;
  ctx.fillText(`${game.steps} steps`, x + 20, cursor);
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = COLOUR.inkSoft;
  ctx.fillText(`survey ${game.levelIndex + 1} of 3`, x + 196, cursor + 2);
  cursor += 36;

  ctx.font = '900 20px system-ui, sans-serif';
  let hearts = '';
  for (let i = 0; i < TUNING.heartsPerLevel; i++) hearts += i < game.hearts ? '♥ ' : '♡ ';
  ctx.fillStyle = COLOUR.poppyDark; ctx.fillText(hearts.trim(), x + 20, cursor);
  ctx.fillStyle = COLOUR.ink; ctx.font = '800 17px system-ui, sans-serif';
  const sealText = game.level.gate ? (game.sealTaken ? '§ seal: OPEN' : '§ seal: find it') : '§ no gate here';
  ctx.fillText(sealText, x + 118, cursor);
  ctx.fillStyle = '#0e8fa8';
  ctx.fillText(`◆ ${game.tideglassFound}/${game.tideglassTotal}`, x + 268, cursor);
  cursor += 34;

  ctx.fillStyle = COLOUR.ink; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`kite surveys × ${game.kitesLeft}  (F)`, x + 20, cursor);
  ctx.fillStyle = COLOUR.inkSoft; ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('WIND', x + 196, cursor);
  ctx.fillStyle = '#e8d9ae'; roundRect(ctx, x + 244, cursor - 7, width - 266, 13, 6); ctx.fill();
  ctx.fillStyle = game.wind > 25 ? COLOUR.teal : COLOUR.coral;
  roundRect(ctx, x + 244, cursor - 7, Math.max(8, (width - 266) * game.wind / TUNING.windMax), 13, 6); ctx.fill();
  cursor += 40;

  ctx.strokeStyle = COLOUR.parchmentEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 20, cursor - 12); ctx.lineTo(x + width - 20, cursor - 12); ctx.stroke();
  ctx.fillStyle = COLOUR.ink; ctx.font = '800 15px system-ui, sans-serif';
  const controls = [
    'WASD / arrows — walk     Shift — scramble',
    'Click — walk there       C / right-click — chalk',
    'F — kite survey          R — restart    M — mute',
  ];
  for (const line of controls) { ctx.fillText(line, x + 20, cursor); cursor += 24; }
  cursor += 8;
  ctx.strokeStyle = COLOUR.parchmentEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 20, cursor - 12); ctx.lineTo(x + width - 20, cursor - 12); ctx.stroke();
  ctx.font = '900 15px Georgia, serif'; ctx.fillStyle = COLOUR.ink;
  ctx.fillText('FIELD NOTES', x + 20, cursor); cursor += 25;
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = COLOUR.inkSoft;
  const notes = [
    '§ gate seal opens the sealed gate',
    '◆ tideglass pays score — wet dead ends hide it',
    'coral poppies toll +5s and a heart',
    'gold is always the Sun Gate, the way out',
  ];
  for (const line of notes) { ctx.fillText(line, x + 20, cursor); cursor += 22; }
  ctx.restore();
}

export function drawDecisionStrip(ctx, game) {
  ctx.save();
  ctx.fillStyle = COLOUR.ink;
  roundRect(ctx, STRIP.x, STRIP.y, STRIP.width, STRIP.height, 9); ctx.fill();
  ctx.fillStyle = COLOUR.gold;
  ctx.beginPath(); ctx.arc(STRIP.x + 20, STRIP.y + STRIP.height / 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7df'; ctx.font = '800 16.5px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(decisionText(game), STRIP.x + 38, STRIP.y + STRIP.height / 2 + 1);
  ctx.restore();
}

function overlayCard(ctx, title, lines, footer) {
  ctx.save();
  ctx.fillStyle = 'rgba(23,53,43,0.45)'; ctx.fillRect(0, 0, 1280, 720);
  const w = 640, h = 136 + lines.length * 34, x = (880 - w) / 2 + 8, y = (720 - h) / 2;
  ctx.fillStyle = COLOUR.parchment; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = COLOUR.gold; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = COLOUR.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText(title, x + w / 2, y + 46);
  ctx.font = '700 20px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 96 + i * 34));
  ctx.fillStyle = COLOUR.teal; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(footer, x + w / 2, y + h - 30);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawOverlays(ctx, game) {
  if (game.phase === 'title') {
    overlayCard(ctx, 'HEDGEWRIGHT', [
      'A chalk & tide maze in three surveys.',
      'Walk the hedge, ink the Survey, chalk your turns,',
      'spend kites wisely — and follow the gold beam home.',
      'Wrong turns cost: poppies toll, slack water slows,',
      "and the Warden walks the fastest line.",
    ], 'ENTER or CLICK — begin the first survey');
  } else if (game.phase === 'level-clear') {
    const done = game.levelResults[game.levelResults.length - 1];
    overlayCard(ctx, 'SURVEY INKED ✓', [
      `${done.name} — ${formatTime(done.seconds)} · ${done.steps} steps · par ${done.parSeconds}s`,
      `Running total ${formatTime(game.time)} · ${game.steps} steps · ◆ ${game.tideglassFound}/${game.tideglassTotal}`,
      'The next hedge is already listening.',
    ], 'ENTER — next survey');
  } else if (game.phase === 'victory') {
    // Petal confetti behind the card: the finish lands, then the totals.
    ctx.save();
    for (const petal of game.petals) {
      const px = (petal.x + game.animTime * petal.drift) % 1280;
      const py = (petal.y + game.animTime * 34) % 720;
      ctx.fillStyle = petal.spin % 2 > 1 ? COLOUR.poppy : COLOUR.goldLight;
      ctx.beginPath(); ctx.ellipse(px, py, 7, 4, petal.spin + game.animTime, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    const rows = game.levelResults.map((r) =>
      `${r.name}: ${formatTime(r.seconds)} · ${r.steps} steps (par ${r.parSeconds}s)`);
    overlayCard(ctx, '☀ THE SUN GATE OPENS ☀', [
      ...rows,
      `TOTAL ${formatTime(game.time)} · ${game.steps} steps · ◆ ${game.tideglassFound}/${game.tideglassTotal} tideglass`,
      `SCORE ${game.finalScore} — ${game.finalRank}`,
    ], 'ENTER — survey the hedge again');
  }
}
