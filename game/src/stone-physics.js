// Stone physics: pebbled-ice friction, late curl as the stone slows,
// sweeping that stretches the slide and straightens the line, and honest
// equal-mass collisions so takeouts, raises and freezes all behave.

import { SHEET } from './rinks-skips-calls.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, live: true,
           delivered: false, touched: false, id: Math.random().toString(36).slice(2, 8) };
}

export function speedOf(stone) { return Math.hypot(stone.vx, stone.vy); }

export function launchStone(stone, aimY, weight, turn, rink) {
  // weight 0..1 maps to a release speed whose stopping distance the player
  // can read off the weight gauge: full weight is a hard peel.
  const speed = 9 + weight * 16;
  const dx = SHEET.teeX - SHEET.hackX;
  const dy = aimY - 0;
  const len = Math.hypot(dx, dy);
  stone.x = SHEET.hackX; stone.y = 0;
  stone.vx = (dx / len) * speed;
  stone.vy = (dy / len) * speed;
  stone.spin = turn; // -1 in-turn, +1 out-turn, 0 straight
  stone.delivered = true; stone.live = true; stone.touched = false;
  stone.releaseSpeed = speed;
  return stone;
}

// Stopping distance for a release speed on this rink, unswept.
export function stoppingDistance(speed, rink) {
  return (speed * speed) / (2 * rink.friction);
}

export function speedForDistance(distance, rink) {
  return Math.sqrt(Math.max(0, 2 * rink.friction * distance));
}

// How far a stone will curl sideways over its whole slide. Curl grows as
// the stone slows, which is why the broom is held wide of the target.
export function totalCurl(spin, rink, sweptFraction = 0) {
  return spin * 2.6 * rink.curl * (1 - 0.45 * sweptFraction);
}

export function stepStone(stone, dt, rink, sweeping) {
  const speed = speedOf(stone);
  if (speed <= 0.001) { stone.vx = 0; stone.vy = 0; return false; }
  const ux = stone.vx / speed, uy = stone.vy / speed;
  // Friction, eased while the brushes work in front of the stone.
  const friction = rink.friction * (sweeping ? 0.52 : 1);
  // Curl: lateral acceleration, stronger as speed falls, calmed by sweeping.
  const curlAccel = stone.spin * 0.62 * rink.curl
    * (7 / (speed + 4.5)) * (sweeping ? 0.45 : 1);
  stone.vx += (-uy * curlAccel - ux * friction) * dt;
  stone.vy += (ux * curlAccel - uy * friction) * dt;
  const newSpeed = speedOf(stone);
  if (newSpeed < 0.14 && speed < 0.6) { stone.vx = 0; stone.vy = 0; }
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * (0.6 + speed * 0.05);
  return speedOf(stone) > 0;
}

export function collideStones(a, b, events) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = SHEET.stoneR * 2;
  if (dist === 0 || dist >= minDist) return false;
  const nx = dx / dist, ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const relVx = a.vx - b.vx, relVy = a.vy - b.vy;
  const along = relVx * nx + relVy * ny;
  if (along <= 0) return false;
  const restitution = 0.94;
  const impulse = ((1 + restitution) / 2) * along;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  // A whisper of spin passes through the hit; the shooter keeps its turn.
  b.spin = a.spin * 0.35 + (relVx * ny - relVy * nx) * 0.02;
  a.touched = true; b.touched = true;
  if (events) events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: along });
  return true;
}

export function stepAllStones(stones, dt, rink, sweepingStone, events) {
  let moving = false;
  const sub = 4, h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const stone of stones) {
      if (!stone.live) continue;
      if (stepStone(stone, h, rink, stone === sweepingStone)) moving = true;
    }
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        if (stones[i].live && stones[j].live) collideStones(stones[i], stones[j], events);
      }
    }
  }
  return moving;
}

// Stones that leave the sheet, cross the back line, or stop short of the
// hog line without touching anything are removed, as the rule book says.
export function retireDeadStones(stones, justDelivered) {
  const removed = [];
  for (const stone of stones) {
    if (!stone.live || speedOf(stone) > 0) continue;
    const outSide = Math.abs(stone.y) > SHEET.halfWidth - 0.4;
    const outBack = stone.x - SHEET.stoneR > SHEET.backX + 1.6;
    const shortOfHog = stone === justDelivered && !stone.touched
      && stone.x + SHEET.stoneR < SHEET.hogX;
    if (outSide || outBack || shortOfHog) {
      stone.live = false;
      removed.push({ stone, reason: outSide ? 'side' : outBack ? 'back' : 'hog' });
    }
  }
  return removed;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

export function inHouse(stone) {
  return stone.live && distanceToButton(stone) <= SHEET.rings[0] + SHEET.stoneR * 0.55;
}

export function inGuardZone(stone) {
  return stone.live && stone.x > SHEET.hogX && stone.x < SHEET.teeX && !inHouse(stone)
    && Math.abs(stone.y) < SHEET.halfWidth - 1;
}

// Dry-run a delivery with no collisions: the dotted line the skip reads.
export function predictPath(aimY, weight, turn, rink, sweeping = false) {
  const ghost = makeStone('ghost', SHEET.hackX, 0);
  launchStone(ghost, aimY, weight, turn, rink);
  const points = [];
  let guard = 0;
  while (speedOf(ghost) > 0 && guard++ < 1400) {
    stepStone(ghost, 1 / 60, rink, sweeping);
    if (guard % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > SHEET.length || Math.abs(ghost.y) > SHEET.halfWidth) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y } };
}
