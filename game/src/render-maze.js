// render-maze.js — draws the daylight hedge garden: emerald walls with leaf
// speckle and sun shadow, cream stone, turquoise slack water, plank
// causeways, coral poppy tolls, the chalkline, the cartographer, the straw
// Warden, the survey kite, and the one gold thing — the Sun Gate.

import { COLOUR, FIELD, TILE } from './config.js';
import { tileHash } from './rng.js';
import { tileAt } from './maze-gen.js';
import { playerTile, tileCenter } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, game) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, COLOUR.skyTop); sky.addColorStop(1, COLOUR.skyBottom);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  // Distant garden hills and drifting mist bands behind the hedge.
  ctx.fillStyle = 'rgba(53,163,92,0.20)';
  ctx.beginPath(); ctx.ellipse(180, 84, 340, 62, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(700, 78, 300, 54, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 290 + game.animTime * 9) % 1450) - 90;
    ctx.beginPath(); ctx.ellipse(x, 34 + i * 9, 92, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = COLOUR.ink;
  ctx.font = '900 37px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HEDGEWRIGHT', 22, 34);
  ctx.font = '700 17px Georgia, serif'; ctx.fillStyle = COLOUR.inkSoft;
  ctx.fillText('a chalk & tide maze', 318, 40);
  ctx.textAlign = 'right'; ctx.fillStyle = COLOUR.ink;
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(game.level.name, FIELD.x + FIELD.width, 30);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = COLOUR.inkSoft;
  ctx.fillText(`par ${game.level.parSeconds}s · gold is always the way out`, FIELD.x + FIELD.width, 56);
  ctx.textAlign = 'left';
}

function drawFloorTile(ctx, game, x, y, px, py, size) {
  const tile = tileAt(game.maze, x, y);
  if (tile === TILE.WATER || tile === TILE.BRIDGE) {
    ctx.fillStyle = (x + y) % 2 ? COLOUR.water : COLOUR.waterDeep;
    ctx.fillRect(px, py, size + 1, size + 1);
    ctx.strokeStyle = 'rgba(217,251,255,0.75)'; ctx.lineWidth = 2;
    const wave = Math.sin(game.animTime * 2.4 + x * 1.3 + y) * size * 0.08;
    ctx.beginPath();
    ctx.moveTo(px + size * 0.14, py + size * 0.36 + wave);
    ctx.quadraticCurveTo(px + size * 0.5, py + size * 0.22 + wave, px + size * 0.86, py + size * 0.36 + wave);
    ctx.stroke();
    if (tile === TILE.BRIDGE) {
      ctx.fillStyle = COLOUR.bridge;
      roundRect(ctx, px + 1, py + size * 0.16, size - 2, size * 0.68, 3); ctx.fill();
      ctx.strokeStyle = COLOUR.bridgeDark; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(px + (size * i) / 4, py + size * 0.18);
        ctx.lineTo(px + (size * i) / 4, py + size * 0.82); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,247,223,0.9)';
      ctx.beginPath(); ctx.moveTo(px + 2, py + size * 0.2); ctx.lineTo(px + size - 2, py + size * 0.2); ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = (x + y) % 2 ? COLOUR.stone : COLOUR.stoneAlt;
  ctx.fillRect(px, py, size + 1, size + 1);
  ctx.strokeStyle = 'rgba(216,198,156,0.55)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  if (tileHash(x, y, 3) > 0.72) { // a hairline crack in the stone
    ctx.strokeStyle = 'rgba(160,138,96,0.6)';
    ctx.beginPath(); ctx.moveTo(px + size * 0.2, py + size * 0.8);
    ctx.lineTo(px + size * 0.48, py + size * 0.52); ctx.lineTo(px + size * 0.78, py + size * 0.62);
    ctx.stroke();
  }
}

