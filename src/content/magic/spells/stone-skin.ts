import type { SpellDef } from '../../../core/world3d/actions';

/** Stone skin (plan B9, ours): A friend’s skin (or your own) turns hard as stone: 3 armour against blades and blows for a minute. */
const spell: SpellDef = {
  id: 'stone-skin',
  name: 'Stone skin',
  label: 'Turn your skin to stone',
  about: 'A friend’s skin (or your own) turns hard as stone: 3 armour against blades and blows for a minute.',
  aspect: 'geo',
  skill: 'Geotropi',
  difficulty: 12,
  fight: { on: 'friend', reach: 0, does: [{ k: 'lasting', lasting: { id: 'stone-skin', label: 'stone skin', armour: 3, vs: ['cut', 'crush', 'thrust', 'brawl'] }, seconds: 60, perAdv: 30 }] },
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  takes: 1,
  success: [{ onSelf: 'stone-skin' }, { say: 'Your skin greys and stiffens like weathered rock.', tone: 'good' }],
};

export default spell;
