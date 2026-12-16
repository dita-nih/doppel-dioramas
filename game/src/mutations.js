// The twenty giant postcard mutations of Postcard Twins.
// Every difference is one of these twenty kinds, each sized to read at
// thumbnail scale: whole-balloon recolours, lighthouse beams switching off,
// whale tails appearing, postmarks landing, weather turning. This module
// owns the catalogue, which object families can perform each kind visibly,
// and applyMutation — the single place that turns a base object plus a
// difference record into the view the right-hand panel paints. Pure data
// and geometry only, so the node tests can prove every mutation changes
// the painted view.

/** The twenty mutation kinds, with hunter-facing names and field-guide blurbs. */
export const MUTATION_KINDS = [
  { id: 'recolor', name: 'Recolour', blurb: 'A whole balloon, sail or coat changes colour' },
  { id: 'vanish', name: 'Vanish', blurb: 'A giant prop or critter disappears entirely' },
  { id: 'appear', name: 'Appear', blurb: 'A new critter or crate pops into the postcard' },
  { id: 'shift', name: 'Shift', blurb: 'An object slides well sideways from its twin' },
  { id: 'resize', name: 'Resize', blurb: 'An object grows noticeably larger' },
  { id: 'flip', name: 'Flip', blurb: 'A sail, scarf or tail mirrors to the other side' },
  { id: 'pattern', name: 'Pattern Swap', blurb: 'Stripes, dots and checks trade places' },
  { id: 'text', name: 'Sign Trick', blurb: 'A giant sign word or number changes' },
  { id: 'face', name: 'Face Swap', blurb: 'A smile becomes a gasp or a flat stare' },
  { id: 'shadow', name: 'Shadow Stretch', blurb: 'A soft shadow grows long and dark' },
  { id: 'count', name: 'Count Change', blurb: 'Train cars, fruit or flags gain or lose members' },
  { id: 'lit-window', name: 'Lit Windows', blurb: 'Windows light up or go dark in a row' },
  { id: 'accessory', name: 'Accessory', blurb: 'A hat, bow, scarf or collar appears or swaps' },
  { id: 'reflection', name: 'Reflection', blurb: 'A water reflection shimmers the other way' },
  { id: 'glow', name: 'Glow Shift', blurb: 'A lamp halo changes colour and strength' },
  { id: 'direction', name: 'Direction', blurb: 'Clock hands, blades or arrows point elsewhere' },
  { id: 'beam', name: 'Beam On/Off', blurb: 'A lighthouse beam or headlamp cone switches' },
  { id: 'silhouette', name: 'Silhouette Swap', blurb: 'The giant subject trades its outline' },
  { id: 'stamp', name: 'Postmark', blurb: 'A big postmark stamp lands or changes' },
  { id: 'weather', name: 'Weather Turn', blurb: 'Clear skies turn to rain or snow' },
];

/** Just the twenty mutation ids, in catalogue order. */
export const MUTATION_IDS = MUTATION_KINDS.map((kind) => kind.id);

/** Hunter-facing display name for a mutation id. */
export function mutationName(id) {
  const found = MUTATION_KINDS.find((kind) => kind.id === id);
  return found ? found.name : id;
}

/**
 * Object families that can visibly perform each mutation. Kinds absent from
 * this table work on every object (recolour, vanish, shift and friends).
 * The giant hero subject performs nearly everything: it is the postcard.
 */
export const MUTATION_CAPABLE = {
  face: ['person', 'animal', 'hero'],
  text: ['sign', 'house', 'hero', 'banner'],
  flip: ['hero', 'animal', 'bird', 'flag', 'person', 'banner', 'boat'],
  pattern: ['hero', 'house', 'person', 'banner', 'animal', 'crate', 'flag'],
  count: ['hero', 'tree', 'crate', 'banner', 'flag'],
  'lit-window': ['hero', 'house', 'lamp'],
  accessory: ['person', 'animal', 'hero', 'tree', 'lamp'],
  reflection: ['hero', 'boat', 'animal'],
  glow: ['lamp', 'sun', 'hero', 'sign'],
  direction: ['hero', 'flag', 'sign', 'bird', 'banner'],
  beam: ['hero', 'lamp', 'sun'],
  silhouette: ['hero', 'animal', 'bird', 'tree', 'house'],
  // stamp and weather paint panel-wide overlays, so they fit every object.
};

/** Can this object family visibly perform this mutation kind? */
export function canMutate(objectKind, mutationId) {
  const allowed = MUTATION_CAPABLE[mutationId];
  return !allowed || allowed.includes(objectKind);
}

/** Mutation ids this object family can perform, in catalogue order. */
export function mutationsFor(objectKind) {
  return MUTATION_IDS.filter((id) => canMutate(objectKind, id));
}

/**
 * Resolve how one object looks on a panel after its difference mutation.
 * The left panel always gets the base view; the right panel applies exactly
 * one mutation. Every branch changes at least one painted field, and the
 * changes are giant: whole-subject recolours, 30px shifts, 1.35x resizes,
 * beams switching off, outlines swapping, postmarks landing.
 */
export function applyMutation(object, diff, side) {
  const view = {
    x: object.x, y: object.y, scale: 1, color: object.color,
    pattern: object.pattern, face: object.face, flip: object.flip,
    sign: object.sign, shadow: true, shadowLong: false, hidden: false,
    count: object.count, lit: object.lit, accessory: object.accessory,
    reflect: object.reflect, glow: object.glow, direction: object.direction,
    beam: object.beam, altShape: false, stamp: object.stamp, weather: object.weather,
  };
  if (side !== 'R' || !diff) return view;
  switch (diff.kind) {
    case 'recolor':
      view.color = object.colorAlt === object.color
        ? (object.color === '#e63946' ? '#4361ee' : '#e63946')
        : object.colorAlt;
      break;
    case 'vanish':
      view.hidden = true;
      break;
    case 'shift':
      view.x = object.x + 30;
      break;
    case 'resize':
      view.scale = object.kind === 'hero' ? 1.14 : 1.35;
      view.x = Math.max(90, Math.min(470, object.x));
      break;
    case 'flip':
      view.flip = !object.flip;
      break;
    case 'pattern':
      view.pattern = (object.pattern + 1) % 3;
      break;
    case 'text':
      view.sign = object.signAlt;
      break;
    case 'face':
      view.face = (object.face + 1) % 3;
      break;
    case 'shadow':
      view.shadowLong = true;
      break;
    case 'count':
      view.count = object.count >= 5 ? object.count - 3 : object.count + 3;
      break;
    case 'lit-window':
      view.lit = (object.lit + 4) % 10;
      break;
    case 'accessory':
      view.accessory = (object.accessory + 1) % 3;
      break;
    case 'reflection':
      view.reflect = !object.reflect;
      break;
    case 'glow':
      view.glow = !object.glow;
      break;
    case 'direction':
      view.direction = (object.direction + 1) % 4;
      break;
    case 'beam':
      view.beam = !object.beam;
      break;
    case 'silhouette':
      view.altShape = true;
      break;
    case 'stamp':
      view.stamp = (object.stamp + 1) % 3;
      break;
    case 'weather':
      view.weather = (object.weather + 1) % 3;
      break;
    default:
      break; // 'appear' adds its own extra object; the host stays unchanged.
  }
  return view;
}

/** Field-guide line describing what changed, for the Journal screen. */
export function describeMutation(diff) {
  const kind = MUTATION_KINDS.find((entry) => entry.id === diff.kind);
  return kind ? `${kind.name}: ${kind.blurb}` : diff.kind;
}
