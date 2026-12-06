import type { SpellDef } from '../../../core/world3d/actions';

/** Lull to sleep (plan B9, ours): Someone within 10 m falls asleep unless their self-control holds (a minute, +30 s an advantage); a blow wakes them. */
const spell: SpellDef = {
  id: 'lull',
  name: 'Lull to sleep',
  label: 'Lull to sleep',
  about: 'Someone within 10 m falls asleep unless their self-control holds (a minute, +30 s an advantage); a blow wakes them.',
  aspect: 'selene',
  skill: 'Selenotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 10, resist: 'attr:Självkontroll', does: [{ k: 'lasting', lasting: { id: 'asleep', label: 'asleep', asleep: true }, seconds: 60, perAdv: 30 }] },
};

export default spell;
