import type { SpellDef } from '../../../core/world3d/actions';

/** Burning ray (plan B9, ours): A ray of the sun at someone in sight within 30 m: they may dodge; 3D6 radiance. */
const spell: SpellDef = {
  id: 'burning-ray',
  name: 'Burning ray',
  label: 'Burning ray',
  about: 'A ray of the sun at someone in sight within 30 m: they may dodge; 3D6 radiance.',
  aspect: 'helio',
  skill: 'Heliotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 30, resist: 'dodge', does: [{ k: 'harm', dice: 3, type: 'burn', burn: 'radiance' }] },
};

export default spell;
