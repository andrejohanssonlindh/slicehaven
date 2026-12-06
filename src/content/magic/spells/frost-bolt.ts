import type { SpellDef } from '../../../core/world3d/actions';

/** Frost bolt (plan B9, ours): A shard of cold flung at someone in sight within 20 m: they may dodge; 3D6 cold damage. */
const spell: SpellDef = {
  id: 'frost-bolt',
  name: 'Frost bolt',
  label: 'Frost bolt',
  about: 'A shard of cold flung at someone in sight within 20 m: they may dodge; 3D6 cold damage.',
  aspect: 'kryo',
  skill: 'Kryotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 20, resist: 'dodge', does: [{ k: 'harm', dice: 3, type: 'burn', burn: 'cold' }] },
};

export default spell;
