// Scoreboard HUD: end, hammer, score, stones in hand, the called shot,
// weight gauge, ends table and shot log — readable in a thumbnail.

import { SHEET, RINKS, SKIPS, CALLED_SHOTS, END_CHOICES, weightNameFor, callById } from './rinks-skips-calls.js';
import { countEnd, stonesLeft, isHammerStone } from './match-rules.js';
import { TEAM_COLOURS, toPx, pxScale } from './render-sheet-hud.js';

function panel(ctx, x, y, w, h, fill = 'rgba(16,28,38,0.92)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(216,178,92,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function stoneTray(ctx, x, y, left, colour, label) {
  ctx.fillStyle = '#e8e0cc'; ctx.font = '700 11px Georgia, serif';
  ctx.fillText(label, x, y - 6);
  for (let i = 0; i < SHEET.stonesPerTeam; i++) {
    ctx.beginPath(); ctx.arc(x + 10 + i * 21, y + 8, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < left ? colour : 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  }
}

export function drawTopHud(ctx, state) {
  const m = state.match;
  panel(ctx, 16, 10, 1248, 88);
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 30px Georgia, serif';
  ctx.fillText('GLASSHOUSE END', 34, 48);
  ctx.fillStyle = '#d8b25c'; ctx.font = 'italic 700 15px Georgia, serif';
  ctx.fillText('call the shot · sweep the curl · steal the end', 34, 74);

  const endLabel = m.finished ? 'MATCH OVER'
    : `END ${Math.min(m.end, m.endsTotal)} / ${m.endsTotal}${m.extraEnd ? ' · EXTRA' : ''}`;
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 26px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(endLabel, 520, 46);
  const hammerTeam = m.hammer === 'you' ? 'YOU' : m.skip.name.split(' ')[0].toUpperCase();
  ctx.fillStyle = '#d8b25c'; ctx.font = '900 17px Georgia, serif';
  ctx.fillText(`🔨 HAMMER: ${hammerTeam} (last stone)`, 520, 74);
  ctx.textAlign = 'left';

  // Score, big enough to read shrunk to a contact sheet.
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = TEAM_COLOURS.you; ctx.fillText(`YOU ${m.score.you}`, 742, 52);
  ctx.fillStyle = '#e8e0cc'; ctx.fillText('–', 886, 52);
  ctx.fillStyle = m.skip.colour;
  ctx.fillText(`${m.score.rival} ${m.skip.name.split(' ')[0].toUpperCase()}`, 918, 52);
  ctx.fillStyle = '#bcd2de'; ctx.font = '700 14px Georgia, serif';
  ctx.fillText(countEnd(m.stones).team
    ? `${countEnd(m.stones).team === 'you' ? 'You are' : 'Rival is'} counting ${countEnd(m.stones).points}`
    : 'House empty — first draw takes shot', 742, 78);
  ctx.fillStyle = '#d8b25c'; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`call pts ${m.callPoints.you} · streak ×${m.callStreak.you}`, 1248, 78);
  ctx.textAlign = 'left';
}

