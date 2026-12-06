import type { SpellDef } from '../../../core/world3d/actions';

/**
 * Douse (plan B9, ours): water called out of the air onto flames. Out of a fight, something burning in sight within
 * 10 m goes out; in a fight, the flames on a friend (or on you) go out.
 */
const douse: SpellDef = {
  id: 'douse',
  name: 'Douse',
  label: 'Douse the flames on the {name}',
  about: 'Water out of the air: something burning within 10 m goes out, or the flames on a friend.',
  aspect: 'hydro',
  skill: 'Hydrotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 10, does: [{ k: 'douse' }] },
  on: { has: 'material' },
  reach: 10,
  gates: [{ gate: 'reshaped' }, { gate: 'state', key: 'burning', not: 0 }, { gate: 'in-sight' }],
  noise: { loud: 4, kind: 'water' },
  success: [{ state: 'burning', value: 0 }, { say: 'Water spills out of the empty air over the {name}, and the fire hisses out.', tone: 'good' }],
};

export default douse;
