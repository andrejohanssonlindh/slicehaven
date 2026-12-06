import type { SpellDef } from '../../../core/world3d/actions';

/** Heat wave (plan B9, ours): A wave of heat rolls over someone within 10 m and 3 m round them: 2D6 burns to each of the foe’s side caught, unless their body stands it. */
const spell: SpellDef = {
  id: 'heat-wave',
  name: 'Heat wave',
  label: 'Heat wave',
  about: 'A wave of heat rolls over someone within 10 m and 3 m round them: 2D6 burns to each of the foe’s side caught, unless their body stands it.',
  aspect: 'termo',
  skill: 'Termotropi',
  difficulty: 12,
  fight: { on: 'foe', reach: 10, area: 3, resist: 'attr:Livskraft', does: [{ k: 'harm', dice: 2, type: 'burn', burn: 'fire' }] },
};

export default spell;
