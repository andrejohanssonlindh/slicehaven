import type { SpellDef } from '../../../core/world3d/actions';

/** Foresight (plan B9, ours): The stars show a friend (or you) the next moments: +1D6 to fight for 30 s. */
const spell: SpellDef = {
  id: 'foresight',
  name: 'Foresight',
  label: 'Read the next moments in the stars',
  about: 'The stars show a friend (or you) the next moments: +1D6 to fight for 30 s.',
  aspect: 'astro',
  skill: 'Astrotropi',
  difficulty: 10,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'foreseeing', label: 'foreseeing', bonus: 1, uses: ['combat'] }, seconds: 30, perAdv: 12 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'foresight' }, { say: 'For a breath you see what is coming.', tone: 'good' }],
};

export default spell;
