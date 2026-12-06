import type { SpellDef } from '../../../core/world3d/actions';

/** Fever touch (plan B9, ours): A touch that sets the blood burning, unless the body fights it: −1D6 on everything for 30 s. */
const spell: SpellDef = {
  id: 'fever-touch',
  name: 'Fever touch',
  label: 'Fever touch',
  about: 'A touch that sets the blood burning, unless the body fights it: −1D6 on everything for 30 s.',
  aspect: 'termo',
  skill: 'Termotropi',
  difficulty: 8,
  fight: { on: 'foe', reach: 0, resist: 'attr:Livskraft', does: [{ k: 'lasting', lasting: { id: 'feverish', label: 'feverish', minus: 1 }, seconds: 30, perAdv: 12 }] },
};

export default spell;
