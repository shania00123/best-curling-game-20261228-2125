// Glasshouse End — the three rinks, four rival skips and six called shots.
// Every number the title promises lives here and is used by the match engine.

export const SHEET = {
  length: 62, halfWidth: 15, hackX: 4, hogX: 22, teeX: 50, backX: 56.5,
  stoneR: 0.95, rings: [6, 4, 2, 0.75], stonesPerTeam: 8,
};

export const RINKS = [
  { id: 'glasshouse', name: 'The Glasshouse', town: 'Kirkwall Glass Co.',
    ice: '#dceef2', iceDeep: '#b9d9e4', line: '#7fb2c4', board: '#17384a',
    friction: 3.15, curl: 1.0, pebble: 900,
    note: 'Keen arena ice. Draw weight holds its line; the curl comes late.' },
  { id: 'harbour', name: 'Harbour Shed', town: 'Port Ness Curling Shed',
    ice: '#e8f0e9', iceDeep: '#c4dcc9', line: '#8db59a', board: '#1d4034',
    friction: 3.55, curl: 1.22, pebble: 1250,
    note: 'Heavy harbour ice. Everything curls, and guards sit up proud.' },
  { id: 'aurora', name: 'Aurora Dome', town: 'Troms Night League',
    ice: '#dde6f5', iceDeep: '#b3c4e8', line: '#8498c9', board: '#232c52',
    friction: 2.8, curl: 0.82, pebble: 700,
    note: 'Fast night ice under the dome. A whisper of weight is plenty.' },
];

export const SKIPS = [
  { id: 'mabel', name: 'Mabel Quist', club: 'Harbour Shed', colour: '#0e7c86',
    skill: 0.62, aggression: 0.35, sweep: 0.55,
    style: 'Draws behind guards and waits for you to blink.',
    quote: '"The house is a garden, dear. I just tend it."' },
  { id: 'tomas', name: 'Tomas Rye', club: 'Glasshouse', colour: '#2456a6',
    skill: 0.74, aggression: 0.55, sweep: 0.7,
    style: 'Freezes onto shot stone and dares you to peel him off.',
    quote: '"Touch my stone and we will discuss it all winter."' },
  { id: 'ingrid', name: 'Ingrid Solberg', club: 'Aurora Dome', colour: '#6a3fa0',
    skill: 0.85, aggression: 0.72, sweep: 0.85,
    style: 'Hits first, asks later. Her takeouts arrive with intent.',
    quote: '"A guard is just a stone that has not been hit yet."' },
  { id: 'theo', name: 'Theo Marchand', club: 'Night League', colour: '#b03a5b',
    skill: 0.93, aggression: 0.6, sweep: 0.95,
    style: 'Calls the raise through traffic and makes it look rude.',
    quote: '"I do not aim at stones. I aim at where ends are won."' },
];

// The six calls a skip can make before a delivery. Making your call earns
// call points and builds the streak shown on the scoreboard.
export const CALLED_SHOTS = [
  { id: 'draw', name: 'DRAW', key: '1', points: 2,
    blurb: 'Stop in the house, no contact needed.' },
  { id: 'guard', name: 'GUARD', key: '2', points: 2,
    blurb: 'Stop in front of the house, guarding the line.' },
  { id: 'freeze', name: 'FREEZE', key: '3', points: 4,
    blurb: 'Come to rest touching a stone in the house.' },
  { id: 'takeout', name: 'TAKEOUT', key: '4', points: 3,
    blurb: 'Remove a rival stone from the house.' },
  { id: 'raise', name: 'RAISE', key: '5', points: 5,
    blurb: 'Promote your own stone into counting position.' },
  { id: 'peel', name: 'PEEL', key: '6', points: 3,
    blurb: 'Clear a guard and roll your shooter out too.' },
];

export const END_CHOICES = [4, 6, 10];

export const WEIGHT_NAMES = [
  [0.0, 'guard weight'], [0.32, 'draw weight'], [0.52, 'tee weight'],
  [0.66, 'hack weight'], [0.8, 'firm takeout'], [0.92, 'peel weight'],
];

export function weightNameFor(fraction) {
  let name = WEIGHT_NAMES[0][1];
  for (const [at, label] of WEIGHT_NAMES) if (fraction >= at) name = label;
  return name;
}

export function rinkById(id) { return RINKS.find((r) => r.id === id) || RINKS[0]; }
export function skipById(id) { return SKIPS.find((s) => s.id === id) || SKIPS[1]; }
export function callById(id) { return CALLED_SHOTS.find((c) => c.id === id) || CALLED_SHOTS[0]; }
