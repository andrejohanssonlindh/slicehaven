import type { SpellDef } from '../../../core/world3d/actions';

/** Wind shield (plan B9, ours): Wind whirls round a friend (or you) and turns points aside: 4 armour against thrusts and arrows for a minute. */
const spell: SpellDef = {
  id: 'wind-shield',
  name: 'Wind shield',
  label: 'Whirl the wind round you',
  about: 'Wind whirls round a friend (or you) and turns points aside: 4 armour against thrusts and arrows for a minute.',
  aspect: 'pneumo',
  skill: 'Pneumotropi',
  difficulty: 12,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'wind-shield', label: 'wind shield', armour: 4, vs: ['thrust'] }, seconds: 60, perAdv: 30 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'wind-shield' }, { say: 'The air round you hums and tugs at your clothes.', tone: 'good' }],
};

export default spell;
