import type { SpellDef } from '../../../core/world3d/actions';

/** Hollowness (plan B9, ours): The void’s emptiness 3 m round someone within 15 m: each of the foe’s side caught loses heart unless their self-control holds: −1D6 on everything for 30 s. */
const spell: SpellDef = {
  id: 'hollow',
  name: 'Hollowness',
  label: 'Hollowness',
  about: 'The void’s emptiness 3 m round someone within 15 m: each of the foe’s side caught loses heart unless their self-control holds: −1D6 on everything for 30 s.',
  aspect: 'kosmo',
  skill: 'Kosmotropi',
  difficulty: 14,
  fight: { on: 'foe', reach: 15, area: 3, resist: 'attr:Självkontroll', does: [{ k: 'lasting', lasting: { id: 'hollow', label: 'hollow', minus: 1 }, seconds: 30, perAdv: 12 }] },
};

export default spell;
