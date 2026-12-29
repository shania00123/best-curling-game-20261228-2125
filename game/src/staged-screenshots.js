// Staged screenshot scenes (?shot=cover|aim|measure|final): real game
// states rendered by the game's own code, frozen mid-action so the cover
// shows a complete end — house, both teams, brush trail, hammer, score.

import { makeStone } from './stone-physics.js';

function place(state, team, x, y, angle = 0.4) {
  const stone = makeStone(team, x, y);
  stone.delivered = true; stone.angle = angle;
  state.match.stones.push(stone);
  return stone;
}

export function stageShot(state, shot) {
  const m = state.match;
  m.score = { you: 6, rival: 5 };
  m.endScores = [
    { end: 1, you: 2, rival: 0 }, { end: 2, you: 0, rival: 1 },
    { end: 3, you: 1, rival: 0 }, { end: 4, you: 0, rival: 2 },
    { end: 5, you: 2, rival: 0 }, { end: 6, you: 1, rival: 2 },
  ];
  m.callPoints = { you: 17, rival: 11 };
  m.callStreak = { you: 3, rival: 0 };
  m.log = ['You called DRAW — made it (+2)', 'Ingrid called TAKEOUT — made it (+3)',
           'You called FREEZE — made it (+4)', 'Guard up. Hammer still in your hand.'];

  if (shot === 'cover') {
    m.end = 7; m.endsTotal = 10; m.hammer = 'you';
    m.thrown = { you: 6, rival: 7 };
    place(state, 'you', 49.2, -1.4, 0.7);       // shot stone, counting
    place(state, 'you', 52.3, 2.6, 2.1);
    place(state, 'you', 47.3, 3.8, 1.2);
    place(state, 'you', 41.5, -0.8, 0.2);       // centre guard
    place(state, 'rival', 51.4, -2.9, 2.8);
    place(state, 'rival', 48.4, 1.2, 0.9);
    place(state, 'rival', 53.8, 0.2, 1.7);
    place(state, 'rival', 43.8, 2.6, 2.4);      // corner guard
    const running = place(state, 'you', 35.5, 2.9, 1.1);
    running.vx = 8.5; running.vy = -0.7; running.spin = -1;
    state.slidingStone = running;
    state.phase = 'sliding'; state.sweeping = true;
    state.call = 'freeze'; state.weight = 0.46; state.turn = -1;
    state.trail = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      state.trail.push({ x: 4 + t * 31.5, y: 4.6 * Math.sin(t * 1.25) * (1 - t * 0.35),
                         swept: t > 0.45 });
    }
    state.message = 'SWEEPING — freeze called, hammer end, shot stone yours';
  } else if (shot === 'aim') {
    m.end = 4; m.endsTotal = 10; m.hammer = 'rival';
    m.thrown = { you: 3, rival: 3 };
    m.score = { you: 3, rival: 3 };
    place(state, 'rival', 50.2, 0.4, 1.9);
    place(state, 'rival', 48.9, -2.2, 0.5);
    place(state, 'you', 52.1, -1.4, 2.6);
    place(state, 'you', 42.8, 0.9, 1.1);        // your guard
    place(state, 'rival', 44.6, -3.1, 0.3);
    state.phase = 'aim'; state.call = 'draw';
    state.aimY = 5.6; state.weight = 0.48; state.turn = -1;
    state.message = 'Draw around the guard — broom wide, curl brings it home';
  } else if (shot === 'measure') {
    m.end = 8; m.endsTotal = 10; m.hammer = 'rival';
    m.thrown = { you: 8, rival: 8 };
    m.score = { you: 7, rival: 6 };
    place(state, 'you', 49.15, 0.85, 0.6);
    place(state, 'rival', 50.95, -0.7, 2.2);
    place(state, 'you', 51.9, 2.4, 1.4);
    place(state, 'rival', 48.2, 2.9, 0.8);
    place(state, 'you', 47.4, -2.8, 2.9);
    place(state, 'rival', 53.6, -1.8, 1.1);
    place(state, 'you', 42.2, -0.6, 0.4);
    place(state, 'rival', 44.9, 3.3, 2.0);
    state.phase = 'measure'; state.call = 'takeout';
    state.weight = 0.78; state.turn = 1;
    state.message = 'The measure decides the end — gold halos are counting';
  } else if (shot === 'final') {
    m.end = 10; m.endsTotal = 10; m.hammer = 'you';
    m.thrown = { you: 7, rival: 8 };
    m.score = { you: 8, rival: 8 };
    m.endScores.push({ end: 7, you: 1, rival: 0 }, { end: 8, you: 0, rival: 1 },
                     { end: 9, you: 1, rival: 2 });
    place(state, 'rival', 49.7, -0.5, 1.3);     // shot stone against you
    place(state, 'rival', 51.6, 1.8, 2.7);
    place(state, 'you', 52.4, -2.3, 0.9);
    place(state, 'you', 48.1, 2.6, 1.8);
    place(state, 'rival', 46.9, -3.4, 0.2);
    place(state, 'you', 41.8, 0.7, 2.3);        // guard to raise through
    place(state, 'rival', 43.9, -2.4, 1.5);
    const running = place(state, 'you', 30.5, -3.6, 0.8);
    running.vx = 11; running.vy = 0.9; running.spin = 1;
    state.slidingStone = running;
    state.phase = 'sliding'; state.sweeping = true;
    state.call = 'takeout'; state.weight = 0.74; state.turn = 1;
    state.trail = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      state.trail.push({ x: 4 + t * 26.5, y: -4.4 * Math.sin(t * 1.2) * (1 - t * 0.3),
                         swept: t > 0.4 });
    }
    state.message = 'HAMMER STONE, tied 8–8 — takeout called for the match';
  }
  state.staged = true;
}
