import type { MysteryDef } from '../../../core/magic';

/** The mountain’s skin (plan B9, ours): Skin of stone, ground that heaves, stones that fly. */
const mystery: MysteryDef = {
  id: 'mountain-skin',
  name: 'The mountain’s skin',
  about: 'Skin of stone, ground that heaves, stones that fly.',
  aspect: 'geo',
  spells: ['stone-skin', 'trip-ground', 'hurl-stone'],
};

export default mystery;
