import type { SpellDef } from '../../../core/world3d/actions';

/** The sun’s blessing (plan B9, ours): The sun’s strength in a friend (or you): +1D6 on everything for 30 s. */
const spell: SpellDef = {
  id: 'suns-blessing',
  name: 'The sun’s blessing',
  label: 'Take the sun’s blessing',
  about: 'The sun’s strength in a friend (or you): +1D6 on everything for 30 s.',
  aspect: 'helio',
  skill: 'Heliotropi',
  difficulty: 14,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'sun-blessed', label: 'sun-blessed', bonus: 1 }, seconds: 30, perAdv: 12 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'suns-blessing' }, { say: 'The light seems to pour into you.', tone: 'good' }],
};

export default spell;
