import type { SpellDef } from '../../../core/world3d/actions';

/** Sunburst (plan B9, ours): The sun’s glare bursts 4 m round someone within 20 m: everyone of the foe’s side in it is blinded a round (+1 an advantage) unless their eyes are quick. */
const spell: SpellDef = {
  id: 'sunburst',
  name: 'Sunburst',
  label: 'Sunburst',
  about: 'The sun’s glare bursts 4 m round someone within 20 m: everyone of the foe’s side in it is blinded a round (+1 an advantage) unless their eyes are quick.',
  aspect: 'helio',
  skill: 'Heliotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 20, area: 4, resist: 'attr:Vaksamhet', does: [{ k: 'lasting', lasting: { id: 'sun-blind', label: 'sun-blinded', blind: true }, seconds: 6, perAdv: 6 }] },
};

export default spell;
