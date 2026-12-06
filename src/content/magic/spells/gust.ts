import type { SpellDef } from '../../../core/world3d/actions';

/** Gust (plan B9, ours): A blast of wind at someone within 10 m, unless they stand firm: thrown 3 m back (+1 an advantage) and knocked down. */
const spell: SpellDef = {
  id: 'gust',
  name: 'Gust',
  label: 'Gust',
  about: 'A blast of wind at someone within 10 m, unless they stand firm: thrown 3 m back (+1 an advantage) and knocked down.',
  aspect: 'pneumo',
  skill: 'Pneumotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 10, resist: 'attr:Kroppsbyggnad', does: [{ k: 'push', m: 3 }, { k: 'after', effects: [{ k: 'fall' }] }] },
};

export default spell;
