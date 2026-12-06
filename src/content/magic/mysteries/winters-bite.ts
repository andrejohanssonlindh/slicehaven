import type { MysteryDef } from '../../../core/magic';

/** The winter’s bite (plan B9, ours): Frost flung, cold that numbs, cold that soothes. */
const mystery: MysteryDef = {
  id: 'winters-bite',
  name: 'The winter’s bite',
  about: 'Frost flung, cold that numbs, cold that soothes.',
  aspect: 'kryo',
  spells: ['frost-bolt', 'numbing-chill', 'cool-burn'],
};

export default mystery;
