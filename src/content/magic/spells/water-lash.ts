import type { SpellDef } from '../../../core/world3d/actions';

/** Water lash (plan B9, ours): A whip of water at someone within 10 m: they may dodge; 2D6 crushing and thrown 2 m back. */
const spell: SpellDef = {
  id: 'water-lash',
  name: 'Water lash',
  label: 'Water lash',
  about: 'A whip of water at someone within 10 m: they may dodge; 2D6 crushing and thrown 2 m back.',
  aspect: 'hydro',
  skill: 'Hydrotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 10, resist: 'dodge', does: [{ k: 'harm', dice: 2, type: 'crush' }, { k: 'push', m: 2 }] },
};

export default spell;
