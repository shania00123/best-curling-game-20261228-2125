// Match rules: ends, hammer, the free-guard zone, counting stones,
// blank ends, extra ends, and whether a called shot was actually made.

import { SHEET, callById } from './rinks-skips-calls.js';
import { distanceToButton, inHouse, inGuardZone } from './stone-physics.js';

export function newMatch({ rink, skip, ends }) {
  return {
    rink, skip, endsTotal: ends, end: 1,
    score: { you: 0, rival: 0 },
    endScores: [], hammer: 'you', // you open with last stone
    stones: [], thrown: { you: 0, rival: 0 },
    callPoints: { you: 0, rival: 0 }, callStreak: { you: 0, rival: 0 },
    bestStreak: 0, shotsMade: { you: 0, rival: 0 }, shotsCalled: { you: 0, rival: 0 },
    log: [], finished: false, winner: null, extraEnd: false,
  };
}

export function stonesLeft(match, team) {
  return SHEET.stonesPerTeam - match.thrown[team];
}

// The team without hammer throws first; then they alternate, hammer last.
export function nextThrower(match) {
  const total = match.thrown.you + match.thrown.rival;
  if (total >= SHEET.stonesPerTeam * 2) return null;
  const first = match.hammer === 'you' ? 'rival' : 'you';
  return total % 2 === 0 ? first : (first === 'you' ? 'rival' : 'you');
}

export function isHammerStone(match, team) {
  return match.hammer === team && stonesLeft(match, team) === 1;
}

// Free-guard zone: for the first four stones of the end, a guard in front
// of the house may not be removed by the opponent. If it is, the delivered
// stone is removed and the guard is replaced — we simply restore the guard.
export function freeGuardProtected(match, stone, thrower) {
  const total = match.thrown.you + match.thrown.rival;
  return total <= 4 && stone.team !== thrower && inGuardZone(stone);
}

export function snapshotStones(stones) {
  return stones.map((s) => ({ ref: s, x: s.x, y: s.y, live: s.live }));
}

export function restoreFreeGuards(match, before, delivered, thrower) {
  const restored = [];
  for (const snap of before) {
    if (!snap.live) continue;
    if (!freeGuardProtected(match, snap.ref, thrower)) continue;
    if (!snap.ref.live || Math.hypot(snap.ref.x - snap.x, snap.ref.y - snap.y) > 0.01) {
      snap.ref.x = snap.x; snap.ref.y = snap.y; snap.ref.vx = 0; snap.ref.vy = 0;
      snap.ref.live = true;
      delivered.live = false;
      restored.push(snap.ref);
    }
  }
  return restored;
}

// Counting stones: closest to the button scores, and every stone of that
// team closer than the opponent's best counts too.
export function countEnd(stones) {
  const inPlay = stones.filter((s) => inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!inPlay.length) return { team: null, points: 0, counting: [], shot: null };
  const team = inPlay[0].team;
  const counting = [];
  for (const stone of inPlay) {
    if (stone.team !== team) break;
    counting.push(stone);
  }
  return { team, points: counting.length, counting, shot: inPlay[0] };
}

export function liveCount(stones) {
  const result = countEnd(stones);
  return result.team
    ? `${result.team === 'you' ? 'YOU' : 'RIVAL'} counting ${result.points}`
    : 'house empty';
}

// Close the end: points to the counting team, hammer to the team that did
// not score, blank ends keep the hammer where it was.
export function closeEnd(match) {
  const result = countEnd(match.stones);
  if (result.team) {
    match.score[result.team] += result.points;
    match.hammer = result.team === 'you' ? 'rival' : 'you';
  }
  match.endScores.push({
    end: match.end,
    you: result.team === 'you' ? result.points : 0,
    rival: result.team === 'rival' ? result.points : 0,
    blank: !result.team,
  });
  const lastEnd = match.end >= match.endsTotal;
  if (lastEnd && match.score.you === match.score.rival) {
    match.endsTotal += 1; match.extraEnd = true;
    match.log.push('Tied — extra end. Hammer decides it.');
  } else if (lastEnd) {
    match.finished = true;
    match.winner = match.score.you > match.score.rival ? 'you' : 'rival';
  }
  match.end += 1;
  match.stones = [];
  match.thrown = { you: 0, rival: 0 };
  return result;
}

// Did the delivery do what was called? Judged on where stones came to rest
// compared with before the shot — the same evidence the crowd can see.
export function judgeCalledShot(callId, before, after, delivered, thrower) {
  const rival = thrower === 'you' ? 'rival' : 'you';
  const wasInHouse = new Set(before.filter((s) => s.live && inHouse(s.ref)).map((s) => s.ref));
  const rivalHouseBefore = before.filter((s) => s.live && s.ref.team === rival && inHouse(s.ref)).length;
  const rivalHouseAfter = after.filter((s) => s.live && s.team === rival && inHouse(s)).length;
  const ownHouseBefore = before.filter((s) => s.live && s.ref.team === thrower && inHouse(s.ref)).length;
  const ownHouseAfter = after.filter((s) => s.live && s.team === thrower && inHouse(s)).length;
  const guardsBefore = before.filter((s) => s.live && s.ref.team === rival && inGuardZone(s.ref)).length;
  const guardsAfter = after.filter((s) => s.live && s.team === rival && inGuardZone(s)).length;
  switch (callId) {
    case 'draw': return delivered.live && inHouse(delivered);
    case 'guard': return delivered.live && inGuardZone(delivered);
    case 'freeze': return delivered.live && inHouse(delivered) && after.some((s) =>
      s !== delivered && s.live && wasInHouse.has(s)
      && Math.hypot(s.x - delivered.x, s.y - delivered.y) < SHEET.stoneR * 2.45);
    case 'takeout': return rivalHouseAfter < rivalHouseBefore;
    case 'raise': return ownHouseAfter > ownHouseBefore
      || (delivered.live && inHouse(delivered) && countEnd(after).shot === delivered);
    case 'peel': return guardsAfter < guardsBefore && !delivered.live;
    default: return false;
  }
}

export function recordCall(match, team, callId, made) {
  match.shotsCalled[team] += 1;
  if (made) {
    match.shotsMade[team] += 1;
    match.callPoints[team] += callById(callId).points;
    match.callStreak[team] += 1;
    if (team === 'you') match.bestStreak = Math.max(match.bestStreak, match.callStreak.you);
  } else {
    match.callStreak[team] = 0;
  }
  return made;
}

export function gradeFor(match) {
  const margin = match.score.you - match.score.rival;
  const callRate = match.shotsCalled.you
    ? match.shotsMade.you / match.shotsCalled.you : 0;
  if (match.winner === 'you' && margin >= 4 && callRate >= 0.5) return 'S — Skip of the Glasshouse';
  if (match.winner === 'you' && margin >= 2) return 'A — Club champion material';
  if (match.winner === 'you') return 'B — Won ugly, won anyway';
  if (margin >= -2) return 'C — One stone from glory';
  return 'D — The ice keeps its secrets';
}
