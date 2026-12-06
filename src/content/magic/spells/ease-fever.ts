import type { SpellDef } from '../../../core/world3d/actions';

/** Ease the fever (plan B9, ours): Draws the heat of an infection out of a wound (a friend, or yourself): it eases by a level, more with advantages. */
const spell: SpellDef = {
  id: 'ease-fever',
  name: 'Ease the fever',
  label: 'Ease the fever in your wounds',
  about: 'Draws the heat of an infection out of a wound (a friend, or yourself): it eases by a level, more with advantages.',
  aspect: 'bio',
  skill: 'Biotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'cure', n: 1 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'ease-fever' }, { say: 'A cool green ease spreads from the wound.', tone: 'good' }],
};

export default spell;
