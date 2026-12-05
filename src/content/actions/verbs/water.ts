import type { VerbDef } from '../../../core/world3d/actions';
import { BOIL_MINUTES } from '../../effects/water';

/**
 * Water by where it came from (plan B14, `core/world3d/water.ts`): drink from a well or from where you stand on a shore
 * (or by a puddle), fill your waterskins there, drink from a skin (the Pack sheet), and boil what is in them over a lit
 * fire with a pan or a kettle. What isn't clean may sicken whoever drinks it (the world rolls it).
 */
const SKIN = { gate: 'carries', has: 'liquid', missing: 'You have nothing to carry water in.' };

const verbs: VerbDef[] = [
  { id: 'drink', label: 'Drink from the {name}', on: { has: 'water' }, takes: 1, success: [{ water: 'drink' }] },
  { id: 'fill', label: 'Fill your waterskin at the {name}', on: { has: 'water' }, gates: [SKIN], takes: 2, success: [{ water: 'fill' }] },
  { id: 'drink-here', label: 'Drink the water here', on: 'here', gates: [{ gate: 'only-at', must: ['byWater'] }], takes: 1, success: [{ water: 'drink' }] },
  { id: 'fill-here', label: 'Fill your waterskin here', on: 'here', gates: [{ gate: 'only-at', must: ['byWater'] }, SKIN], takes: 2, success: [{ water: 'fill' }] },
  { id: 'drink-from', label: 'Drink from the {name}', on: { has: 'liquid' }, takes: 1, success: [{ water: 'drink' }] },
  {
    id: 'boil', label: 'Boil your water on the {name}', on: { kind: 'fire' },
    gates: [{ gate: 'state', key: 'lit', is: true }, SKIN, { gate: 'carries', has: 'boils', missing: 'You have nothing to boil it in.' }],
    takes: BOIL_MINUTES, success: [{ water: 'boil' }, { say: 'You boil your water and let it cool: it is clean now.' }],
  },
];

export default verbs;
