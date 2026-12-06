import type { SpellDef } from '../../../core/world3d/actions';

/** Star-fall (plan B9, ours): Sparks of starlight rain 2 m round someone within 25 m: they may dodge; 2D6 radiance to each of the foe’s side caught. */
const spell: SpellDef = {
  id: 'star-fall',
  name: 'Star-fall',
  label: 'Star-fall',
  about: 'Sparks of starlight rain 2 m round someone within 25 m: they may dodge; 2D6 radiance to each of the foe’s side caught.',
  aspect: 'astro',
  skill: 'Astrotropi',
  difficulty: 14,
  fight: { on: 'foe', reach: 25, area: 2, resist: 'dodge', does: [{ k: 'harm', dice: 2, type: 'burn', burn: 'radiance' }] },
};

export default spell;
