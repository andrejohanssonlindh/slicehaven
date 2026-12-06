import type { SpellDef } from '../../../core/world3d/actions';

/** Void bolt (plan B9, ours): A rent of nothing flung at someone within 20 m: they may dodge; 3D6, through armour as a blow. */
const spell: SpellDef = {
  id: 'void-bolt',
  name: 'Void bolt',
  label: 'Void bolt',
  about: 'A rent of nothing flung at someone within 20 m: they may dodge; 3D6, through armour as a blow.',
  aspect: 'kosmo',
  skill: 'Kosmotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 20, resist: 'dodge', does: [{ k: 'harm', dice: 3, type: 'crush' }] },
};

export default spell;
