import type { SpellDef } from '../../../core/world3d/actions';

/** Dread (plan B9, ours): The chill of the grave on someone within 15 m, unless their self-control holds: −1D6 on everything for 30 s. */
const spell: SpellDef = {
  id: 'dread',
  name: 'Dread',
  label: 'Dread',
  about: 'The chill of the grave on someone within 15 m, unless their self-control holds: −1D6 on everything for 30 s.',
  aspect: 'nekro',
  skill: 'Nekrotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 15, resist: 'attr:Självkontroll', does: [{ k: 'lasting', lasting: { id: 'afraid', label: 'afraid', minus: 1 }, seconds: 30, perAdv: 12 }] },
};

export default spell;
