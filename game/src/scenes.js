// The eighteen layered Doppel Dioramas II worlds: seeded scenes plus their
// difference sets. Pure data and geometry only — no DOM — so the node tests
// can verify every difference, every mutation kind and every tap radius.
import { makeRng, pick, randInt, shuffled } from './rng.js';
import { MUTATION_IDS, canMutate } from './mutations.js';

export const PANEL_W = 560;
export const PANEL_H = 505;

/** The sixteen mutation ids, re-exported for tests and the Journal. */
export const DIFF_KINDS = MUTATION_IDS;

/**
 * Scene catalogue: palette, sky mood, object mix and sign words per world.
 * Difference counts escalate 10 to 15 across the campaign (224 total), and
 * every world carries a sign, a face and a lamp so text, face and glow
 * mutations always have a stage.
 */
export const SCENES = [
  { id: 'night-market', name: 'Festival Night Market', tag: 'Lanterns, stalls & street snacks', mood: 'night',
    sky: ['#1d2a6b', '#7a3b8f'], ground: ['#3b2d5e', '#4c3a75'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'],
    kinds: ['stall', 'lamp', 'person', 'banner', 'crate', 'sign', 'tree', 'animal'], signs: ['NOODLE', 'TEA 5', 'CAKE', 'OPEN', '9', 'MELON'],
    signsAlt: ['NOODLF', 'TEA 6', 'CAKF', 'OPFN', '6', 'MELOM'], diffs: 10, seed: 101 },
  { id: 'steam-station', name: 'Steam Station', tag: 'Trains, clocks & busy platforms', mood: 'dusk',
    sky: ['#f7b267', '#f4845f'], ground: ['#6b4f3a', '#85644a'], accents: ['#c0392b', '#2e6f8e', '#f2c14e', '#5d8a66', '#8e44ad', '#e67e22'],
    kinds: ['vehicle', 'clock', 'person', 'crate', 'lamp', 'sign', 'building', 'banner'], signs: ['EXPRESS', 'TRACK 3', '10:15', 'TICKETS', '7', 'DEPOT'],
    signsAlt: ['EXPRES5', 'TRACK 8', '10:45', 'TICKFTS', '1', 'DEPO7'], diffs: 10, seed: 202 },
  { id: 'coral-aquarium', name: 'Coral Aquarium', tag: 'Fish, bubbles & glass tunnels', mood: 'underwater',
    sky: ['#073b6e', '#0e7c86'], ground: ['#0a5e6e', '#0f7d8c'], accents: ['#ff8fa3', '#ffd166', '#7bf1a8', '#4cc9f0', '#f4a261', '#e9c46a'],
    kinds: ['tank', 'plant', 'animal', 'person', 'sign', 'crate', 'lamp', 'fountain'], signs: ['SHARK', 'CORAL', 'TANK 4', 'DIVE', '12', 'REEF'],
    signsAlt: ['SHARK', 'CORAL', 'TANK 9', 'DIVE', '17', 'REEF'], diffs: 11, seed: 303 },
  { id: 'glasshouse', name: 'Botanical Glasshouse', tag: 'Palms, orchids & misty paths', mood: 'day',
    sky: ['#b8e6c9', '#5aa469'], ground: ['#3f7a4e', '#57955f'], accents: ['#ff6b9d', '#ffd93d', '#6bcbef', '#ff8c42', '#c77dff', '#95d5b2'],
    kinds: ['plant', 'tree', 'fountain', 'person', 'animal', 'sign', 'crate', 'lamp'], signs: ['ORCHID', 'PALM', 'FERN 2', 'SEEDS', '5', 'MIST'],
    signsAlt: ['ORCHID', 'PALM', 'FERN 7', 'SEEDS', '9', 'MIST'], diffs: 11, seed: 404 },
  { id: 'clock-square', name: 'Clock Tower Square', tag: 'Bells, pigeons & market rows', mood: 'day',
    sky: ['#8ecae6', '#219ebc'], ground: ['#9c6644', '#b98556'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#f72585', '#fb8500'],
    kinds: ['clock', 'building', 'stall', 'person', 'animal', 'tree', 'lamp', 'sign'], signs: ['BAKERY', '12:00', 'FLOWERS', 'CAFE', '3', 'SQUARE'],
    signsAlt: ['BAKERY', '12:30', 'FLOWERS', 'CAFE', '8', 'SQUARE'], diffs: 11, seed: 505 },
  { id: 'harbor', name: 'Paper Crane Harbor', tag: 'Sails, cranes & bobbing hulls', mood: 'day',
    sky: ['#90e0ef', '#00b4d8'], ground: ['#0077b6', '#00a8cc'], accents: ['#ef476f', '#ffd166', '#06d6a0', '#ffffff', '#f78c6b', '#4361ee'],
    kinds: ['boat', 'person', 'animal', 'crate', 'lamp', 'sign', 'banner', 'building'], signs: ['PIER 1', 'FISH', 'SAILS', 'TIDE 4', '2', 'DOCKS'],
    signsAlt: ['PIER 1', 'FISH', 'SAILS', 'TIDE 9', '7', 'DOCKS'], diffs: 12, seed: 606 },
  { id: 'bakery-street', name: 'Bakery Street', tag: 'Ovens, loaves & morning queues', mood: 'dusk',
    sky: ['#ffe5b4', '#ffb4a2'], ground: ['#b5835a', '#cf9a6c'], accents: ['#e63946', '#ffb703', '#2a9d8f', '#9d4edd', '#ff8c42', '#4cc9f0'],
    kinds: ['building', 'stall', 'person', 'sign', 'crate', 'tree', 'lamp', 'animal'], signs: ['BREAD', 'OVEN 2', 'PIES', 'CAKE 8', '4', 'FRESH'],
    signsAlt: ['BREAD', 'OVEN 5', 'PIES', 'CAKE 3', '9', 'FRESH'], diffs: 12, seed: 707 },
  { id: 'observatory', name: 'Observatory Hill', tag: 'Telescopes, domes & star charts', mood: 'night',
    sky: ['#0b1026', '#2b2d5c'], ground: ['#232946', '#363b66'], accents: ['#ffd166', '#4cc9f0', '#e0aaff', '#7bf1a8', '#ff8fa3', '#ffffff'],
    kinds: ['telescope', 'building', 'person', 'sign', 'lamp', 'tree', 'crate', 'banner'], signs: ['STARS', 'MOON 3', 'COMET', 'ORBIT', '11', 'NOVA'],
    signsAlt: ['STARS', 'MOON 8', 'COMET', 'ORBIT', '14', 'NOVA'], diffs: 12, seed: 808 },
  { id: 'library', name: 'Grand Library', tag: 'Shelves, ladders & reading lamps', mood: 'indoor',
    sky: ['#5c3d2e', '#8a5a3b'], ground: ['#6f4e37', '#8a6547'], accents: ['#e63946', '#ffd166', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0'],
    kinds: ['shelf', 'person', 'lamp', 'sign', 'crate', 'animal', 'plant', 'clock'], signs: ['MAPS', 'POEMS', 'A-Z', 'READ 6', '1', 'ATLAS'],
    signsAlt: ['MAPS', 'POEMS', 'A-Z', 'READ 9', '7', 'ATLAS'], diffs: 12, seed: 909 },
  { id: 'carnival', name: 'Carnival Midway', tag: 'Ferris wheel, prizes & popcorn', mood: 'dusk',
    sky: ['#ff9e7d', '#d65db1'], ground: ['#7b4b94', '#9668b3'], accents: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#ff8c42', '#ffffff'],
    kinds: ['ride', 'stall', 'person', 'banner', 'animal', 'sign', 'lamp', 'crate'], signs: ['PRIZES', 'RING 5', 'POPCORN', 'DARTS', '10', 'FUN'],
    signsAlt: ['PRIZES', 'RING 2', 'POPCORN', 'DARTS', '16', 'FUN'], diffs: 12, seed: 1010 },
  { id: 'mini-zoo', name: 'Mini Zoo', tag: 'Pandas, penguins & keeper paths', mood: 'day',
    sky: ['#caf0f8', '#90e0ef'], ground: ['#74c69d', '#95dcb4'], accents: ['#ef476f', '#ffd166', '#4361ee', '#ff8c42', '#06d6a0', '#9d4edd'],
    kinds: ['animal', 'tree', 'person', 'fountain', 'sign', 'crate', 'plant', 'lamp'], signs: ['PANDA', 'PENGUIN', 'ZEBRA', 'FEED 2', '6', 'OTTER'],
    signsAlt: ['PANDA', 'PENGUIN', 'ZEBRA', 'FEED 5', '9', 'OTTER'], diffs: 13, seed: 1111 },
  { id: 'toy-workshop', name: 'Toy Workshop', tag: 'Robots, trains & paint pots', mood: 'indoor',
    sky: ['#ffe8d6', '#ffb4a2'], ground: ['#a9714b', '#c48a5e'], accents: ['#e63946', '#4361ee', '#ffd166', '#06d6a0', '#f72585', '#4cc9f0'],
    kinds: ['building', 'crate', 'person', 'animal', 'sign', 'vehicle', 'lamp', 'plant'], signs: ['TOYS', 'PAINT 3', 'ROBOT', 'TRAINS', '8', 'KITES'],
    signsAlt: ['TOYS', 'PAINT 6', 'ROBOT', 'TRAINS', '3', 'KITES'], diffs: 13, seed: 1212 },
  { id: 'ember-volcano', name: 'Ember Volcano Village', tag: 'Lava lamps, ash roofs & hot springs', mood: 'dusk',
    sky: ['#3d0c02', '#b23a1d'], ground: ['#4a2c20', '#5f3a28'], accents: ['#ffb703', '#fb8500', '#ef476f', '#ffd166', '#e63946', '#f4a261'],
    kinds: ['building', 'fountain', 'person', 'sign', 'lamp', 'crate', 'tree', 'animal'], signs: ['EMBER', 'HOT 7', 'LAVA', 'ASH 2', '4', 'SPRING'],
    signsAlt: ['EMBER', 'HOT 3', 'LAVA', 'ASH 9', '8', 'SPRING'], diffs: 13, seed: 1313 },
  { id: 'mushroom-hollow', name: 'Mushroom Hollow', tag: 'Glowcaps, fireflies & toadstool doors', mood: 'night',
    sky: ['#123524', '#2e6f4e'], ground: ['#1e4d33', '#2c6644'], accents: ['#ff8fa3', '#ffd166', '#7bf1a8', '#e0aaff', '#4cc9f0', '#f78c6b'],
    kinds: ['plant', 'tree', 'animal', 'person', 'sign', 'lamp', 'crate', 'fountain'], signs: ['SPORES', 'CAP 4', 'GLOW', 'FERN 8', '2', 'HOLLOW'],
    signsAlt: ['SPORES', 'CAP 9', 'GLOW', 'FERN 3', '6', 'HOLLOW'], diffs: 14, seed: 1414 },
  { id: 'tram-street', name: 'Rainy Tram Street', tag: 'Wet rails, umbrellas & neon puddles', mood: 'rain',
    sky: ['#3a506b', '#6b8cae'], ground: ['#2f3e55', '#43597a'], accents: ['#ffd166', '#ef476f', '#4cc9f0', '#06d6a0', '#f78c6b', '#ffffff'],
    kinds: ['vehicle', 'building', 'person', 'sign', 'lamp', 'crate', 'banner', 'animal'], signs: ['TRAM 5', 'STOP', 'RAIN', 'LINE 9', '6', 'CAFE'],
    signsAlt: ['TRAM 2', 'STOP', 'RAIN', 'LINE 4', '1', 'CAFE'], diffs: 14, seed: 1515 },
  { id: 'honeycomb-apiary', name: 'Honeycomb Apiary', tag: 'Beehives, honey jars & sunflower rows', mood: 'day',
    sky: ['#fff3b0', '#ffd93d'], ground: ['#8a7a2e', '#a8923c'], accents: ['#fb8500', '#e63946', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0'],
    kinds: ['crate', 'plant', 'tree', 'person', 'sign', 'animal', 'stall', 'lamp'], signs: ['HONEY', 'HIVE 6', 'JARS', 'BEES 3', '8', 'COMB'],
    signsAlt: ['HONEY', 'HIVE 2', 'JARS', 'BEES 7', '4', 'COMB'], diffs: 14, seed: 1616 },
  { id: 'kite-field', name: 'Kite Festival Field', tag: 'Diamond kites, wind socks & picnic rows', mood: 'day',
    sky: ['#a8dadc', '#457b9d'], ground: ['#5aa469', '#74bd82'], accents: ['#e63946', '#ffd166', '#f72585', '#4cc9f0', '#fb8500', '#06d6a0'],
    kinds: ['banner', 'person', 'animal', 'stall', 'sign', 'tree', 'crate', 'lamp'], signs: ['KITES', 'WIND 4', 'FLY', 'TAIL 7', '5', 'PICNIC'],
    signsAlt: ['KITES', 'WIND 9', 'FLY', 'TAIL 2', '9', 'PICNIC'], diffs: 15, seed: 1717 },
  { id: 'solar-plaza', name: 'Solar Sundial Plaza', tag: 'Sundials, mirrors & noon shadows', mood: 'day',
    sky: ['#ffe29a', '#ffa62b'], ground: ['#b07d4f', '#c99668'], accents: ['#e63946', '#2a9d8f', '#4361ee', '#f72585', '#06d6a0', '#ffffff'],
    kinds: ['clock', 'telescope', 'building', 'person', 'sign', 'fountain', 'lamp', 'banner'], signs: ['NOON', 'SUN 8', 'DIAL', 'SHADOW', '12', 'SOLAR'],
    signsAlt: ['NOON', 'SUN 3', 'DIAL', 'SHADOW', '17', 'SOLAR'], diffs: 15, seed: 1818 },
];

/** Total declared differences across the eighteen-world campaign. */
export function totalDifferences() {
  return SCENES.reduce((sum, scene) => sum + scene.diffs, 0);
}

/** Total campaign stars on offer: three per world, fifty-four in all. */
export function totalStars() {
  return SCENES.length * 3;
}

/** Sneaky meter for a world: 1 (gentle) to 5 (fiendish), shown on the map. */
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
  return Math.max(100, 200 - sceneIndex * 6);
}

const BACK_KINDS = ['building', 'clock', 'telescope', 'ride', 'shelf', 'tank', 'boat', 'vehicle'];
const FRONT_KINDS = ['person', 'animal', 'crate', 'plant'];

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
  };
}

/** Radius a tap must land inside to count as finding this object's difference. */
export function objectRadius(object) {
  const base = {
    building: 54, clock: 52, ride: 62, telescope: 50, vehicle: 52, boat: 52,
    shelf: 50, tank: 52, stall: 50, fountain: 48, tree: 46, banner: 48, sign: 40,
  }[object.kind] || 38;
  return Math.round(base * object.scale);
}

/**
 * Build a full layered scene: four skyline anchors, ten mid-band props,
 * sixteen foreground figures and six scatter pieces — thirty-six large,
 * well-spaced objects — plus its difference set spread across the panel.
 * `seedOverride` (Daily mode) reshuffles layout and picks deterministically.
 */
export function buildScene(sceneIndex, seedOverride) {
  const theme = SCENES[sceneIndex % SCENES.length];
  const rng = makeRng(seedOverride === undefined ? theme.seed : theme.seed * 31 + seedOverride);
  const objects = [];

  // Back skyline: tall anchors across the top band.
  const backKinds = theme.kinds.filter((k) => BACK_KINDS.includes(k));
  for (let i = 0; i < 4; i += 1) {
    const kind = backKinds.length ? backKinds[i % backKinds.length] : 'building';
    objects.push(makeObject(rng, theme, kind, 76 + i * 136 + randInt(rng, -10, 10), 188 + randInt(rng, -6, 8), 1.3));
  }
  // Mid band: stalls, trees, lamps, signs, fountains, banners.
  const midKinds = theme.kinds.filter((k) => !BACK_KINDS.includes(k) && !FRONT_KINDS.includes(k));
  for (let i = 0; i < 10; i += 1) {
    const kind = midKinds.length ? pick(rng, midKinds) : 'tree';
    objects.push(makeObject(rng, theme, kind, 58 + (i % 5) * 112 + randInt(rng, -12, 12), 248 + Math.floor(i / 5) * 74 + randInt(rng, -8, 8), 1.25));
  }
  // Front band: people, animals, crates, plants — the lively foreground.
  const frontKinds = theme.kinds.filter((k) => FRONT_KINDS.includes(k));
  for (let i = 0; i < 16; i += 1) {
    const kind = frontKinds.length ? pick(rng, frontKinds) : 'person';
    objects.push(makeObject(rng, theme, kind, 44 + (i % 8) * 68 + randInt(rng, -12, 12), 398 + Math.floor(i / 8) * 58 + randInt(rng, -6, 6), 1.2));
  }
  // Scatter fillers so no corner of the diorama sits empty.
  for (let i = 0; i < 6; i += 1) {
    objects.push(makeObject(rng, theme, pick(rng, theme.kinds), randInt(rng, 36, PANEL_W - 36), randInt(rng, 190, PANEL_H - 34), 1.05));
  }
  objects.sort((a, b) => a.y - b.y);

  // Difference picks: spread apart so the hunt crosses the whole panel.
  const order = shuffled(rng, objects.map((_, i) => i));
  const chosen = [];
  for (const index of order) {
    if (chosen.length >= theme.diffs) break;
    const candidate = objects[index];
    const crowded = chosen.some((c) => Math.hypot(objects[c].x - candidate.x, objects[c].y - candidate.y) < 88);
    if (!crowded) chosen.push(index);
  }
  for (const index of order) {
    if (chosen.length >= theme.diffs) break;
    if (!chosen.includes(index)) chosen.push(index);
  }

  // Mutation assignment: rotate the sixteen-kind catalogue per world and
  // always spend the least-used compatible kind, so every world shows a
  // wide mutation mix and the campaign covers all sixteen kinds.
  const kindUse = new Map(MUTATION_IDS.map((kind) => [kind, 0]));
  const kindFor = (object, n) => {
    const rotated = MUTATION_IDS.map((_, step) => MUTATION_IDS[(n * 3 + sceneIndex * 5 + step) % MUTATION_IDS.length]);
    const compatible = rotated.filter((candidate) => canMutate(object.kind, candidate));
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
      const extraX = object.x > PANEL_W - 96 ? object.x - 44 : object.x + 34;
      diff.extra = makeObject(rng, theme, pick(rng, ['animal', 'crate', 'plant', 'person']), extraX, object.y + 10, 1.1);
      diff.x = diff.extra.x;
      diff.y = diff.extra.y;
      diff.r = objectRadius(diff.extra);
    }
    if (kind === 'shift') diff.x = object.x + 13;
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
