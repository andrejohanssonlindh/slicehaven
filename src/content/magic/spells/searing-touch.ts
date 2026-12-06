import type { SpellDef } from '../../../core/world3d/actions';

/** Searing touch (plan B9, ours): a hand white-hot for a moment, laid on a foe within reach: 4D6 fire, no dodging a hand already on you. */
const spell: SpellDef = {
  id: 'searing-touch',
  name: 'Searing touch',
  label: 'Searing touch',
  about: 'A white-hot hand laid on a foe within reach: 4D6 fire damage.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 0, does: [{ k: 'harm', dice: 4, type: 'burn', burn: 'fire' }] },
  wet: true,
};

export default spell;
