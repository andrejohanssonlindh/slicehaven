import type { SpellDef } from '../../../core/world3d/actions';

/** Stanch blood (plan B9, ours): A touch that closes a wound’s bleeding (a friend, or yourself). */
const spell: SpellDef = {
  id: 'stanch-blood',
  name: 'Stanch blood',
  label: 'Stanch your bleeding',
  about: 'A touch that closes a wound’s bleeding (a friend, or yourself).',
  aspect: 'bio',
  skill: 'Biotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'stanch' }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'stanch-blood' }, { say: 'The blood slows under your palm, and stops.', tone: 'good' }],
};

export default spell;
