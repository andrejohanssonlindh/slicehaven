import type { MysteryDef } from '../../../core/magic';

/** The grave’s touch (plan B9, ours): Rot, dread, and death held back. */
const mystery: MysteryDef = {
  id: 'graves-touch',
  name: 'The grave’s touch',
  about: 'Rot, dread, and death held back.',
  aspect: 'nekro',
  spells: ['wither', 'dread', 'hold-death'],
};

export default mystery;
