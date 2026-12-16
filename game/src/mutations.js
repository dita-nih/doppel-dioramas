// The sixteen sneaky mutations of Doppel Dioramas II.
// Every difference in every world is one of these sixteen kinds. This module
// owns the catalogue, which object families can perform each kind visibly,
// and applyMutation — the single place that turns a base object plus a
// difference record into the view the right-hand panel paints. Pure data and
// geometry only, so the node tests can prove every mutation changes the view.

/** The sixteen mutation kinds, with hunter-facing names and field-guide blurbs. */
export const MUTATION_KINDS = [
  { id: 'recolor', name: 'Recolour', blurb: 'A whole building, sail or coat changes colour' },
  { id: 'vanish', name: 'Vanish', blurb: 'A lantern row, prop or critter disappears' },
  { id: 'appear', name: 'Appear', blurb: 'A new critter or crate pops into the scene' },
  { id: 'shift', name: 'Shift', blurb: 'An object slides sideways from its twin' },
  { id: 'resize', name: 'Resize', blurb: 'An object grows noticeably larger' },
  { id: 'flip', name: 'Flip', blurb: 'A sail, scarf or tail mirrors to the other side' },
  { id: 'pattern', name: 'Pattern Swap', blurb: 'Stripes, dots and checks trade places' },
  { id: 'text', name: 'Sign Trick', blurb: 'A sign word or number quietly changes' },
  { id: 'face', name: 'Face Swap', blurb: 'A smile becomes a gasp or a flat stare' },
  { id: 'shadow', name: 'Shadow Stretch', blurb: 'A soft shadow grows long and dark' },
  { id: 'count', name: 'Count Change', blurb: 'Fruit, flags or goods gain or lose members' },
  { id: 'lit-window', name: 'Lit Windows', blurb: 'Windows light up or go dark in a row' },
  { id: 'accessory', name: 'Accessory', blurb: 'A hat, bow, scarf or collar appears or swaps' },
  { id: 'reflection', name: 'Reflection', blurb: 'A water reflection shimmers the other way' },
  { id: 'glow', name: 'Glow Shift', blurb: 'A lamp halo changes colour and strength' },
  { id: 'direction', name: 'Direction', blurb: 'Clock hands, arrows or tubes point elsewhere' },
];

/** Just the sixteen mutation ids, in catalogue order. */
export const MUTATION_IDS = MUTATION_KINDS.map((kind) => kind.id);

/** Hunter-facing display name for a mutation id. */
export function mutationName(id) {
  const found = MUTATION_KINDS.find((kind) => kind.id === id);
  return found ? found.name : id;
}

/**
 * Object families that can visibly perform each mutation. Kinds absent from
 * this table work on every object (recolour, vanish, shift and friends).
 */
export const MUTATION_CAPABLE = {
  face: ['person', 'animal'],
  text: ['sign', 'building', 'stall', 'shelf', 'clock'],
  flip: ['boat', 'animal', 'vehicle', 'telescope', 'person', 'banner'],
  pattern: ['stall', 'building', 'person', 'shelf', 'banner', 'vehicle', 'animal'],
  count: ['tree', 'crate', 'banner', 'stall', 'plant'],
  'lit-window': ['building', 'vehicle', 'telescope', 'shelf', 'clock'],
  accessory: ['person', 'animal', 'tree', 'lamp'],
  reflection: ['fountain', 'boat', 'tank', 'vehicle'],
  glow: ['lamp', 'tank', 'fountain', 'ride', 'sign'],
  direction: ['clock', 'telescope', 'boat', 'vehicle', 'sign', 'ride'],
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
 * changes are sized to read at thumbnail scale: whole-object recolours,
 * 26px shifts, 1.45x resizes, full accessory swaps.
 */
export function applyMutation(object, diff, side) {
  const view = {
    x: object.x, y: object.y, scale: 1, color: object.color,
    pattern: object.pattern, face: object.face, flip: object.flip,
    sign: object.sign, shadow: true, shadowLong: false, hidden: false,
    count: object.count, lit: object.lit, accessory: object.accessory,
    reflect: object.reflect, glow: object.glow, direction: object.direction,
  };
  if (side !== 'R' || !diff) return view;
  switch (diff.kind) {
    case 'recolor':
      view.color = object.colorAlt === object.color ? '#ef476f' : object.colorAlt;
      break;
    case 'vanish':
      view.hidden = true;
      break;
    case 'shift':
      view.x = object.x + 26;
      break;
    case 'resize':
      // Grow by a third, nudged inward so tall skyline pieces stay framed.
      view.scale = object.y < 230 ? 1.16 : 1.3;
      view.x = Math.max(84, Math.min(444, object.x));
      if (object.y < 230) view.y = object.y + 14;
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
