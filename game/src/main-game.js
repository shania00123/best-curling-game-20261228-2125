// Glasshouse End — main loop and match flow. You call a shot, aim the
// broom, set the weight, choose the turn, deliver, then sweep your stone
// home while the rival skip does the same at you.

import { RINKS, SKIPS, CALLED_SHOTS, END_CHOICES, callById } from './rinks-skips-calls.js';
import { makeStone, launchStone, stepAllStones, retireDeadStones,
         predictPath, speedOf } from './stone-physics.js';
import { newMatch, nextThrower, closeEnd, judgeCalledShot, recordCall,
         snapshotStones, restoreFreeGuards, countEnd, gradeFor,
         isHammerStone } from './match-rules.js';
import { planRivalShot, skipComment } from './rival-skip-ai.js';
import { drawArena, drawSheet, drawStone, drawBrushTrail, drawSweepers,
         drawAimLine, VIEW } from './render-sheet-hud.js';
import { drawTopHud, drawSidePanel, drawBottomBar, drawMenu, drawBanner,
         drawMeasure } from './render-scoreboard.js';
import { stageShot } from './staged-screenshots.js';
import { initAudio, setStoneRumble, stoneClack, crowdSwell, toggleMute } from './rink-audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');

const state = {
  match: newMatch({ rink: RINKS[0], skip: SKIPS[2], ends: 10 }),
  phase: 'menu', // menu | aim | sliding | aiWait | endBanner | measure | over
  menuRink: 0, menuSkip: 2, menuEnds: 2,
  aimY: 2.5, weight: 0.47, turn: -1, call: 'draw',
  slidingStone: null, sweeping: false, sweepHeld: false,
  trail: [], message: '', banner: null, staged: false,
  beforeShot: null, currentCall: 'draw', thrower: 'you',
  aiTimer: 0, bannerTimer: 0, replay: null, lastTrail: [],
};

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) { document.body.classList.add('shot'); stageShot(state, shotParam); }

function startMatch() {
  state.match = newMatch({
    rink: RINKS[state.menuRink], skip: SKIPS[state.menuSkip],
    ends: END_CHOICES[state.menuEnds],
  });
  state.match.log.push(`${state.match.skip.name} has the ice. You hold hammer.`);
  state.phase = 'aim';
  state.message = 'Call a shot (1–6), aim the broom, ENTER to deliver';
  maybeRivalTurn();
}

function maybeRivalTurn() {
  if (state.match.finished) { state.phase = 'over'; return; }
  if (nextThrower(state.match) === 'rival') {
    state.phase = 'aiWait'; state.aiTimer = 1.1;
    state.message = `${state.match.skip.name} is reading the house…`;
  } else {
    state.phase = 'aim';
  }
}

function deliver(team, aimY, weight, turn, callId) {
  const m = state.match;
  state.beforeShot = snapshotStones(m.stones);
  state.currentCall = callId; state.thrower = team; state.call = callId;
  const stone = makeStone(team, 4, 0);
  m.stones.push(stone);
  launchStone(stone, aimY, weight, turn, m.rink);
  m.thrown[team] += 1;
  state.slidingStone = stone;
  state.trail = [{ x: stone.x, y: stone.y, swept: false }];
  state.phase = 'sliding';
  const hammer = isHammerStone(m, team) ? ' HAMMER STONE!' : '';
  state.message = `${team === 'you' ? 'You call' : `${m.skip.name.split(' ')[0]} calls`} ${callById(callId).name}.${hammer}`;
}

