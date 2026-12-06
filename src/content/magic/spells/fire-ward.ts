import type { SpellDef } from '../../../core/world3d/actions';

/** Fire ward (plan B9, ours): a friend (or you) is wrapped in the fire's own heat: 4 armour against fire for a minute. */
const spell: SpellDef = {
  id: 'fire-ward',
  name: 'Fire ward',
  label: 'Ward yourself against fire',
  about: 'A friend (or you) is wrapped in the fire’s own heat: 4 armour against burns for a minute, +30 s an advantage.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: 10,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'fire-ward', label: 'warded against fire', armour: 4, vs: ['burn'] }, seconds: 60, perAdv: 30 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'fire-ward' }, { say: 'A shimmer of heat settles round you, and the air no longer burns.', tone: 'good' }],
  wet: true,
};

export default spell;
