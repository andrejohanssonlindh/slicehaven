import type { SpellDef } from '../../../core/world3d/actions';

/** Clear eye (plan B9, ours): Light gathers in a friend’s eyes (or your own): +1D6 to fight for 30 s. */
const spell: SpellDef = {
  id: 'clear-eye',
  name: 'Clear eye',
  label: 'Gather light in your eyes',
  about: 'Light gathers in a friend’s eyes (or your own): +1D6 to fight for 30 s.',
  aspect: 'foto',
  skill: 'Fototropi',
  difficulty: 10,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'clear-eyed', label: 'clear-eyed', bonus: 1, uses: ['combat'] }, seconds: 30, perAdv: 12 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'clear-eye' }, { say: 'Every edge and movement round you grows sharp.', tone: 'good' }],
};

export default spell;
