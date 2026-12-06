import type { SpellDef } from '../../../core/world3d/actions';

/** Shadow veil (plan B9, ours): Shadow clings to a friend (or you): hard to read, +1D6 to fight for 30 s. */
const spell: SpellDef = {
  id: 'shadow-veil',
  name: 'Shadow veil',
  label: 'Draw the shadows round you',
  about: 'Shadow clings to a friend (or you): hard to read, +1D6 to fight for 30 s.',
  aspect: 'skoto',
  skill: 'Skototropi',
  difficulty: 10,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'veiled', label: 'veiled in shadow', bonus: 1, uses: ['combat'] }, seconds: 30, perAdv: 12 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'shadow-veil' }, { say: 'The light round you dims and slides off you.', tone: 'good' }],
};

export default spell;
