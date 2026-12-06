import { DIFFICULTY } from '../../../core/checks';
import type { SpellDef } from '../../../core/world3d/actions';

/** Kindle (plan B9, ours): a touch, and a hearth, candle or torch that is out takes light. The fire aspect's everyday magic. */
const kindle: SpellDef = {
  id: 'kindle',
  name: 'Kindle',
  label: 'Kindle the {name}',
  about: 'A touch lights a hearth, a candle or a torch that is out.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: DIFFICULTY.easy,
  on: { kind: 'fire' },
  gates: [{ gate: 'reshaped' }, { gate: 'state', key: 'lit', is: false }, { gate: 'owner', act: 'use' }],
  wet: true,
  noise: { loud: 3, kind: 'fire' },
  success: [{ state: 'lit', value: true }, { state: 'embers', value: false }, { say: 'You lay a hand to the {name} and call. It answers in flame.', tone: 'good' }],
};

export default kindle;