export function drawSidePanel(ctx, state) {
  const m = state.match;
  panel(ctx, 1016, 116, 248, 480);
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 17px Georgia, serif';
  ctx.fillText('SCOREBOARD', 1034, 146);
  // Ends table, club style: a row per end, running totals at the foot.
  const cols = Math.min(10, m.endsTotal);
  ctx.font = '700 12px Georgia, serif';
  for (let e = 0; e < cols; e++) {
    const x = 1034 + e * 21;
    ctx.fillStyle = e + 1 === m.end && !m.finished ? '#d8b25c' : '#8fb2c4';
    ctx.fillText(String(e + 1), x + 3, 168);
    const rec = m.endScores[e];
    ctx.fillStyle = TEAM_COLOURS.you;
    ctx.fillText(rec ? String(rec.you) : '·', x + 3, 188);
    ctx.fillStyle = m.skip.colour;
    ctx.fillText(rec ? String(rec.rival) : '·', x + 3, 208);
  }
  ctx.fillStyle = '#e8e0cc'; ctx.font = '700 12px Georgia, serif';
  ctx.fillText('YOU', 1034, 228);
  ctx.fillText(m.skip.name.toUpperCase(), 1100, 228);
  ctx.strokeStyle = 'rgba(216,178,92,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(1034, 238); ctx.lineTo(1246, 238); ctx.stroke();

  stoneTray(ctx, 1034, 268, stonesLeft(m, 'you'), TEAM_COLOURS.you,
    `YOUR STONES${isHammerStone(m, 'you') ? ' · HAMMER STONE' : ''}`);
  stoneTray(ctx, 1034, 316, stonesLeft(m, 'rival'), m.skip.colour,
    `${m.skip.name.split(' ')[0].toUpperCase()}'S STONES${isHammerStone(m, 'rival') ? ' · HAMMER STONE' : ''}`);

  // The call on the ice right now.
  const call = callById(state.call);
  ctx.fillStyle = '#d8b25c'; ctx.font = '900 15px Georgia, serif';
  ctx.fillText(`CALLED: ${call.name} (+${call.points})`, 1034, 372);
  ctx.fillStyle = '#bcd2de'; ctx.font = '13px Georgia, serif';
  wrapText(ctx, call.blurb, 1034, 392, 212, 17);

  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 14px Georgia, serif';
  ctx.fillText('SHOT LOG', 1034, 452);
  ctx.font = '12.5px Georgia, serif'; ctx.fillStyle = '#bcd2de';
  m.log.slice(-6).forEach((entry, i) => {
    wrapText(ctx, `· ${entry}`, 1034, 472 + i * 20, 214, 15, 1);
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      line = word; lines++;
      if (lines >= maxLines) return;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawBottomBar(ctx, state) {
  panel(ctx, 16, 606, 1248, 104);
  // Six called-shot chips.
  CALLED_SHOTS.forEach((call, i) => {
    const x = 30 + i * 118, y = 620, w = 108, h = 40;
    const active = state.call === call.id;
    ctx.fillStyle = active ? '#d8b25c' : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
    ctx.fillStyle = active ? '#17384a' : '#e8e0cc';
    ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`${call.key} ${call.name}`, x + w / 2, y + 18);
    ctx.font = '700 11px Georgia, serif';
    ctx.fillText(`+${call.points} call pts`, x + w / 2, y + 34);
    ctx.textAlign = 'left';
  });
  // Weight gauge with named weights.
  const gx = 30, gy = 682, gw = 694;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(gx, gy, gw, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, '#7fb2c4'); grad.addColorStop(0.55, '#d8b25c'); grad.addColorStop(1, '#e2483d');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(gx, gy, gw * state.weight, 14, 7); ctx.fill();
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 14px Georgia, serif';
  ctx.fillText(`WEIGHT: ${weightNameFor(state.weight)}`, gx, gy - 6);
  ctx.fillStyle = '#bcd2de'; ctx.font = '700 12px Georgia, serif';
  ctx.fillText('guard · draw · tee · hack · takeout · peel', gx + 330, gy - 6);

  // Turn and delivery controls.
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 15px Georgia, serif';
  const turnLabel = state.turn > 0 ? 'OUT-TURN ↷ curls right'
    : state.turn < 0 ? 'IN-TURN ↶ curls left' : 'STRAIGHT';
  ctx.fillText(`TURN: ${turnLabel}`, 748, 640);
  ctx.fillStyle = '#bcd2de'; ctx.font = '13px Georgia, serif';
  ctx.fillText(state.phase === 'sliding'
    ? 'HOLD SPACE / MOUSE — SWEEP! Brushes stretch the slide, straighten the curl.'
    : 'Mouse aims the broom · wheel / ↑↓ weight · Q/E turn · ENTER delivers', 748, 664);
  ctx.fillStyle = state.phase === 'sliding' && state.sweeping ? '#d8b25c' : '#7fa6b8';
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText(state.phase === 'sliding'
    ? (state.sweeping ? 'SWEEPING — line holding, stone stretching…' : 'stone running — sweep to stretch it')
    : state.message || '', 748, 692);
}

export function drawMenu(ctx, state) {
  // Translucent sheet of glass over the live rink.
  ctx.fillStyle = 'rgba(10,22,32,0.78)';
  ctx.beginPath(); ctx.roundRect(120, 128, 760, 452, 16); ctx.fill();
  ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 40px Georgia, serif';
  ctx.fillText('GLASSHOUSE END', 156, 188);
  ctx.fillStyle = '#d8b25c'; ctx.font = 'italic 700 17px Georgia, serif';
  ctx.fillText('Call the shot before you throw it. Make the call, build the streak, steal the end.', 156, 218);
  ctx.fillStyle = '#bcd2de'; ctx.font = '15px Georgia, serif';
  ctx.fillText('8 stones each · free-guard zone · hammer last · blank ends keep hammer', 156, 244);

  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 16px Georgia, serif';
  ctx.fillText('RINK (←/→)', 156, 282);
  RINKS.forEach((rink, i) => {
    const x = 156 + i * 238;
    ctx.fillStyle = state.menuRink === i ? '#d8b25c' : 'rgba(255,255,255,0.09)';
    ctx.beginPath(); ctx.roundRect(x, 292, 226, 54, 9); ctx.fill();
    ctx.fillStyle = state.menuRink === i ? '#17384a' : '#e8e0cc';
    ctx.font = '900 16px Georgia, serif'; ctx.fillText(rink.name, x + 12, 316);
    ctx.font = '12px Georgia, serif';
    ctx.fillText(rink.town, x + 12, 336);
  });
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 16px Georgia, serif';
  ctx.fillText('RIVAL SKIP (↑/↓)', 156, 380);
  SKIPS.forEach((skip, i) => {
    const x = 156 + i * 178;
    ctx.fillStyle = state.menuSkip === i ? skip.colour : 'rgba(255,255,255,0.09)';
    ctx.beginPath(); ctx.roundRect(x, 390, 166, 66, 9); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 15px Georgia, serif';
    ctx.fillText(skip.name, x + 10, 414);
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`${skip.club} · ${'★'.repeat(i + 1)}${'☆'.repeat(3 - i)}`, x + 10, 434);
  });
  ctx.fillStyle = '#bcd2de'; ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, `${SKIPS[state.menuSkip].style} ${SKIPS[state.menuSkip].quote}`, 156, 482, 680, 19, 2);
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 17px Georgia, serif';
  ctx.fillText(`ENDS: ${END_CHOICES[state.menuEnds]}  (TAB)        ENTER — take the ice`, 156, 540);
}

export function drawBanner(ctx, title, lines) {
  ctx.fillStyle = 'rgba(10,22,32,0.85)';
  ctx.beginPath(); ctx.roundRect(300, 250, 560, 190, 16); ctx.fill();
  ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f7f3e8'; ctx.font = '900 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(title, 580, 308);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#bcd2de';
  lines.forEach((line, i) => ctx.fillText(line, 580, 344 + i * 26));
  ctx.textAlign = 'left';
}

export function drawMeasure(ctx, state) {
  // The measure: calipers from button to the two closest stones.
  const sorted = state.match.stones.filter((s) => s.live)
    .sort((a, b) => Math.hypot(a.x - 50, a.y) - Math.hypot(b.x - 50, b.y)).slice(0, 2);
  const centre = toPx(50, 0);
  for (const stone of sorted) {
    const p = toPx(stone.x, stone.y);
    ctx.strokeStyle = '#e9b949'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(centre.px, centre.py); ctx.lineTo(p.px, p.py); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#17384a'; ctx.font = '900 13px Georgia, serif';
    const d = Math.hypot(stone.x - 50, stone.y).toFixed(2);
    ctx.fillText(`${d}`, (centre.px + p.px) / 2 - 12, (centre.py + p.py) / 2 - 8);
  }
}
