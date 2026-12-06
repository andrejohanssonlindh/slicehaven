import { DIFFICULTY } from '../../../core/checks';
import type { SpellDef } from '../../../core/world3d/actions';

/** Quell a flame (plan B9, ours): something burning in sight within 10 m goes out, as if the fire were called home. */
const quellFlame: SpellDef = {
  id: 'quell-flame',
  name: 'Quell a flame',
  label: 'Quell the flames on the {name}',
  about: 'Something burning, in sight within 10 m, goes out.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: DIFFICULTY.tricky,
  on: { has: 'material' },
  reach: 10,
  gates: [{ gate: 'reshaped' }, { gate: 'state', key: 'burning', not: 0 }, { gate: 'in-sight' }],
  noise: { loud: 4, kind: 'fire' },
  success: [{ state: 'burning', value: 0 }, { say: 'You close your hand. The flames on the {name} gutter and die.', tone: 'good' }],
};

export default quellFlame;
