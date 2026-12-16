// The twelve Doppel Dioramas worlds: seeded isometric scenes plus their difference sets.
// Pure data and geometry only — no DOM — so the node tests can verify every difference.
import { makeRng, pick, randInt, shuffled } from './rng.js';

export const PANEL_W = 560;
export const PANEL_H = 440;

/** Mutation kinds a difference can take on the right-hand panel. */
export const DIFF_KINDS = [
  'recolor', 'vanish', 'appear', 'shift', 'resize',
  'flip', 'pattern', 'text', 'face', 'shadow',
];

/** Scene catalogue: palette, object mix and sign words per diorama. */
export const SCENES = [
  { id: 'night-market', name: 'Festival Night Market', tag: 'Lanterns, stalls & street snacks',
    sky: ['#1d2a6b', '#7a3b8f'], ground: ['#3b2d5e', '#46356e'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'],
    kinds: ['stall', 'lamp', 'person', 'banner', 'crate', 'sign', 'tree', 'animal'], signs: ['NOODLE', 'TEA 5', 'CAKE', 'OPEN', '9', 'MELON'],
    signsAlt: ['NOODLF', 'TEA 6', 'CAKF', 'OPFN', '6', 'MELOM'], diffs: 11, seed: 101 },
  { id: 'steam-station', name: 'Steam Station', tag: 'Trains, clocks & busy platforms',
    sky: ['#f7b267', '#f4845f'], ground: ['#6b4f3a', '#7d5c44'], accents: ['#c0392b', '#2e6f8e', '#f2c14e', '#5d8a66', '#8e44ad', '#e67e22'],
    kinds: ['vehicle', 'clock', 'person', 'crate', 'lamp', 'sign', 'building', 'banner'], signs: ['EXPRESS', 'TRACK 3', '10:15', 'TICKETS', '7', 'DEPOT'],
    signsAlt: ['EXPRES5', 'TRACK 8', '10:45', 'TICKFTS', '1', 'DEPO7'], diffs: 11, seed: 202 },
  { id: 'coral-aquarium', name: 'Coral Aquarium', tag: 'Fish, bubbles & glass tunnels',
    sky: ['#073b6e', '#0e7c86'], ground: ['#0a5e6e', '#0d6e7d'], accents: ['#ff8fa3', '#ffd166', '#7bf1a8', '#4cc9f0', '#f4a261', '#e9c46a'],
    kinds: ['tank', 'plant', 'animal', 'person', 'sign', 'crate', 'lamp', 'fountain'], signs: ['SHARK', 'CORAL', 'TANK 4', 'DIVE', '12', 'REEF'],
    signsAlt: ['SHARK', 'CORAL', 'TANK 9', 'DIVE', '17', 'REEF'], diffs: 11, seed: 303 },
  { id: 'glasshouse', name: 'Botanical Glasshouse', tag: 'Palms, orchids & misty paths',
    sky: ['#b8e6c9', '#5aa469'], ground: ['#3f7a4e', '#4c8a5c'], accents: ['#ff6b9d', '#ffd93d', '#6bcbef', '#ff8c42', '#c77dff', '#95d5b2'],
    kinds: ['plant', 'tree', 'fountain', 'person', 'animal', 'sign', 'crate', 'lamp'], signs: ['ORCHID', 'PALM', 'FERN 2', 'SEEDS', '5', 'MIST'],
    signsAlt: ['ORCHID', 'PALM', 'FERN 7', 'SEEDS', '9', 'MIST'], diffs: 11, seed: 404 },
  { id: 'clock-square', name: 'Clock Tower Square', tag: 'Bells, pigeons & market rows',
    sky: ['#8ecae6', '#219ebc'], ground: ['#9c6644', '#b07d4f'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#f72585', '#fb8500'],
    kinds: ['clock', 'building', 'stall', 'person', 'animal', 'tree', 'lamp', 'sign'], signs: ['BAKERY', '12:00', 'FLOWERS', 'CAFE', '3', 'SQUARE'],
    signsAlt: ['BAKERY', '12:30', 'FLOWERS', 'CAFE', '8', 'SQUARE'], diffs: 10, seed: 505 },
  { id: 'harbor', name: 'Harbor Boats', tag: 'Sails, gulls & bobbing hulls',
    sky: ['#90e0ef', '#00b4d8'], ground: ['#0077b6', '#0096c7'], accents: ['#ef476f', '#ffd166', '#06d6a0', '#ffffff', '#f78c6b', '#4361ee'],
    kinds: ['boat', 'person', 'animal', 'crate', 'lamp', 'sign', 'banner', 'building'], signs: ['PIER 1', 'FISH', 'SAILS', 'TIDE 4', '2', 'DOCKS'],
    signsAlt: ['PIER 1', 'FISH', 'SAILS', 'TIDE 9', '7', 'DOCKS'], diffs: 10, seed: 606 },
  { id: 'bakery-street', name: 'Bakery Street', tag: 'Ovens, loaves & morning queues',
    sky: ['#ffe5b4', '#ffb4a2'], ground: ['#b5835a', '#c69468'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#9d4edd', '#ff8c42', '#4cc9f0'],
    kinds: ['building', 'stall', 'person', 'sign', 'crate', 'tree', 'lamp', 'animal'], signs: ['BREAD', 'OVEN 2', 'PIES', 'CAKE 8', '4', 'FRESH'],
    signsAlt: ['BREAD', 'OVEN 5', 'PIES', 'CAKE 3', '9', 'FRESH'], diffs: 10, seed: 707 },
  { id: 'observatory', name: 'Observatory Hill', tag: 'Telescopes, domes & star charts',
    sky: ['#0b1026', '#2b2d5c'], ground: ['#232946', '#2e3357'], accents: ['#ffd166', '#4cc9f0', '#e0aaff', '#7bf1a8', '#ff8fa3', '#ffffff'],
    kinds: ['telescope', 'building', 'person', 'sign', 'lamp', 'tree', 'crate', 'banner'], signs: ['STARS', 'MOON 3', 'COMET', 'ORBIT', '11', 'NOVA'],
    signsAlt: ['STARS', 'MOON 8', 'COMET', 'ORBIT', '14', 'NOVA'], diffs: 10, seed: 808 },
  { id: 'library', name: 'Grand Library', tag: 'Shelves, ladders & reading lamps',
    sky: ['#5c3d2e', '#8a5a3b'], ground: ['#6f4e37', '#7d5a40'], accents: ['#e63946', '#ffd166', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0'],
    kinds: ['shelf', 'person', 'lamp', 'sign', 'crate', 'animal', 'plant', 'clock'], signs: ['MAPS', 'POEMS', 'A-Z', 'READ 6', '1', 'ATLAS'],
    signsAlt: ['MAPS', 'POEMS', 'A-Z', 'READ 9', '7', 'ATLAS'], diffs: 10, seed: 909 },
  { id: 'carnival', name: 'Carnival Midway', tag: 'Ferris wheel, prizes & popcorn',
    sky: ['#ff9e7d', '#d65db1'], ground: ['#7b4b94', '#8a5aa5'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ff8c42', '#ffffff'],
    kinds: ['ride', 'stall', 'person', 'banner', 'animal', 'sign', 'lamp', 'crate'], signs: ['PRIZES', 'RING 5', 'POPCORN', 'DARTS', '10', 'FUN'],
    signsAlt: ['PRIZES', 'RING 2', 'POPCORN', 'DARTS', '16', 'FUN'], diffs: 10, seed: 1010 },
  { id: 'mini-zoo', name: 'Mini Zoo', tag: 'Pandas, penguins & keeper paths',
    sky: ['#caf0f8', '#90e0ef'], ground: ['#74c69d', '#85d1ab'], accents: ['#ef476f', '#ffd166', '#4361ee', '#ff8c42', '#06d6a0', '#9d4edd'],
    kinds: ['animal', 'tree', 'person', 'fountain', 'sign', 'crate', 'plant', 'lamp'], signs: ['PANDA', 'PENGUIN', 'ZEBRA', 'FEED 2', '6', 'OTTER'],
    signsAlt: ['PANDA', 'PENGUIN', 'ZEBRA', 'FEED 5', '9', 'OTTER'], diffs: 10, seed: 1111 },
  { id: 'toy-workshop', name: 'Toy Workshop', tag: 'Robots, trains & paint pots',
    sky: ['#ffe8d6', '#ffb4a2'], ground: ['#a9714b', '#ba7f56'], accents: ['#e63946', '#4361ee', '#ffd166', '#06d6a0', '#f72585', '#4cc9f0'],
    kinds: ['building', 'crate', 'person', 'animal', 'sign', 'vehicle', 'lamp', 'plant'], signs: ['TOYS', 'PAINT 3', 'ROBOT', 'TRAINS', '8', 'KITES'],
    signsAlt: ['TOYS', 'PAINT 6', 'ROBOT', 'TRAINS', '3', 'KITES'], diffs: 10, seed: 1212 },
];

/** Total declared differences across the campaign. */
export function totalDifferences() {
  return SCENES.reduce((sum, scene) => sum + scene.diffs, 0);
}

/** Challenge target per level: finish inside the seconds at the accuracy. */
export function challengeFor(sceneIndex) {
  return { seconds: Math.max(75, 150 - sceneIndex * 6), accuracy: 0.9 };
}

/** Campaign time limit in seconds for a level. */
export function timeLimitFor(sceneIndex) {
  return Math.max(90, 180 - sceneIndex * 7);
}

const BACK_KINDS = ['building', 'clock', 'telescope', 'ride', 'shelf', 'tank', 'boat', 'vehicle'];
const FRONT_KINDS = ['person', 'animal', 'crate', 'plant'];

/** Build one object record at a panel position. */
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
  };
}

/** Radius a tap must land inside to count as finding this object's difference. */
export function objectRadius(object) {
  const base = { building: 40, clock: 38, ride: 46, telescope: 36, vehicle: 38, boat: 38, shelf: 36, tank: 38 }[object.kind] || 27;
  return Math.round(base * object.scale);
}

/**
 * Build a full scene: ~50 layered objects plus its difference set.
 * `seedOverride` (Daily mode) reshuffles layout and difference picks deterministically.
 */
export function buildScene(sceneIndex, seedOverride) {
  const theme = SCENES[sceneIndex % SCENES.length];
  const rng = makeRng(seedOverride === undefined ? theme.seed : theme.seed * 31 + seedOverride);
  const objects = [];

  // Back skyline: tall anchors across the top band.
  const backKinds = theme.kinds.filter((k) => BACK_KINDS.includes(k));
  for (let i = 0; i < 5; i += 1) {
    const kind = backKinds.length ? backKinds[i % backKinds.length] : 'building';
    objects.push(makeObject(rng, theme, kind, 62 + i * 108 + randInt(rng, -12, 12), 118 + randInt(rng, -8, 10), 1.05));
  }
  // Mid band: stalls, trees, lamps, signs, fountains, banners.
  const midKinds = theme.kinds.filter((k) => !BACK_KINDS.includes(k) && !FRONT_KINDS.includes(k));
  for (let i = 0; i < 14; i += 1) {
    const kind = midKinds.length ? pick(rng, midKinds) : 'tree';
    objects.push(makeObject(rng, theme, kind, 40 + (i % 7) * 76 + randInt(rng, -14, 14), 205 + Math.floor(i / 7) * 62 + randInt(rng, -10, 10), 0.95));
  }
  // Front band: people, animals, crates, plants — the lively foreground.
  const frontKinds = theme.kinds.filter((k) => FRONT_KINDS.includes(k));
  for (let i = 0; i < 22; i += 1) {
    const kind = frontKinds.length ? pick(rng, frontKinds) : 'person';
    objects.push(makeObject(rng, theme, kind, 34 + (i % 8) * 68 + randInt(rng, -16, 16), 318 + Math.floor(i / 8) * 44 + randInt(rng, -8, 8), 0.9));
  }
  // Scatter fillers so no corner of the diorama sits empty.
  for (let i = 0; i < 12; i += 1) {
    objects.push(makeObject(rng, theme, pick(rng, theme.kinds), randInt(rng, 30, PANEL_W - 30), randInt(rng, 150, PANEL_H - 26), 0.8));
  }
  objects.sort((a, b) => a.y - b.y);

  // Difference picks: spread apart so the hunt crosses the whole panel.
  const order = shuffled(rng, objects.map((_, i) => i));
  const chosen = [];
  for (const index of order) {
    if (chosen.length >= theme.diffs) break;
    const candidate = objects[index];
    const crowded = chosen.some((c) => Math.hypot(objects[c].x - candidate.x, objects[c].y - candidate.y) < 74);
    if (!crowded) chosen.push(index);
  }
  for (const index of order) {
    if (chosen.length >= theme.diffs) break;
    if (!chosen.includes(index)) chosen.push(index);
  }

  // Kinds each object family can visibly perform, so no difference is invisible:
  // faces need people or animals, text needs a sign-bearing object, and so on.
  const capable = {
    face: ['person', 'animal'],
    text: ['sign', 'building', 'stall', 'shelf'],
    flip: ['boat', 'animal', 'vehicle', 'telescope', 'person'],
    pattern: ['stall', 'building', 'person', 'shelf', 'banner', 'vehicle'],
  };
  const kindUse = new Map(DIFF_KINDS.map((kind) => [kind, 0]));
  const kindFor = (object, n) => {
    const rotated = DIFF_KINDS.map((_, step) => DIFF_KINDS[(n + sceneIndex + step) % DIFF_KINDS.length]);
    const compatible = rotated.filter((candidate) => {
      const allowed = capable[candidate];
      return !allowed || allowed.includes(object.kind);
    });
    compatible.sort((a, b) => kindUse.get(a) - kindUse.get(b));
    const chosenKind = compatible[0] || 'recolor';
    kindUse.set(chosenKind, kindUse.get(chosenKind) + 1);
    return chosenKind;
  };

  const diffs = chosen.map((objectIndex, n) => {
    const object = objects[objectIndex];
    const kind = kindFor(object, n);
    if (kind === 'text' && object.signAlt === object.sign) {
      const pair = theme.signs.findIndex((word, i) => theme.signsAlt[i] !== word);
      if (pair >= 0) {
        object.sign = theme.signs[pair];
        object.signAlt = theme.signsAlt[pair];
      }
    }
    const diff = { id: n, objectIndex, kind, x: object.x, y: object.y, r: objectRadius(object) };
    if (kind === 'appear') {
      diff.extra = makeObject(rng, theme, pick(rng, ['animal', 'crate', 'plant', 'person']), object.x + 26, object.y + 8, 0.85);
      diff.x = diff.extra.x;
      diff.y = diff.extra.y;
      diff.r = objectRadius(diff.extra);
    }
    if (kind === 'shift') diff.x = object.x + 8;
    return diff;
  });

  return { theme, sceneIndex, objects, diffs };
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
