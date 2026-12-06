import type { SpellDef } from '../../../core/world3d/actions';

/** Hurl a stone (plan B9, ours): A stone torn from the ground flies at someone within 20 m: they may dodge; 2D6 crushing. */
const spell: SpellDef = {
  id: 'hurl-stone',
  name: 'Hurl a stone',
  label: 'Hurl a stone',
  about: 'A stone torn from the ground flies at someone within 20 m: they may dodge; 2D6 crushing.',
  aspect: 'geo',
  skill: 'Geotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 20, resist: 'dodge', does: [{ k: 'harm', dice: 2, type: 'crush' }] },
};

export default spell;
