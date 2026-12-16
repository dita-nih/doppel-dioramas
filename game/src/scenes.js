// The twenty Postcard Twins scenes: one giant illustrated subject per
// postcard plus a handful of large props, and their difference sets. Pure
// data and geometry only — no DOM — so the node tests can verify every
// difference, every mutation kind and every tap radius.
import { makeRng, pick, randInt, shuffled } from './rng.js';
import { MUTATION_IDS, canMutate } from './mutations.js';

export const PANEL_W = 560;
export const PANEL_H = 505;

/** The twenty mutation ids, re-exported for tests and the Journal. */
export const DIFF_KINDS = MUTATION_IDS;

/**
 * Postcard catalogue: one giant hero subject, a tight 5-6 colour palette,
 * sky and ground bands, sign words and the hero's signature mutation.
 * Difference counts escalate 10 to 15 across the route (270 total), and
 * every postcard carries a sign, a face and a lamp so text, face and glow
 * mutations always have a stage.
 */
export const SCENES = [
  { id: 'lighthouse', name: 'Lighthouse Point', tag: 'One beam, two skies', hero: 'lighthouse', heroDiff: 'beam', mood: 'dusk',
    sky: ['#2b3a67', '#f2a65a'], ground: ['#1d3557', '#2a6f97'], accents: ['#e63946', '#f1fa8c', '#ffffff', '#ffd166', '#4cc9f0'],
    signs: ['LIGHT 3', 'POINT', 'TIDE 9', 'KEEPER', '7'], signsAlt: ['LIGHT 8', 'POINT', 'TIDE 4', 'KEEPER', '2'], diffs: 10, seed: 1101 },
  { id: 'whale', name: 'Whale Bay', tag: 'A giant tail over calm water', hero: 'whale', heroDiff: 'silhouette', mood: 'day',
    sky: ['#a8dadc', '#457b9d'], ground: ['#1d6f8e', '#2a9d8f'], accents: ['#4361ee', '#ffd166', '#ef476f', '#ffffff', '#06d6a0'],
    signs: ['WHALE', 'BAY 2', 'SPOUT', 'DEEP 6', '4'], signsAlt: ['WHALE', 'BAY 7', 'SPOUT', 'DEEP 1', '9'], diffs: 12, seed: 1202 },
  { id: 'train', name: 'Sunset Express', tag: 'Count the cars, mind the lamp', hero: 'train', heroDiff: 'count', mood: 'dusk',
    sky: ['#f7b267', '#d65d39'], ground: ['#5c4033', '#7a5c48'], accents: ['#c0392b', '#2e6f8e', '#f2c14e', '#5d8a66', '#ffffff'],
    signs: ['EXPRESS', 'TRACK 3', '10:15', 'DEPOT', '7'], signsAlt: ['EXPRES5', 'TRACK 8', '10:45', 'DEPO7', '1'], diffs: 12, seed: 1303 },
  { id: 'balloon', name: 'Balloon Valley', tag: 'One balloon fills the sky', hero: 'balloon', heroDiff: 'recolor', mood: 'day',
    sky: ['#90e0ef', '#caf0f8'], ground: ['#5aa469', '#74bd82'], accents: ['#e63946', '#ffd166', '#4361ee', '#06d6a0', '#f72585'],
    signs: ['BALLOON', 'FLY 5', 'WIND', 'UP 2', '8'], signsAlt: ['BALLOON', 'FLY 9', 'WIND', 'UP 7', '3'], diffs: 12, seed: 1404 },
  { id: 'windmill', name: 'Windmill Fields', tag: 'Blades that point elsewhere', hero: 'windmill', heroDiff: 'direction', mood: 'day',
    sky: ['#b8e6c9', '#eaf6ec'], ground: ['#7fb069', '#a7c957'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#ffffff', '#4361ee'],
    signs: ['MILL 4', 'WHEAT', 'TULIP', 'BREEZE', '6'], signsAlt: ['MILL 9', 'WHEAT', 'TULIP', 'BREEZE', '1'], diffs: 13, seed: 1505 },
  { id: 'ship', name: 'Tall Ship Harbor', tag: 'Sails, flags and reflections', hero: 'ship', heroDiff: 'flip', mood: 'day',
    sky: ['#8ecae6', '#219ebc'], ground: ['#0077b6', '#00a8cc'], accents: ['#ef476f', '#ffd166', '#06d6a0', '#ffffff', '#4361ee'],
    signs: ['PIER 1', 'SAILS', 'TIDE 4', 'ANCHOR', '2'], signsAlt: ['PIER 7', 'SAILS', 'TIDE 9', 'ANCHOR', '5'], diffs: 13, seed: 1606 },
  { id: 'volcano', name: 'Ember Volcano', tag: 'Smoke rings over ash roofs', hero: 'volcano', heroDiff: 'weather', mood: 'dusk',
    sky: ['#3d0c02', '#b23a1d'], ground: ['#4a2c20', '#6b4226'], accents: ['#ffb703', '#fb8500', '#ef476f', '#ffd166', '#e63946'],
    signs: ['EMBER', 'HOT 7', 'LAVA', 'ASH 2', '4'], signsAlt: ['EMBER', 'HOT 3', 'LAVA', 'ASH 9', '8'], diffs: 13, seed: 1707 },
  { id: 'bridge', name: 'Lantern Bridge', tag: 'A bridge of lit windows', hero: 'bridge', heroDiff: 'lit-window', mood: 'night',
    sky: ['#1d2a6b', '#4a3b8f'], ground: ['#14213d', '#1d3557'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ffffff'],
    signs: ['BRIDGE', 'LANTERN', 'RIVER 6', 'CROSS', '9'], signsAlt: ['BRIDGE', 'LANTERN', 'RIVER 1', 'CROSS', '4'], diffs: 13, seed: 1808 },
  { id: 'ferris', name: 'Ferris Wheel Fair', tag: 'Gondolas over the midway', hero: 'ferris', heroDiff: 'count', mood: 'dusk',
    sky: ['#ff9e7d', '#d65db1'], ground: ['#5b3a8e', '#7b4b94'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ffffff'],
    signs: ['FAIR', 'RING 5', 'POPCORN', 'WHEEL', '10'], signsAlt: ['FAIR', 'RING 2', 'POPCORN', 'WHEEL', '16'], diffs: 13, seed: 1909 },
  { id: 'castle', name: 'Castle on the Hill', tag: 'Flags, towers and a giant gate', hero: 'castle', heroDiff: 'stamp', mood: 'day',
    sky: ['#a8dadc', '#f1faee'], ground: ['#5aa469', '#3f7a4e'], accents: ['#e63946', '#ffd166', '#4361ee', '#9d4edd', '#ffffff'],
    signs: ['CASTLE', 'GATE 3', 'ROYAL', 'TOWER', '5'], signsAlt: ['CASTLE', 'GATE 8', 'ROYAL', 'TOWER', '9'], diffs: 13, seed: 2010 },
  { id: 'elephant', name: 'Elephant Parade', tag: 'One elephant, many hats', hero: 'elephant', heroDiff: 'accessory', mood: 'day',
    sky: ['#ffe5b4', '#ffb4a2'], ground: ['#b5835a', '#cf9a6c'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#9d4edd', '#4361ee'],
    signs: ['PARADE', 'TRUNK', 'DRUM 4', 'STEP', '6'], signsAlt: ['PARADE', 'TRUNK', 'DRUM 9', 'STEP', '2'], diffs: 14, seed: 2111 },
  { id: 'rocket', name: 'Rocket Launch', tag: 'Countdown over the pad', hero: 'rocket', heroDiff: 'beam', mood: 'night',
    sky: ['#0b1026', '#2b2d5c'], ground: ['#232946', '#363b66'], accents: ['#e63946', '#ffd166', '#4cc9f0', '#ffffff', '#06d6a0'],
    signs: ['LIFT OFF', 'PAD 9', 'ORBIT', 'STAR 3', '11'], signsAlt: ['LIFT OFF', 'PAD 4', 'ORBIT', 'STAR 8', '14'], diffs: 14, seed: 2212 },
  { id: 'turtle', name: 'Giant Turtle Isle', tag: 'A shell you can sail on', hero: 'turtle', heroDiff: 'pattern', mood: 'day',
    sky: ['#90e0ef', '#caf0f8'], ground: ['#2a9d8f', '#57cc99'], accents: ['#06d6a0', '#ffd166', '#ef476f', '#4361ee', '#ffffff'],
    signs: ['ISLE', 'SHELL 6', 'SLOW', 'LAGOON', '3'], signsAlt: ['ISLE', 'SHELL 1', 'SLOW', 'LAGOON', '8'], diffs: 14, seed: 2313 },
  { id: 'clocktower', name: 'Clock Tower Square', tag: 'What time is it, twice?', hero: 'clocktower', heroDiff: 'direction', mood: 'day',
    sky: ['#8ecae6', '#eaf6ec'], ground: ['#9c6644', '#b98556'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#ffffff'],
    signs: ['BAKERY', '12:00', 'CAFE', 'BELL 3', '8'], signsAlt: ['BAKERY', '12:30', 'CAFE', 'BELL 8', '3'], diffs: 14, seed: 2414 },
  { id: 'octopus', name: 'Octopus Reef', tag: 'Eight arms, one reef', hero: 'octopus', heroDiff: 'count', mood: 'underwater',
    sky: ['#073b6e', '#0e7c86'], ground: ['#0a5e6e', '#128091'], accents: ['#ff8fa3', '#ffd166', '#7bf1a8', '#4cc9f0', '#f4a261'],
    signs: ['REEF', 'TANK 4', 'DIVE', 'CORAL', '12'], signsAlt: ['REEF', 'TANK 9', 'DIVE', 'CORAL', '17'], diffs: 15, seed: 2515 },
  { id: 'pyramid', name: 'Pyramid Dunes', tag: 'A camel, a sun, a shadow', hero: 'pyramid', heroDiff: 'shadow', mood: 'day',
    sky: ['#ffe29a', '#ffa62b'], ground: ['#e9c46a', '#d9a441'], accents: ['#e63946', '#2a9d8f', '#4361ee', '#ffffff', '#f72585'],
    signs: ['DUNES', 'OASIS 5', 'CAMEL', 'SUN 8', '12'], signsAlt: ['DUNES', 'OASIS 2', 'CAMEL', 'SUN 3', '17'], diffs: 15, seed: 2616 },
  { id: 'tram', name: 'Rainy Tram Street', tag: 'Wet rails and neon puddles', hero: 'tram', heroDiff: 'reflection', mood: 'rain',
    sky: ['#3a506b', '#6b8cae'], ground: ['#2f3e55', '#43597a'], accents: ['#ffd166', '#ef476f', '#4cc9f0', '#06d6a0', '#ffffff'],
    signs: ['TRAM 5', 'STOP', 'LINE 9', 'CAFE', '6'], signsAlt: ['TRAM 2', 'STOP', 'LINE 4', 'CAFE', '1'], diffs: 15, seed: 2717 },
  { id: 'mushroom', name: 'Mushroom Hollow', tag: 'One glowcap towers over all', hero: 'mushroom', heroDiff: 'glow', mood: 'night',
    sky: ['#123524', '#2e6f4e'], ground: ['#1e4d33', '#2c6644'], accents: ['#ff8fa3', '#ffd166', '#7bf1a8', '#e0aaff', '#4cc9f0'],
    signs: ['SPORES', 'CAP 4', 'GLOW', 'FERN 8', '2'], signsAlt: ['SPORES', 'CAP 9', 'GLOW', 'FERN 3', '6'], diffs: 15, seed: 2818 },
  { id: 'kite', name: 'Giant Kite Field', tag: 'A kite bigger than the hill', hero: 'kite', heroDiff: 'flip', mood: 'day',
    sky: ['#a8dadc', '#457b9d'], ground: ['#5aa469', '#74bd82'], accents: ['#e63946', '#ffd166', '#f72585', '#4cc9f0', '#fb8500'],
    signs: ['KITES', 'WIND 4', 'FLY', 'TAIL 7', '5'], signsAlt: ['KITES', 'WIND 9', 'FLY', 'TAIL 2', '9'], diffs: 15, seed: 2919 },
  { id: 'sundial', name: 'Solar Sundial Plaza', tag: 'Noon shadows, twice told', hero: 'sundial', heroDiff: 'direction', mood: 'day',
    sky: ['#ffe29a', '#ffd166'], ground: ['#b07d4f', '#c99668'], accents: ['#e63946', '#2a9d8f', '#4361ee', '#f72585', '#ffffff'],
    signs: ['NOON', 'SUN 8', 'DIAL', 'SHADOW', '12'], signsAlt: ['NOON', 'SUN 3', 'DIAL', 'SHADOW', '17'], diffs: 15, seed: 3020 },
];

/** Total declared differences across the twenty-postcard route. */
export function totalDifferences() {
  return SCENES.reduce((sum, scene) => sum + scene.diffs, 0);
}

/** Total campaign stars on offer: three per postcard, sixty in all. */
export function totalStars() {
  return SCENES.length * 3;
}

/** Total collectible stamps: one per finished postcard. */
export function totalStamps() {
  return SCENES.length;
}

/** Sneaky meter for a postcard: 1 (gentle) to 5 (fiendish), shown on the route. */
export function sneakyFor(sceneIndex) {
  return Math.min(5, 1 + Math.floor(sceneIndex / 4));
}

/** Sneaky meter as filled and empty dots for canvas text. */
export function sneakyDots(sceneIndex) {
  const level = sneakyFor(sceneIndex);
  return '●'.repeat(level) + '○'.repeat(5 - level);
}

/** Challenge target per level: finish inside the seconds at the accuracy. */
export function challengeFor(sceneIndex) {
  return { seconds: Math.max(70, 160 - sceneIndex * 5), accuracy: 0.9 };
}

/** Campaign time limit in seconds for a level. */
export function timeLimitFor(sceneIndex) {
  return Math.max(100, 200 - sceneIndex * 5);
}

/** Large prop slots around the giant hero: kind plus panel anchor. */
const PROP_SLOTS = [
  ['sun', 76, 80], ['cloud', 452, 74], ['banner', 280, 58], ['bird', 492, 150],
  ['flag', 64, 196], ['sign', 70, 330], ['house', 486, 316], ['tree', 78, 428],
  ['lamp', 494, 428], ['person', 176, 438], ['animal', 384, 438], ['crate', 280, 450],
  ['boat', 452, 436], ['tree', 120, 250], ['cloud', 150, 128],
];

/** Build one object record at a panel position, with every mutation field. */
function makeObject(rng, theme, kind, x, y, scale) {
  const signIndex = randInt(rng, 0, theme.signs.length - 1);
  return {
    kind,
    x: Math.round(x),
    y: Math.round(y),
    scale,
    color: pick(rng, theme.accents),
    colorAlt: pick(rng, theme.accents),
    variant: randInt(rng, 0, 3),
    pattern: randInt(rng, 0, 2),
    face: randInt(rng, 0, 2),
    flip: rng() < 0.5,
    sign: theme.signs[signIndex],
    signAlt: theme.signsAlt[signIndex],
    phase: randInt(rng, 0, 360),
    count: randInt(rng, 3, 7),
    lit: randInt(rng, 0, 9),
    accessory: randInt(rng, 0, 2),
    reflect: rng() < 0.5,
    glow: rng() < 0.5,
    direction: randInt(rng, 0, 3),
    beam: rng() < 0.6,
    stamp: 0,
    weather: 0,
  };
}

/** Radius a tap must land inside to count as finding this object's difference. */
export function objectRadius(object) {
  if (object.kind === 'hero') return 118;
  const base = {
    sun: 46, cloud: 52, banner: 56, bird: 40, flag: 48, sign: 52,
    house: 56, tree: 50, lamp: 44, person: 42, animal: 44, crate: 46, boat: 52,
  }[object.kind] || 44;
  return Math.round(base * object.scale);
}

/**
 * Build one postcard: the giant hero dead centre plus fifteen large props
 * around the edges — sixteen big objects, no confetti — plus its difference
 * set. The hero always hosts its signature mutation; the remaining kinds
 * rotate through the twenty-kind catalogue so every postcard uses at least
 * ten distinct mutation kinds and the route covers all twenty.
 * `seedOverride` (Daily mode) reshuffles layout and picks deterministically.
 */
export function buildScene(sceneIndex, seedOverride) {
  const theme = SCENES[sceneIndex % SCENES.length];
  const rng = makeRng(seedOverride === undefined ? theme.seed : theme.seed * 31 + seedOverride);
  const objects = [];

  const hero = makeObject(rng, theme, 'hero', 280, 288, 2.6);
  hero.beam = true;
  objects.push(hero);
  for (const [kind, x, y] of PROP_SLOTS) {
    objects.push(makeObject(rng, theme, kind, x + randInt(rng, -8, 8), y + randInt(rng, -6, 6), 1.25));
  }
  objects.sort((a, b) => a.y - b.y);
  const heroIndex = objects.indexOf(hero);

  // Mutation kinds for this postcard: the hero's signature first, then a
  // rotated walk through the catalogue, all distinct.
  const kinds = [theme.heroDiff];
  for (let step = 1; kinds.length < theme.diffs && step <= MUTATION_IDS.length * 2; step += 1) {
    const candidate = MUTATION_IDS[(sceneIndex * 7 + step * 3) % MUTATION_IDS.length];
    if (!kinds.includes(candidate)) kinds.push(candidate);
  }

  // Assign each kind to a compatible unused object, spread across the panel.
  // Restrictive kinds (few capable objects) are placed first so a scarce
  // stage like the house is never stolen by a kind that fits anywhere.
  const capableCount = (kind) => objects.filter((o, idx) => idx !== heroIndex && canMutate(o.kind, kind)).length;
  const ordered = [kinds[0], ...kinds.slice(1).sort((x, y) => capableCount(x) - capableCount(y))];
  const used = new Set();
  const diffs = [];
  ordered.forEach((kind, n) => {
    let objectIndex = -1;
    if (n === 0) {
      objectIndex = heroIndex;
    } else {
      const order = shuffled(rng, objects.map((_, i) => i));
      let bestScore = -Infinity;
      for (const index of order) {
        if (used.has(index) || index === heroIndex) continue;
        if (!canMutate(objects[index].kind, kind)) continue;
        const near = diffs.reduce((m, d) => Math.min(m, Math.hypot(objects[index].x - d.x, objects[index].y - d.y)), 999);
        const score = near + rng() * 30;
        if (score > bestScore) { bestScore = score; objectIndex = index; }
      }
      if (objectIndex < 0) objectIndex = order.find((i) => !used.has(i) && i !== heroIndex) ?? heroIndex;
    }
    used.add(objectIndex);
    const object = objects[objectIndex];
    if (kind === 'text' && object.signAlt === object.sign) {
      const pair = theme.signs.findIndex((word, i) => theme.signsAlt[i] !== word);
      if (pair >= 0) {
        object.sign = theme.signs[pair];
        object.signAlt = theme.signsAlt[pair];
      }
    }
    const diff = { id: n, objectIndex, kind, x: object.x, y: object.y, r: objectRadius(object) };
    if (kind === 'appear') {
      const extraX = object.x > PANEL_W - 110 ? object.x - 52 : object.x + 44;
      diff.extra = makeObject(rng, theme, pick(rng, ['animal', 'crate', 'person', 'bird']), extraX, object.y + 8, 1.2);
      diff.x = diff.extra.x;
      diff.y = diff.extra.y;
      diff.r = objectRadius(diff.extra);
    }
    if (kind === 'shift') diff.x = object.x + 15;
    if (kind === 'beam' && object.kind === 'hero') { diff.x = object.x; diff.y = object.y - 90; diff.r = 92; }
    if (kind === 'beam' && object.kind !== 'hero') diff.r = Math.max(62, diff.r);
    diffs.push(diff);
  });

  return { theme, sceneIndex, objects, diffs, heroIndex };
}

/** The difference whose tap radius covers a panel point, or null. */
export function diffAt(scene, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const diff of scene.diffs) {
    const distance = Math.hypot(diff.x - x, diff.y - y);
    if (distance <= diff.r && distance < bestDistance) {
      best = diff;
      bestDistance = distance;
    }
  }
  return best;
}

/** Quadrant (0 top-left .. 3 bottom-right) a panel point falls in, for Pulse hints. */
export function quadrantOf(x, y) {
  return (y >= PANEL_H / 2 ? 2 : 0) + (x >= PANEL_W / 2 ? 1 : 0);
}
