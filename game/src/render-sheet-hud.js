// Rendering: the sheet from above, house, stones, brush trail, sweepers,
// and a scoreboard HUD that always shows end, hammer, score and stones left.

import { SHEET, RINKS, SKIPS, CALLED_SHOTS, END_CHOICES, weightNameFor } from './rinks-skips-calls.js';
import { countEnd, stonesLeft, isHammerStone } from './match-rules.js';
import { distanceToButton } from './stone-physics.js';

export const VIEW = { w: 1280, h: 720, sheetX: 28, sheetY: 116, sheetW: 976, sheetH: 480 };
export const TEAM_COLOURS = { you: '#e2483d', rival: '#0e7c86' };

export function toPx(x, y) {
  return {
    px: VIEW.sheetX + (x / SHEET.length) * VIEW.sheetW,
    py: VIEW.sheetY + VIEW.sheetH / 2 + (y / SHEET.halfWidth) * (VIEW.sheetH / 2),
  };
}
export function pxScale() { return VIEW.sheetW / SHEET.length; }

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function drawArena(ctx, state) {
  const rink = state.match.rink;
  ctx.fillStyle = '#101c26'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Arena boards and crowd band above the sheet.
  ctx.fillStyle = rink.board; ctx.fillRect(0, 104, VIEW.w, 12);
  ctx.fillStyle = rink.board; ctx.fillRect(0, 596, VIEW.w, 10);
  const rng = seeded(42);
  for (let i = 0; i < 260; i++) {
    const x = rng() * VIEW.w, y = 100 + rng() * 8;
    ctx.fillStyle = ['#d8b25c', '#c96f4a', '#7fa6b8', '#e8e0cc'][i % 4];
    ctx.globalAlpha = 0.5; ctx.fillRect(x, y, 3, 3); ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'right';
  ctx.textAlign = 'left';
}

export function drawSheet(ctx, state) {
  const rink = state.match.rink;
  const { sheetX: x, sheetY: y, sheetW: w, sheetH: h } = VIEW;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, rink.ice); grad.addColorStop(0.55, '#f4fafc');
  grad.addColorStop(1, rink.iceDeep);
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  // Pebble: thousands of deterministic specks, the texture stones ride on.
  const rng = seeded(rink.pebble);
  ctx.fillStyle = 'rgba(120,160,180,0.20)';
  for (let i = 0; i < rink.pebble; i++) {
    ctx.fillRect(x + rng() * w, y + rng() * h, 2, 2);
  }
  // Worn lanes where a thousand draws have polished the pebble flat.
  for (const laneY of [-3.2, 0, 3.2]) {
    const a = toPx(SHEET.hogX, laneY), b = toPx(SHEET.teeX + 4, laneY);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(23,56,74,0.55)'; ctx.font = '900 13px Georgia, serif';
  ctx.fillText('GLASSHOUSE END · CALL THE SHOT · SWEEP THE CURL · STEAL THE END ·', x + 18, y + 20);
  ctx.fillText('FREE-GUARD ZONE · HAMMER LAST · BLANK ENDS KEEP HAMMER · THE MEASURE DECIDES ·', x + 18, y + h - 12);
  const line = (wx, colour, width, dash = []) => {
    const a = toPx(wx, -SHEET.halfWidth), b = toPx(wx, SHEET.halfWidth);
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
    ctx.setLineDash([]);
  };
  // Centre line, hog line, tee line, back line.
  const c1 = toPx(0, 0), c2 = toPx(SHEET.length, 0);
  ctx.strokeStyle = rink.line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(c1.px, c1.py); ctx.lineTo(c2.px, c2.py); ctx.stroke();
  line(SHEET.hogX, '#c0392b', 5);
  line(SHEET.teeX, rink.line, 2);
  line(SHEET.backX, rink.line, 3);
  ctx.fillStyle = '#8a3b32'; ctx.font = '700 12px Georgia, serif';
  const hog = toPx(SHEET.hogX, -SHEET.halfWidth + 0.6);
  ctx.fillText('HOG LINE', hog.px - 78, hog.py + 38);
  const back = toPx(SHEET.backX, SHEET.halfWidth - 0.6);
  ctx.fillText('BACK LINE', back.px - 30, back.py + 4);
  // Free-guard zone shading.
  const gz1 = toPx(SHEET.hogX, -SHEET.halfWidth), gz2 = toPx(SHEET.teeX - SHEET.rings[0], SHEET.halfWidth);
  ctx.fillStyle = 'rgba(226,72,61,0.05)';
  ctx.fillRect(gz1.px, gz1.py, gz2.px - gz1.px, gz2.py - gz1.py);
  ctx.fillStyle = 'rgba(138,59,50,0.75)'; ctx.font = '700 11px Georgia, serif';
  ctx.fillText('FREE-GUARD ZONE', gz1.px + 10, gz2.py - 34);
  const emblem = toPx(13, 0);
  ctx.beginPath(); ctx.arc(emblem.px, emblem.py, 74, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(36,86,166,0.20)'; ctx.lineWidth = 10; ctx.stroke();
  ctx.beginPath(); ctx.arc(emblem.px, emblem.py, 44, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(192,57,43,0.18)'; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = 'rgba(23,56,74,0.30)'; ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.fillText('GLASSHOUSE', emblem.px, emblem.py - 2);
  ctx.font = '700 12px Georgia, serif'; ctx.fillText('EST. 1897', emblem.px, emblem.py + 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(23,56,74,0.45)'; ctx.font = '700 11px Georgia, serif';
  for (const [wx, label] of [[30, '30'], [38, '38 · GUARD LINE'], [46, '46']]) {
    const mp = toPx(wx, -SHEET.halfWidth + 0.7);
    ctx.fillText(label, mp.px - 8, mp.py + 4);
    const tick = toPx(wx, -SHEET.halfWidth);
    ctx.strokeStyle = 'rgba(127,178,196,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tick.px, tick.py); ctx.lineTo(tick.px, tick.py + 16); ctx.stroke();
  }
  drawHouse(ctx, state);
  drawHack(ctx);
}

export function drawHouse(ctx, state) {
  const centre = toPx(SHEET.teeX, 0);
  const scale = pxScale();
  const ringColours = ['#2456a6', '#f7f3e8', '#c0392b', '#f7f3e8'];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(centre.px, centre.py, r * scale, 0, Math.PI * 2);
    ctx.fillStyle = ringColours[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,60,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(centre.px, centre.py, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#17384a'; ctx.fill();
  ctx.fillStyle = 'rgba(23,56,74,0.8)'; ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE HOUSE · BUTTON', centre.px, centre.py - SHEET.rings[0] * scale - 8);
  ctx.textAlign = 'left';
  // Counting stones get a gold halo so the score reads at a glance.
  const counting = countEnd(state.match.stones).counting;
  for (const stone of counting) {
    const p = toPx(stone.x, stone.y);
    ctx.beginPath(); ctx.arc(p.px, p.py, SHEET.stoneR * scale + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#e9b949'; ctx.lineWidth = 3.5; ctx.stroke();
  }
}

function drawHack(ctx) {
  const p = toPx(SHEET.hackX, 0);
  ctx.fillStyle = '#3a4a56';
  ctx.fillRect(p.px - 16, p.py - 26, 10, 52);
  ctx.fillStyle = '#5a6d7a'; ctx.fillRect(p.px - 16, p.py - 26, 10, 7);
  ctx.fillStyle = 'rgba(23,56,74,0.8)'; ctx.font = '700 11px Georgia, serif';
  ctx.fillText('HACK', p.px - 18, p.py + 44);
}

export function drawStone(ctx, stone, state) {
  if (!stone.live) return;
  const p = toPx(stone.x, stone.y);
  const r = SHEET.stoneR * pxScale() * 1.12;
  const colour = stone.team === 'you' ? TEAM_COLOURS.you : state.match.skip.colour;
  ctx.beginPath(); ctx.ellipse(p.px + 3, p.py + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,40,60,0.28)'; ctx.fill();
  const grad = ctx.createRadialGradient(p.px - r * 0.35, p.py - r * 0.4, r * 0.2, p.px, p.py, r);
  grad.addColorStop(0, '#fdfdf8'); grad.addColorStop(0.55, '#cfd6d4'); grad.addColorStop(1, '#8d9a9c');
  ctx.beginPath(); ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(30,50,60,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Coloured band and handle, rotating with the stone's turn.
  ctx.beginPath(); ctx.arc(p.px, p.py, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = colour; ctx.lineWidth = r * 0.34; ctx.stroke();
  ctx.save(); ctx.translate(p.px, p.py); ctx.rotate(stone.angle);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(-r * 0.55, -r * 0.16, r * 1.1, r * 0.32, r * 0.16); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#f7f3e8'; ctx.fill();
  ctx.restore();
}

export function drawBrushTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    const a = toPx(trail[i - 1].x, trail[i - 1].y);
    const b = toPx(trail[i].x, trail[i].y);
    const swept = trail[i].swept;
    ctx.strokeStyle = swept ? 'rgba(255,255,255,0.85)' : 'rgba(140,180,200,0.45)';
    ctx.lineWidth = swept ? 13 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
    if (swept) { // brush strokes across the polished lane
      ctx.strokeStyle = 'rgba(90,140,170,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.px - 7, b.py - 8); ctx.lineTo(b.px + 7, b.py + 8); ctx.stroke();
    }
  }
}

export function drawSweepers(ctx, stone, state, timeMs) {
  if (!stone || !stone.live) return;
  const colour = stone.team === 'you' ? TEAM_COLOURS.you : state.match.skip.colour;
  for (const side of [-1, 1]) {
    const p = toPx(stone.x + 2.0, stone.y + side * 2.6);
    const bob = Math.sin(timeMs / 90 + side) * 4;
    ctx.strokeStyle = '#22303c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.px, p.py + 8);
    ctx.lineTo(p.px - 14 + bob, p.py + 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.px, p.py + 8);
    ctx.lineTo(p.px + 13 - bob, p.py + 30); ctx.stroke();
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.roundRect(p.px - 11, p.py - 24, 22, 34, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(p.px - 11, p.py - 6, 22, 5);
    ctx.beginPath(); ctx.arc(p.px + 3, p.py - 33, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c39a'; ctx.fill();
    ctx.fillStyle = colour; ctx.fillRect(p.px - 7, p.py - 44, 20, 8);
    const brush = toPx(stone.x + 1.45, stone.y + side * 0.95);
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(p.px + 6, p.py - 10); ctx.lineTo(brush.px, brush.py); ctx.stroke();
    ctx.fillStyle = '#d8b25c';
    ctx.beginPath(); ctx.roundRect(brush.px - 13, brush.py - 5, 26, 10, 4); ctx.fill();
  }
}

export function drawAimLine(ctx, prediction, state) {
  if (!prediction) return;
  ctx.fillStyle = 'rgba(23,56,74,0.75)';
  prediction.points.forEach((pt, i) => {
    if (i % 2) return;
    const p = toPx(pt.x, pt.y);
    ctx.beginPath(); ctx.arc(p.px, p.py, 3.2, 0, Math.PI * 2); ctx.fill();
  });
  const rest = toPx(prediction.rest.x, prediction.rest.y);
  ctx.beginPath(); ctx.arc(rest.px, rest.py, SHEET.stoneR * pxScale(), 0, Math.PI * 2);
  ctx.strokeStyle = TEAM_COLOURS.you; ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#17384a'; ctx.font = '700 12px Georgia, serif';
  ctx.fillText('predicted rest', rest.px - 92, rest.py + SHEET.stoneR * pxScale() + 18);
  // The skip's broom: the target the thrower actually aims at.
  const broom = toPx(SHEET.teeX, state.aimY);
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(broom.px, broom.py - 34); ctx.lineTo(broom.px, broom.py + 6); ctx.stroke();
  ctx.fillStyle = '#d8b25c';
  ctx.beginPath(); ctx.roundRect(broom.px - 13, broom.py + 4, 26, 10, 4); ctx.fill();
  ctx.fillStyle = '#17384a'; ctx.font = '700 12px Georgia, serif';
  ctx.fillText("SKIP'S BROOM", broom.px + 18, broom.py - 30);
}
