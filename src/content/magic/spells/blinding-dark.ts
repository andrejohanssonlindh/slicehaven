import type { SpellDef } from '../../../core/world3d/actions';

/** Blinding dark (plan B9, ours): A pall of darkness 3 m round someone within 15 m: everyone of the foe’s side in it is blinded for two rounds (+1 an advantage) unless their eyes are quick. */
const spell: SpellDef = {
  id: 'blinding-dark',
  name: 'Blinding dark',
  label: 'Blinding dark',
  about: 'A pall of darkness 3 m round someone within 15 m: everyone of the foe’s side in it is blinded for two rounds (+1 an advantage) unless their eyes are quick.',
  aspect: 'skoto',
  skill: 'Skototropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 15, area: 3, resist: 'attr:Vaksamhet', does: [{ k: 'lasting', lasting: { id: 'in-darkness', label: 'blind in darkness', blind: true }, seconds: 12, perAdv: 6 }] },
};

export default spell;
