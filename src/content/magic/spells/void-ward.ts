import type { SpellDef } from '../../../core/world3d/actions';

/** Void ward (plan B9, ours): Blows sink into nothing round a friend (or you): 2 armour against everything for a minute. */
const spell: SpellDef = {
  id: 'void-ward',
  name: 'Void ward',
  label: 'Wrap yourself in the void',
  about: 'Blows sink into nothing round a friend (or you): 2 armour against everything for a minute.',
  aspect: 'kosmo',
  skill: 'Kosmotropi',
  difficulty: 12,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'void-ward', label: 'void-warded', armour: 2 }, seconds: 60, perAdv: 30 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'void-ward' }, { say: 'The air round you goes thin and strange.', tone: 'good' }],
};

export default spell;
