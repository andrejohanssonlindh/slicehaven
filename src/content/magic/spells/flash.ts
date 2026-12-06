import type { SpellDef } from '../../../core/world3d/actions';

/** Flash (plan B9, ours): A sharp flash before someone within 10 m: they are dazed unless they react in time. */
const spell: SpellDef = {
  id: 'flash',
  name: 'Flash',
  label: 'Flash',
  about: 'A sharp flash before someone within 10 m: they are dazed unless they react in time.',
  aspect: 'foto',
  skill: 'Fototropi',
  difficulty: 8,
  fight: { on: 'foe', reach: 10, resist: 'attr:Reaktion', does: [{ k: 'after', effects: [{ k: 'dazed' }] }] },
};

export default spell;
