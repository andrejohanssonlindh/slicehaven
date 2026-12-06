import type { SpellDef } from '../../../core/world3d/actions';

/** Warm blood (plan B9, ours): Warmth through a friend’s limbs (or yours): 2 fatigue lifts, and a cold or frozen body thaws. */
const spell: SpellDef = {
  id: 'warm-blood',
  name: 'Warm blood',
  label: 'Warm your blood',
  about: 'Warmth through a friend’s limbs (or yours): 2 fatigue lifts, and a cold or frozen body thaws.',
  aspect: 'termo',
  skill: 'Termotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'rest', n: 2 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'warm-blood' }, { say: 'Warmth spreads from your chest to your fingertips.', tone: 'good' }],
};

export default spell;
