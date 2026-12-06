import { DIFFICULTY } from '../../../core/checks';
import type { SpellDef } from '../../../core/world3d/actions';

/**
 * Call a flame (plan B9, ours): something that can burn, in sight within 10 m, catches fire. Once it takes it burns by
 * the rules of fire (B7): it grows and spreads. Someone else's thing set alight is harm done to them.
 */
const callFlame: SpellDef = {
  id: 'call-flame',
  name: 'Call a flame',
  label: 'Call a flame to the {name}',
  about: 'Something that can burn, in sight within 10 m, catches fire.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: DIFFICULTY.tricky,
  on: { has: 'material' },
  reach: 10,
  gates: [{ gate: 'reshaped' }, { gate: 'state', key: 'burning', is: 0 }, { gate: 'state', key: 'burnt', is: false }, { gate: 'in-sight' }, { gate: 'owner', act: 'harm' }],
  wet: true,
  noise: { loud: 6, kind: 'fire' },
  success: [{ state: 'burning', value: 1 }, { say: 'You reach out and pull. A flame springs up on the {name}.', tone: 'good' }],
};

export default callFlame;
