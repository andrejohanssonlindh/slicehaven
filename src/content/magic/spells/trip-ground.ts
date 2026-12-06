import type { SpellDef } from '../../../core/world3d/actions';

/** Trip the ground (plan B9, ours): The ground heaves under someone within 15 m: knocked down unless they react in time. */
const spell: SpellDef = {
  id: 'trip-ground',
  name: 'Trip the ground',
  label: 'Trip the ground',
  about: 'The ground heaves under someone within 15 m: knocked down unless they react in time.',
  aspect: 'geo',
  skill: 'Geotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 15, resist: 'attr:Reaktion', does: [{ k: 'after', effects: [{ k: 'fall' }] }] },
};

export default spell;