function drawHedgeTile(ctx, game, x, y, px, py, size) {
  ctx.fillStyle = 'rgba(20,83,45,0.28)'; // sun shadow thrown south-east
  roundRect(ctx, px + 3, py + 5, size, size, 7); ctx.fill();
  const body = ctx.createLinearGradient(px, py, px, py + size);
  body.addColorStop(0, COLOUR.hedgeLight); body.addColorStop(0.35, COLOUR.hedge);
  body.addColorStop(1, COLOUR.hedgeDark);
  ctx.fillStyle = body;
  roundRect(ctx, px + 0.5, py + 0.5, size - 1, size - 1, 7); ctx.fill();
  for (let i = 0; i < 7; i++) { // deterministic leaf speckle
    const lx = px + 3 + tileHash(x, y, i * 2) * (size - 6);
    const ly = py + 3 + tileHash(x, y, i * 2 + 1) * (size - 6);
    ctx.fillStyle = i % 3 ? 'rgba(126,212,146,0.75)' : 'rgba(16,94,46,0.8)';
    ctx.beginPath(); ctx.ellipse(lx, ly, 3.1, 1.8, tileHash(x, y, i + 20) * 3, 0, Math.PI * 2); ctx.fill();
  }
  if (tileHash(x, y, 41) > 0.9) { // one coral poppy nodding on the hedge top
    ctx.fillStyle = COLOUR.poppy;
    ctx.beginPath(); ctx.arc(px + size * 0.7, py + size * 0.3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(px + size * 0.7, py + size * 0.3, 1.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSunGate(ctx, game, px, py, size) {
  const cx = px + size / 2, base = py + size;
  const pulse = 0.75 + Math.sin(game.animTime * 3) * 0.25;
  const beam = ctx.createLinearGradient(cx, 0, cx, base);
  beam.addColorStop(0, 'rgba(255,200,40,0)');
  beam.addColorStop(1, `rgba(255,180,0,${0.34 * pulse})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.16, 70); ctx.lineTo(cx + size * 0.16, 70);
  ctx.lineTo(cx + size * 0.85, base); ctx.lineTo(cx - size * 0.85, base);
  ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(cx, py + size * 0.45, 2, cx, py + size * 0.45, size * 1.5);
  glow.addColorStop(0, `rgba(255,214,90,${0.75 * pulse})`); glow.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - size * 1.5, py - size, size * 3, size * 2.6);
  ctx.strokeStyle = COLOUR.goldDeep; ctx.lineWidth = Math.max(4, size * 0.17); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, base - size * 0.08, size * 0.42, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = COLOUR.gold;
  ctx.beginPath(); ctx.arc(cx, base - size * 0.08, size * 0.34, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = COLOUR.goldLight;
  ctx.beginPath(); ctx.arc(cx, py + size * 0.1, size * 0.15, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) { // sun rays on the keystone
    const a = (i / 8) * Math.PI * 2 + game.animTime * 0.25;
    ctx.strokeStyle = COLOUR.gold; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.19, py + size * 0.1 + Math.sin(a) * size * 0.19);
    ctx.lineTo(cx + Math.cos(a) * size * 0.27, py + size * 0.1 + Math.sin(a) * size * 0.27);
    ctx.stroke();
  }
  ctx.fillStyle = COLOUR.gold; roundRect(ctx, cx - 38, py + size * 0.98, 76, 18, 9); ctx.fill();
  ctx.fillStyle = COLOUR.ink; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SUN GATE', cx, py + size * 0.98 + 9); ctx.textAlign = 'left';
}

function drawSealedGate(ctx, game, px, py, size) {
  const cx = px + size / 2;
  ctx.fillStyle = '#8d8574';
  roundRect(ctx, px + 1, py + size * 0.08, size * 0.2, size * 0.92, 3); ctx.fill();
  roundRect(ctx, px + size * 0.79, py + size * 0.08, size * 0.2, size * 0.92, 3); ctx.fill();
  if (!game.gateOpen) {
    ctx.strokeStyle = '#4b463c'; ctx.lineWidth = Math.max(3, size * 0.1);
    for (let i = 0; i < 4; i++) {
      const bx = px + size * (0.3 + i * 0.14);
      ctx.beginPath(); ctx.moveTo(bx, py + size * 0.14); ctx.lineTo(bx, py + size * 0.96); ctx.stroke();
    }
    ctx.fillStyle = COLOUR.parchment; // the empty seal socket
    ctx.beginPath(); ctx.arc(cx, py + size * 0.48, size * 0.21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLOUR.poppyDark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = COLOUR.poppyDark; ctx.font = `900 ${Math.round(size * 0.3)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.fillText('✕', cx, py + size * 0.5); ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = 'rgba(255,247,223,0.85)';
    ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OPEN', cx, py + size * 0.5); ctx.textAlign = 'left';
  }
}

function drawPickupsAndMarks(ctx, game) {
  const size = game.tileSize;
  for (const i of game.trail) { // the faint chalkline of where you have walked
    const x = i % game.maze.width, y = Math.floor(i / game.maze.width);
    const c = tileCenter(game, x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = COLOUR.chalk; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(23,53,43,0.45)'; ctx.shadowBlur = 2;
  for (const i of game.chalk) { // bold chalk X — the hero mark, readable small
    const x = i % game.maze.width, y = Math.floor(i / game.maze.width);
    const c = tileCenter(game, x, y), r = size * 0.3;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (game.clickPath.length) { // ghost route dots for a clicked destination
    ctx.fillStyle = 'rgba(15,118,110,0.8)';
    for (const p of game.clickPath) {
      const c = tileCenter(game, p.x, p.y);
      ctx.beginPath(); ctx.arc(c.x, c.y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const glass of game.maze.tideglass) {
    if (glass.taken) continue;
    const c = tileCenter(game, glass.x, glass.y);
    const bob = Math.sin(game.animTime * 3 + glass.x) * 2;
    ctx.fillStyle = '#12c2d4'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - size * 0.3 + bob); ctx.lineTo(c.x + size * 0.2, c.y + bob);
    ctx.lineTo(c.x, c.y + size * 0.3 + bob); ctx.lineTo(c.x - size * 0.2, c.y + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (game.maze.seal && !game.sealTaken) {
    const c = tileCenter(game, game.maze.seal.x, game.maze.seal.y);
    const pulse = 1 + Math.sin(game.animTime * 4) * 0.12;
    ctx.fillStyle = COLOUR.parchment; ctx.strokeStyle = COLOUR.poppyDark; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(c.x, c.y, size * 0.3 * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLOUR.poppyDark; ctx.font = `900 ${Math.round(size * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.fillText('§', c.x, c.y + 1); ctx.textAlign = 'left';
    ctx.fillStyle = COLOUR.ink; ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('GATE SEAL', c.x, game.maze.seal.y <= 1 ? c.y + size * 0.62 : c.y - size * 0.48); ctx.textAlign = 'left';
  }
}

function drawPoppyToll(ctx, game, px, py, size, sprung) {
  ctx.strokeStyle = COLOUR.thorn; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x0 = px + size * (0.16 + i * 0.22);
    ctx.beginPath(); ctx.moveTo(x0, py + size * 0.92);
    ctx.quadraticCurveTo(x0 + size * 0.16, py + size * 0.5, x0 - size * 0.04, py + size * 0.24);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const cx = px + size * (0.28 + i * 0.24), cy = py + size * (0.3 + (i % 2) * 0.22);
    ctx.fillStyle = sprung ? '#d98a80' : COLOUR.poppy;
    for (let petal = 0; petal < 5; petal++) {
      const a = (petal / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5, 4.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#3f2d12';
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawCartographer(ctx, game) {
  const { x, y } = game.player, size = game.tileSize;
  const bob = game.moving ? Math.abs(Math.sin(game.walkPhase)) * 2.4 : Math.sin(game.animTime * 2) * 0.8;
  const blink = game.invulnerable > 0 && Math.floor(game.animTime * 10) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = blink ? 0.45 : 1;
  ctx.fillStyle = 'rgba(23,53,43,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + size * 0.4, size * 0.32, size * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  const legSwing = game.moving ? Math.sin(game.walkPhase) * size * 0.16 : 0;
  ctx.strokeStyle = '#5b4326'; ctx.lineWidth = size * 0.13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - size * 0.1, y + size * 0.16 - bob);
  ctx.lineTo(x - size * 0.1 + legSwing, y + size * 0.42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + size * 0.1, y + size * 0.16 - bob);
  ctx.lineTo(x + size * 0.1 - legSwing, y + size * 0.42); ctx.stroke();
  ctx.fillStyle = COLOUR.coat; // teal surveyor's coat
  ctx.beginPath();
  ctx.moveTo(x - size * 0.27, y + size * 0.24 - bob);
  ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.28 - bob, x, y - size * 0.3 - bob);
  ctx.quadraticCurveTo(x + size * 0.3, y - size * 0.28 - bob, x + size * 0.27, y + size * 0.24 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a30'; // satchel
  roundRect(ctx, x - game.facing * size * 0.34, y - size * 0.02 - bob, size * 0.24, size * 0.26, 3); ctx.fill();
  ctx.fillStyle = '#fff7df'; // rolled survey scroll across the back
  ctx.save(); ctx.translate(x, y - size * 0.18 - bob); ctx.rotate(-0.6 * game.facing);
  roundRect(ctx, -size * 0.3, -size * 0.07, size * 0.6, size * 0.14, size * 0.07); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2c79b'; // head
  ctx.beginPath(); ctx.arc(x, y - size * 0.42 - bob, size * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9d8a6'; // wide surveyor's hat
  ctx.beginPath(); ctx.ellipse(x, y - size * 0.52 - bob, size * 0.34, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - size * 0.52 - bob, size * 0.19, Math.PI, 0); ctx.fill();
  ctx.fillStyle = COLOUR.coral; ctx.fillRect(x - size * 0.19, y - size * 0.56 - bob, size * 0.38, size * 0.07);
  // Compass held out toward the way onward.
  const handX = x + game.facing * size * 0.36, handY = y - size * 0.08 - bob;
  ctx.strokeStyle = COLOUR.coat; ctx.lineWidth = size * 0.11;
  ctx.beginPath(); ctx.moveTo(x + game.facing * size * 0.18, y - size * 0.16 - bob); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.fillStyle = '#c9973f'; ctx.beginPath(); ctx.arc(handX, handY, size * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7df'; ctx.beginPath(); ctx.arc(handX, handY, size * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLOUR.poppyDark;
  ctx.beginPath(); ctx.moveTo(handX, handY - size * 0.07); ctx.lineTo(handX + size * 0.03, handY);
  ctx.lineTo(handX - size * 0.03, handY); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawWarden(ctx, game) {
  const warden = game.warden;
  if (!warden) return;
  const size = game.tileSize, { x, y } = warden;
  const sway = Math.sin(game.animTime * 2.2) * 0.06;
  ctx.strokeStyle = warden.alert > 0 ? 'rgba(255,90,78,0.95)' : 'rgba(255,90,78,0.45)';
  ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.arc(x, y, size * 0.95, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(23,53,43,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + size * 0.46, size * 0.34, size * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = size * 0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -size * 0.5); ctx.lineTo(0, size * 0.46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-size * 0.44, -size * 0.22); ctx.lineTo(size * 0.44, -size * 0.3); ctx.stroke();
  ctx.fillStyle = '#c95d43'; // patched coral coat
  ctx.beginPath();
  ctx.moveTo(-size * 0.26, size * 0.3); ctx.lineTo(-size * 0.2, -size * 0.3);
  ctx.lineTo(size * 0.2, -size * 0.3); ctx.lineTo(size * 0.26, size * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9d8a6'; ctx.fillRect(-size * 0.14, -size * 0.05, size * 0.16, size * 0.16);
  ctx.strokeStyle = '#e9d8a6'; ctx.lineWidth = 2.4; // straw hands
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(side * size * 0.44, -size * 0.26);
      ctx.lineTo(side * size * 0.56, -size * 0.26 + i * size * 0.09); ctx.stroke();
    }
  }
  ctx.fillStyle = '#f2d492'; // sack head
  ctx.beginPath(); ctx.arc(0, -size * 0.46, size * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f2d12';
  ctx.beginPath(); ctx.arc(-size * 0.07, -size * 0.48, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(size * 0.07, -size * 0.48, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3f2d12'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -size * 0.4, size * 0.09, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#d9b45b'; // straw hat with a perched bird
  ctx.beginPath(); ctx.ellipse(0, -size * 0.62, size * 0.36, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -size * 0.62, size * 0.2, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#17352b';
  ctx.beginPath(); ctx.ellipse(size * 0.24, -size * 0.72, size * 0.1, size * 0.07, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(size * 0.32, -size * 0.78, size * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLOUR.poppyDark; ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(warden.alert > 0 ? 'WARDEN — HE SAW THE KITE!' : 'THE WARDEN', x, y - size * 0.95);
  ctx.textAlign = 'left';
}

function drawKite(ctx, game) {
  if (game.kiteTimer <= 0) return;
  const here = playerTile(game);
  const radiusPx = 8.5 * game.tileSize;
  ctx.strokeStyle = 'rgba(255,90,78,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.arc(game.player.x, game.player.y, radiusPx, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const kiteDir = game.player.x > 560 ? -1 : 1;
  const kiteX = game.player.x + kiteDir * 150 + Math.sin(game.animTime * 2) * 14;
  const kiteY = Math.max(46, game.player.y - 190 + Math.cos(game.animTime * 2.6) * 10);
  ctx.strokeStyle = 'rgba(23,53,43,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(game.player.x, game.player.y - 8);
  ctx.quadraticCurveTo(game.player.x + kiteDir * 70, game.player.y - 90, kiteX, kiteY + 26); ctx.stroke();
  ctx.save(); ctx.translate(kiteX, kiteY); ctx.rotate(Math.sin(game.animTime * 2) * 0.16);
  ctx.fillStyle = COLOUR.coral;
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 34); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7df';
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COLOUR.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 34); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.stroke();
  ctx.restore();
  void here;
}

export function drawMaze(ctx, game) {
  const size = game.tileSize;
  ctx.save();
  ctx.fillStyle = 'rgba(23,53,43,0.18)';
  roundRect(ctx, game.originX - 6, game.originY - 4, size * game.maze.width + 14, size * game.maze.height + 14, 14);
  ctx.fill();
  for (let y = 0; y < game.maze.height; y++) {
    for (let x = 0; x < game.maze.width; x++) {
      const px = game.originX + x * size, py = game.originY + y * size;
      const tile = tileAt(game.maze, x, y);
      if (tile === TILE.WALL) drawHedgeTile(ctx, game, x, y, px, py, size);
      else drawFloorTile(ctx, game, x, y, px, py, size);
      if (tile === TILE.THORN) {
        drawPoppyToll(ctx, game, px, py, size, game.sprungThorns.has(y * game.maze.width + x));
      }
    }
  }
  // Gates draw in a second pass so their labels sit above the hedge row below.
  for (let y = 0; y < game.maze.height; y++) {
    for (let x = 0; x < game.maze.width; x++) {
      const tile = tileAt(game.maze, x, y);
      if (tile === TILE.GATE) drawSealedGate(ctx, game, game.originX + x * size, game.originY + y * size, size);
      if (tile === TILE.EXIT) drawSunGate(ctx, game, game.originX + x * size, game.originY + y * size, size);
    }
  }
  // Start flag: where the survey began.
  const start = tileCenter(game, game.maze.start.x, game.maze.start.y);
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(start.x - size * 0.28, start.y + size * 0.36);
  ctx.lineTo(start.x - size * 0.28, start.y - size * 0.4); ctx.stroke();
  ctx.fillStyle = COLOUR.teal;
  ctx.beginPath(); ctx.moveTo(start.x - size * 0.28, start.y - size * 0.4);
  ctx.lineTo(start.x + size * 0.06, start.y - size * 0.28);
  ctx.lineTo(start.x - size * 0.28, start.y - size * 0.16); ctx.closePath(); ctx.fill();

  drawPickupsAndMarks(ctx, game);
  drawWarden(ctx, game);
  drawCartographer(ctx, game);
  drawKite(ctx, game);

  if (game.level.shade) { // dusk shade, not black fog: the maze stays readable
    const radius = size * 5.2;
    const shade = ctx.createRadialGradient(game.player.x, game.player.y, radius * 0.45,
      game.player.x, game.player.y, radius * 1.65);
    shade.addColorStop(0, 'rgba(24,48,92,0)');
    shade.addColorStop(1, COLOUR.shade);
    ctx.fillStyle = shade;
    ctx.fillRect(game.originX, game.originY, size * game.maze.width, size * game.maze.height);
    ctx.strokeStyle = 'rgba(255,224,138,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.arc(game.player.x, game.player.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (game.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255,90,78,${game.hurtFlash * 0.35})`;
    ctx.fillRect(game.originX, game.originY, size * game.maze.width, size * game.maze.height);
  }
  ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const floater of game.penaltyFloaters) {
    ctx.fillStyle = COLOUR.poppyDark;
    ctx.fillText(floater.text, floater.x, floater.y - (1.6 - floater.life) * 26);
  }
  ctx.textAlign = 'left';
  ctx.restore();
}
