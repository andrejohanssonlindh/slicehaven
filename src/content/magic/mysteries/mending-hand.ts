import type { MysteryDef } from '../../../core/magic';

/** The mending hand (plan B9, ours): Close wounds, ease fever, give back strength. */
const mystery: MysteryDef = {
  id: 'mending-hand',
  name: 'The mending hand',
  about: 'Close wounds, ease fever, give back strength.',
  aspect: 'bio',
  spells: ['stanch-blood', 'ease-fever', 'second-wind'],
};

export default mystery;
