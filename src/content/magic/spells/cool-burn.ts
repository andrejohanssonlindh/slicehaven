import type { SpellDef } from '../../../core/world3d/actions';

/** Cool the burn (plan B9, ours): Cold on a friend’s burns (or your own): flames on them die and the pain eases. */
const spell: SpellDef = {
  id: 'cool-burn',
  name: 'Cool the burn',
  label: 'Cool your burns',
  about: 'Cold on a friend’s burns (or your own): flames on them die and the pain eases.',
  aspect: 'kryo',
  skill: 'Kryotropi',
  difficulty: 8,
  fight: { on: 'friend', reach: 0, does: [{ k: 'douse' }, { k: 'rest', n: 1 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'cool-burn' }, { say: 'Frost spreads over the burns and draws the heat out.', tone: 'good' }],
};

export default spell;
