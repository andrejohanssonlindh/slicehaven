import type { SpellDef } from '../../../core/world3d/actions';

/** Wither (plan B9, ours): A touch that rots flesh, unless the body fights it: 3D6 rot. */
const spell: SpellDef = {
  id: 'wither',
  name: 'Wither',
  label: 'Wither',
  about: 'A touch that rots flesh, unless the body fights it: 3D6 rot.',
  aspect: 'nekro',
  skill: 'Nekrotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 0, resist: 'attr:Livskraft', does: [{ k: 'harm', dice: 3, type: 'burn', burn: 'rot' }] },
};

export default spell;
