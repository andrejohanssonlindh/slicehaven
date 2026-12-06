import type { SpellDef } from '../../../core/world3d/actions';

/** Lost way (plan B9, ours): The stars turn wrong for someone within 15 m: dazed, unless their self-control holds. */
const spell: SpellDef = {
  id: 'lost-way',
  name: 'Lost way',
  label: 'Lost way',
  about: 'The stars turn wrong for someone within 15 m: dazed, unless their self-control holds.',
  aspect: 'astro',
  skill: 'Astrotropi',
  difficulty: 8,
  fight: { on: 'foe', reach: 15, resist: 'attr:Självkontroll', does: [{ k: 'after', effects: [{ k: 'dazed' }] }] },
};

export default spell;