function finishDelivery() {
  const m = state.match;
  const delivered = state.slidingStone;
  const removed = retireDeadStones(m.stones, delivered);
  const restored = restoreFreeGuards(m, state.beforeShot, delivered, state.thrower);
  if (restored.length) {
    m.log.push('Free-guard rule: guard replaced, shooter removed.');
    state.message = 'Free-guard violation — guard replaced, your stone is out.';
  }
  for (const r of removed) {
    if (r.stone === delivered) {
      m.log.push(r.reason === 'hog' ? 'Hogged it — stone removed.'
        : r.reason === 'back' ? 'Through the house — too much weight.'
        : 'Off the side of the sheet.');
    }
  }
  const made = judgeCalledShot(state.currentCall, state.beforeShot,
    m.stones, delivered, state.thrower);
  recordCall(m, state.thrower, state.currentCall, made);
  const who = state.thrower === 'you' ? 'You' : m.skip.name.split(' ')[0];
  m.log.push(made
    ? `${who} called ${callById(state.currentCall).name} — made it (+${callById(state.currentCall).points})`
    : `${who} called ${callById(state.currentCall).name} — missed`);
  if (state.thrower === 'rival') m.log.push(skipComment(m, made, state.currentCall));
  if (made) crowdSwell(state.currentCall === 'raise' || state.currentCall === 'freeze');
  state.lastTrail = state.trail;
  state.slidingStone = null; state.sweeping = false;
  setStoneRumble(0, false);

  if (!nextThrower(m)) {
    const result = closeEnd(m);
    const title = result.team
      ? `${result.team === 'you' ? 'YOU TAKE' : `${m.skip.name.split(' ')[0].toUpperCase()} TAKES`} ${result.points}`
      : 'BLANK END';
    state.banner = { title, lines: [
      `Score: you ${m.score.you} — ${m.score.rival} ${m.skip.name.split(' ')[0]}`,
      m.finished ? 'That is the match.' : `Hammer to ${m.hammer === 'you' ? 'you' : m.skip.name.split(' ')[0]} for end ${m.end}.`,
      'ENTER to continue',
    ] };
    state.phase = 'endBanner'; state.bannerTimer = 0;
    crowdSwell(result.points >= 3);
  } else {
    maybeRivalTurn();
    if (state.phase === 'aim') {
      state.message = `${countEnd(m.stones).team ? 'House is live.' : 'House empty.'} Call it, aim it, ENTER.`;
    }
  }
}

function rivalDeliver() {
  const plan = planRivalShot(state.match);
  state.aimY = plan.aimY; state.weight = plan.weight; state.turn = plan.turn;
  deliver('rival', plan.aimY, plan.weight, plan.turn, plan.call);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render(now);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (state.staged) return;
  if (state.replay) {
    state.replay.t += dt * 90;
    if (state.replay.t >= state.lastTrail.length) state.replay = null;
  }
  const m = state.match;
  if (state.phase === 'aiWait') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) rivalDeliver();
  } else if (state.phase === 'sliding' && state.slidingStone) {
    const stone = state.slidingStone;
    const aiSweeping = state.thrower === 'rival'
      && speedOf(stone) > 2 && Math.random() < m.skip.sweep;
    state.sweeping = state.thrower === 'you' ? state.sweepHeld : aiSweeping;
    const events = [];
    const moving = stepAllStones(m.stones, dt, m.rink,
      state.sweeping ? stone : null, events);
    for (const e of events) stoneClack(e.force);
    state.trail.push({ x: stone.x, y: stone.y, swept: state.sweeping });
    if (state.trail.length > 420) state.trail.shift();
    setStoneRumble(speedOf(stone), state.sweeping);
    if (!moving) finishDelivery();
  } else if (state.phase === 'endBanner') {
    state.bannerTimer += dt;
  }
}

function render(now) {
  drawArena(ctx, state);
  drawSheet(ctx, state);
  drawBrushTrail(ctx, state.phase === 'sliding' || state.staged ? state.trail : state.lastTrail);
  if (state.phase === 'aim' && !state.staged) {
    drawAimLine(ctx, predictPath(state.aimY, state.weight, state.turn, state.match.rink), state);
  }
  if (state.staged && state.phase === 'aim') {
    drawAimLine(ctx, predictPath(state.aimY, state.weight, state.turn, state.match.rink), state);
  }
  if (state.replay && state.lastTrail.length) {
    const idx = Math.min(state.lastTrail.length - 1, Math.floor(state.replay.t));
    drawBrushTrail(ctx, state.lastTrail.slice(0, idx + 1));
    const ghost = { ...state.match.stones[0], live: true,
      x: state.lastTrail[idx].x, y: state.lastTrail[idx].y, angle: idx * 0.05 };
    drawStone(ctx, ghost, state);
    ctx.fillStyle = '#c0392b'; ctx.font = '900 18px Georgia, serif';
    ctx.fillText('● REPLAY', 44, 150);
  }
  const stones = [...state.match.stones].sort((a, b) => a.y - b.y);
  for (const stone of stones) drawStone(ctx, stone, state);
  if (state.slidingStone && (state.phase === 'sliding')) {
    drawSweepers(ctx, state.slidingStone, state, state.staged ? 900 : now);
  }
  if (state.phase === 'measure') drawMeasure(ctx, state);
  drawTopHud(ctx, state);
  drawSidePanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  if (state.phase === 'endBanner' && state.banner) {
    drawBanner(ctx, state.banner.title, state.banner.lines);
  }
  if (state.phase === 'over') {
    const m = state.match;
    drawBanner(ctx, m.winner === 'you' ? 'YOU WIN THE GLASSHOUSE' : `${m.skip.name.toUpperCase()} TAKES IT`, [
      `Final: you ${m.score.you} — ${m.score.rival} ${m.skip.name.split(' ')[0]} over ${m.endScores.length} ends`,
      `Calls made ${m.shotsMade.you}/${m.shotsCalled.you} · call points ${m.callPoints.you} · best streak ×${m.bestStreak}`,
      gradeFor(m),
      'ENTER for a rematch · M mute',
    ]);
  }
}

