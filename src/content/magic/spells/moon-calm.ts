import type { SpellDef } from '../../../core/world3d/actions';

/** Moonlit calm (plan B9, ours): A cool calm on a friend or yourself: +1D6 on spells and steady nerves for a minute. */
const spell: SpellDef = {
  id: 'moon-calm',
  name: 'Moonlit calm',
  label: 'Wrap yourself in a moonlit calm',
  about: 'A cool calm on a friend or yourself: +1D6 on spells and steady nerves for a minute.',
  aspect: 'selene',
  skill: 'Selenotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'calm', label: 'calm', bonus: 1, uses: ['mystic', 'attr'] }, seconds: 60, perAdv: 30 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'moon-calm' }, { say: 'The world grows quiet and clear round you.', tone: 'good' }],
};

export default spell;
