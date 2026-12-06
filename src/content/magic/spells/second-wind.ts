import type { SpellDef } from '../../../core/world3d/actions';

/** Second wind (plan B9, ours): Life flows into someone tired (a friend, or yourself): 3 fatigue lifts, +1 an advantage. */
const spell: SpellDef = {
  id: 'second-wind',
  name: 'Second wind',
  label: 'Breathe a second wind into yourself',
  about: 'Life flows into someone tired (a friend, or yourself): 3 fatigue lifts, +1 an advantage.',
  aspect: 'bio',
  skill: 'Biotropi',
  difficulty: 10,
  fight: { on: 'friend', reach: 0, does: [{ k: 'rest', n: 3 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'second-wind' }, { say: 'Your breath deepens; the weariness lifts.', tone: 'good' }],
};

export default spell;
