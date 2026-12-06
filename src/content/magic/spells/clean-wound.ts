import type { SpellDef } from '../../../core/world3d/actions';

/** Clean the wound (plan B9, ours): Water washes a friend’s wound (or yours) clean: an infection eases by two levels. */
const spell: SpellDef = {
  id: 'clean-wound',
  name: 'Clean the wound',
  label: 'Wash your wounds clean',
  about: 'Water washes a friend’s wound (or yours) clean: an infection eases by two levels.',
  aspect: 'hydro',
  skill: 'Hydrotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'cure', n: 2 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'clean-wound' }, { say: 'Clear water wells up in the wound and runs out dark.', tone: 'good' }],
};

export default spell;
