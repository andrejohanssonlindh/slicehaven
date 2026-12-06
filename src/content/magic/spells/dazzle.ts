import type { SpellDef } from '../../../core/world3d/actions';

/** Dazzle (plan B9, ours): A blaze of light in the eyes of someone within 15 m, unless they are quick to look away: blinded for two rounds (+1 an advantage). */
const spell: SpellDef = {
  id: 'dazzle',
  name: 'Dazzle',
  label: 'Dazzle',
  about: 'A blaze of light in the eyes of someone within 15 m, unless they are quick to look away: blinded for two rounds (+1 an advantage).',
  aspect: 'foto',
  skill: 'Fototropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 15, resist: 'attr:Vaksamhet', does: [{ k: 'lasting', lasting: { id: 'dazzled', label: 'dazzled', blind: true }, seconds: 12, perAdv: 6 }] },
};

export default spell;
