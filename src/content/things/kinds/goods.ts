import type { ThingDef } from '../../../core/world3d/things';
import { MODELS } from '../models';

/**
 * Small things carried in pockets and packs (plan B6): each with its size, its shape in cells (a cell is about a fist,
 * 10 cm; `core/world3d/inventory.ts`), weight in kg and price in silver (`value`; the ruleset's price list where it has
 * the thing, else our own). A new one: an entry here and a model file of the same name. What the hero starts with is
 * the kit (`content/things/kit.ts`); who sells what is the shops' `sells` (`kinds/rooms.ts`).
 */
const loose = (id: string): Pick<ThingDef, 'model' | 'draw'> => {
  const model = MODELS[id];
  if (!model) throw new Error(`${id} has no model in content/things/models/${id}.ts`);
  return { model, draw: () => model.draw(0) };
};

export default [
  // (What is in it is its state `water`, plan B14: clean from a well, lake water, puddle water.)
  { id: 'waterskin', is: 'container', look: 'A leather waterskin, full.', size: 'bag', shape: [2, 2], weight: 1, value: 2, spot: 8, liquid: true, states: { water: { default: 'clean' } }, ...loose('waterskin') },
  // (No bread in the price list: our own price.)
  { id: 'loaf', is: 'food', look: 'A loaf of dark bread.', size: 'bag', shape: [2, 1], weight: 0.5, value: 0.2, spot: 8, ...loose('loaf') },
  { id: 'tinderbox', is: 'tool', look: 'A tin tinderbox: flint, steel and dry tinder.', size: 'pocket', shape: [1, 1], weight: 0.2, value: 3, spot: 12, ...loose('tinderbox') },
  // (An odd shape: the pan and its handle.)
  { id: 'pan', is: 'tool', look: 'An iron pan with a long handle.', size: 'bag', shape: ['##..', '####'], weight: 0.6, value: 20, spot: 8, boils: true, ...loose('pan') },
  // The hero's money (plan B6): coins in a purse, counted in silver (`Loose.coins`).
  // Something written (plan B11): read with *Read the …* by who knows its script (Asharian is written in the Jargian
  // script). Paper burns as straw does. A placed letter may carry its own lead (the map's "lead"); the pilgrim's has one.
  { id: 'letter', is: 'document', look: 'A folded letter, sealed with red wax.', size: 'pocket', shape: [2, 1], weight: 0.02, value: 0, material: 'straw', writing: { script: 'Jargisk skrift' }, spot: 12, ...loose('letter') },
  {
    id: 'pilgrims-letter', is: 'letter', name: 'letter', look: 'A folded letter, its seal broken, damp from the road.',
    writing: {
      script: 'Jargisk skrift', lead: 'hesma-well',
      text: '"Dear brother, I prayed at Saint Hesma\'s statue on the west road, but no one in the hamlet would show me her well. An old woman says the saint\'s key once opened a well-house west of the road, before the lake rose. I mean to look for it before I come home. Your sister, Ilse."',
    },
  },
  { id: 'purse', is: 'container', name: 'purse', look: 'A leather purse drawn shut with a cord.', size: 'pocket', shape: [1, 1], weight: 0.1, value: 1, purse: true, spot: 12, ...loose('purse') },
] satisfies ThingDef[];
