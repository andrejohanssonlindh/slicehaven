import type { MysteryDef } from '../../../core/magic';

/** The wind’s hand (plan B9, ours): A gust, a shield of wind, a spark of the storm. */
const mystery: MysteryDef = {
  id: 'winds-hand',
  name: 'The wind’s hand',
  about: 'A gust, a shield of wind, a spark of the storm.',
  aspect: 'pneumo',
  spells: ['gust', 'wind-shield', 'spark'],
};

export default mystery;
