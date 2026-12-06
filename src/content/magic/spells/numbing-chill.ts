import type { SpellDef } from '../../../core/world3d/actions';

/** Numbing chill (plan B9, ours): Cold seeps into someone within 10 m unless their body throws it off: −1D6 to fight and move for 30 s. */
const spell: SpellDef = {
  id: 'numbing-chill',
  name: 'Numbing chill',
  label: 'Numbing chill',
  about: 'Cold seeps into someone within 10 m unless their body throws it off: −1D6 to fight and move for 30 s.',
  aspect: 'kryo',
  skill: 'Kryotropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 10, resist: 'attr:Livskraft', does: [{ k: 'lasting', lasting: { id: 'numb', label: 'numb with cold', minus: 1, uses: ['combat', 'movement'] }, seconds: 30, perAdv: 12 }] },
};

export default spell;
