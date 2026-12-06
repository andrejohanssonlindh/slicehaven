import type { SpellDef } from '../../../core/world3d/actions';

/** Spark (plan B9, ours): A crack of lightning at someone in sight within 25 m: they may dodge; 4D6 lightning. */
const spell: SpellDef = {
  id: 'spark',
  name: 'Spark',
  label: 'Spark',
  about: 'A crack of lightning at someone in sight within 25 m: they may dodge; 4D6 lightning.',
  aspect: 'pneumo',
  skill: 'Pneumotropi',
  difficulty: 14,
  fight: { on: 'foe', reach: 25, resist: 'dodge', does: [{ k: 'harm', dice: 4, type: 'burn', burn: 'lightning' }] },
};

export default spell;
