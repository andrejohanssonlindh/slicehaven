import type { MysteryDef } from '../../../core/magic';

/** The river’s mercy (plan B9, ours): A lash of water, wounds washed clean, flames put out. */
const mystery: MysteryDef = {
  id: 'rivers-mercy',
  name: 'The river’s mercy',
  about: 'A lash of water, wounds washed clean, flames put out.',
  aspect: 'hydro',
  spells: ['water-lash', 'clean-wound', 'douse'],
};

export default mystery;