// ---- input: keyboard and mouse, as the bounty asks ----
window.addEventListener('keydown', (e) => {
  initAudio();
  const key = e.key.toLowerCase();
  if (key === 'm') { state.message = toggleMute() ? 'Sound off' : 'Sound on'; return; }
  if (state.phase === 'menu') {
    if (key === 'arrowleft') state.menuRink = (state.menuRink + RINKS.length - 1) % RINKS.length;
    if (key === 'arrowright') state.menuRink = (state.menuRink + 1) % RINKS.length;
    if (key === 'arrowup') state.menuSkip = (state.menuSkip + SKIPS.length - 1) % SKIPS.length;
    if (key === 'arrowdown') state.menuSkip = (state.menuSkip + 1) % SKIPS.length;
    if (key === 'tab') { e.preventDefault(); state.menuEnds = (state.menuEnds + 1) % END_CHOICES.length; }
    if (key === 'enter') startMatch();
    state.match.rink = RINKS[state.menuRink];
    state.match.skip = SKIPS[state.menuSkip];
    return;
  }
  if (state.phase === 'over' && key === 'enter') { state.phase = 'menu'; return; }
  if (state.phase === 'endBanner' && key === 'enter') {
    state.banner = null;
    if (state.match.finished) state.phase = 'over'; else maybeRivalTurn();
    return;
  }
  if (key === ' ') { state.sweepHeld = true; e.preventDefault(); }
  if (state.phase !== 'aim') return;
  const call = CALLED_SHOTS.find((c) => c.key === key);
  if (call) state.call = call.id;
  if (key === 'q') state.turn = -1;
  if (key === 'e') state.turn = 1;
  if (key === 'w') state.turn = 0;
  if (key === 'arrowup') state.weight = Math.min(1, state.weight + 0.015);
  if (key === 'arrowdown') state.weight = Math.max(0.02, state.weight - 0.015);
  if (key === 'arrowleft') state.aimY = Math.max(-13, state.aimY - 0.35);
  if (key === 'arrowright') state.aimY = Math.min(13, state.aimY + 0.35);
  if (key === 'r' && state.lastTrail.length > 4) {
    state.replay = { t: 0 }; state.message = 'Instant replay — the last stone, brush trail and all';
  }
  if (key === 'enter') deliver('you', state.aimY, state.weight, state.turn, state.call);
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') state.sweepHeld = false;
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (VIEW.w / rect.width),
           y: (e.clientY - rect.top) * (VIEW.h / rect.height) };
}
canvas.addEventListener('mousemove', (e) => {
  if (state.phase !== 'aim') return;
  const p = canvasPos(e);
  const sheetMidY = VIEW.sheetY + VIEW.sheetH / 2;
  state.aimY = Math.max(-13, Math.min(13,
    ((p.y - sheetMidY) / (VIEW.sheetH / 2)) * 15));
});
canvas.addEventListener('wheel', (e) => {
  if (state.phase !== 'aim') return;
  e.preventDefault();
  state.weight = Math.max(0.02, Math.min(1, state.weight - Math.sign(e.deltaY) * 0.02));
}, { passive: false });
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  const p = canvasPos(e);
  if (state.phase === 'menu') { startMatch(); return; }
  if (state.phase === 'endBanner') {
    state.banner = null;
    if (state.match.finished) state.phase = 'over'; else maybeRivalTurn();
    return;
  }
  // Call chips along the bottom bar.
  if (state.phase === 'aim' && p.y > 620 && p.y < 660) {
    const idx = Math.floor((p.x - 30) / 118);
    if (CALLED_SHOTS[idx]) { state.call = CALLED_SHOTS[idx].id; return; }
  }
  if (state.phase === 'sliding') state.sweepHeld = true;
});
window.addEventListener('mouseup', () => { state.sweepHeld = false; });
canvas.addEventListener('dblclick', () => {
  if (state.phase === 'aim') deliver('you', state.aimY, state.weight, state.turn, state.call);
});

requestAnimationFrame(frame);
