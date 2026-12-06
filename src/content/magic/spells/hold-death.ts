import type { SpellDef } from '../../../core/world3d/actions';

/** Hold back death (plan B9, ours): Death’s hand held off a friend who is dying (or yourself): the bleeding stops and a little strength comes back. */
const spell: SpellDef = {
  id: 'hold-death',
  name: 'Hold back death',
  label: 'Hold death back from yourself',
  about: 'Death’s hand held off a friend who is dying (or yourself): the bleeding stops and a little strength comes back.',
  aspect: 'nekro',
  skill: 'Nekrotropi',
  difficulty: 12,
  fight: { on: 'friend', reach: 0, does: [{ k: 'stanch' }, { k: 'rest', n: 1 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'hold-death' }, { say: 'Something cold lets go of you.', tone: 'good' }],
};

export default spell;
