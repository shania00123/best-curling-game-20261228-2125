// The rival skip: reads the house, calls a shot like a person would, then
// delivers it with an error budget set by who they are. Mabel leaves draws
// a foot heavy; Theo Marchand mostly does not miss.

import { SHEET } from './rinks-skips-calls.js';
import { distanceToButton, inHouse, inGuardZone, speedForDistance, totalCurl } from './stone-physics.js';
import { countEnd, stonesLeft } from './match-rules.js';

function weightForSpeed(speed) { return Math.min(1, Math.max(0, (speed - 9) / 16)); }

// Aim the broom so the curl brings the stone to targetY at targetX.
function aimFor(targetX, targetY, turn, rink, swept = 0.35) {
  const curl = totalCurl(turn, rink, swept);
  const fraction = Math.min(1, (targetX - SHEET.hackX) / (SHEET.teeX - SHEET.hackX));
  return targetY - curl * fraction * fraction;
}

function drawPlan(targetX, targetY, turn, rink, call) {
  const distance = Math.hypot(targetX - SHEET.hackX, targetY);
  const speed = speedForDistance(distance, rink) * 1.012;
  return { call, aimY: aimFor(targetX, targetY, turn, rink), weight: weightForSpeed(speed), turn };
}

function hitPlan(target, turn, rink, call, firmness = 1.32) {
  const distance = Math.hypot(target.x - SHEET.hackX, target.y);
  const speed = speedForDistance(distance, rink) * firmness;
  return { call, aimY: aimFor(target.x, target.y, turn, rink, 0.15),
           weight: weightForSpeed(speed), turn };
}

export function planRivalShot(match, rng = Math.random) {
  const skip = match.skip, rink = match.rink;
  const stones = match.stones.filter((s) => s.live);
  const mine = stones.filter((s) => s.team === 'rival');
  const yours = stones.filter((s) => s.team === 'you');
  const count = countEnd(stones);
  const thrownTotal = match.thrown.you + match.thrown.rival;
  const lastStone = stonesLeft(match, 'rival') === 1;
  const turn = rng() < 0.5 ? 1 : -1;
  let plan;

  const yourShot = yours.filter((s) => inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const myShot = mine.filter((s) => inHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const yourGuard = yours.filter((s) => inGuardZone(s) && Math.abs(s.y) < 4.5)
    .sort((a, b) => Math.abs(a.y) - Math.abs(b.y))[0];

  if (thrownTotal < 2 && rng() < 0.75) {
    // Open with a centre guard and build the end around it.
    plan = drawPlan(SHEET.teeX - 9.5, (rng() - 0.5) * 2.4, turn, rink, 'guard');
  } else if (count.team === 'you' && yourShot && rng() < skip.aggression + 0.25) {
    plan = hitPlan(yourShot, turn, rink, 'takeout', lastStone ? 1.18 : 1.34);
  } else if (count.team === 'you' && yourShot) {
    // Freeze onto your shot stone rather than risk the hit.
    plan = drawPlan(yourShot.x - SHEET.stoneR * 1.9, yourShot.y, turn, rink, 'freeze');
  } else if (count.team === 'rival' && myShot && !yourGuard && rng() < 0.7) {
    plan = drawPlan(SHEET.teeX - 8.5, myShot.y * 0.55, turn, rink, 'guard');
  } else if (yourGuard && thrownTotal >= 4 && rng() < skip.aggression) {
    plan = hitPlan(yourGuard, turn, rink, 'peel', 1.5);
  } else if (mine.length && rng() < 0.22) {
    const promote = mine.filter((s) => !inHouse(s) && s.x > SHEET.hogX)
      .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
    plan = promote
      ? hitPlan(promote, turn, rink, 'raise', 1.16)
      : drawPlan(SHEET.teeX + (rng() - 0.5) * 3, (rng() - 0.5) * 4, turn, rink, 'draw');
  } else {
    // Draw to the button, or sit on the four-foot if it is crowded.
    const targetY = (rng() - 0.5) * (myShot ? 5 : 2.6);
    plan = drawPlan(SHEET.teeX + (rng() - 0.5) * 2.4, targetY, turn, rink, 'draw');
  }

  // The error budget: line and weight wander less for better skips, and
  // the hammer stone is thrown with a steadier hand.
  const nerves = lastStone ? 0.72 : 1;
  const lineError = (1 - skip.skill) * 1.9 * nerves;
  const weightError = (1 - skip.skill) * 0.055 * nerves;
  plan.aimY += (rng() * 2 - 1) * lineError;
  plan.weight = Math.min(1, Math.max(0.05,
    plan.weight + (rng() * 2 - 1) * weightError));
  plan.sweepSkill = skip.sweep;
  return plan;
}

// A one-line read of the end, in the skip's voice, for the shot log.
export function skipComment(match, made, callId) {
  const name = match.skip.name.split(' ')[0];
  if (made && callId === 'raise') return `${name} raises it through traffic. Rude, and perfect.`;
  if (made && callId === 'freeze') return `${name} freezes on. That stone is not moving.`;
  if (made) return `${name} makes the call. The shed goes quiet.`;
  return `${name} misses the call — the end is still alive.`;
}
