import type { MysteryDef } from '../../../core/magic';

/** The fire-lance (plan B9, ours): the fire aspect's fighting mystery. One spell so far; two more come with fights in magic (fading, wards). */
const fireLance: MysteryDef = {
  id: 'fire-lance',
  name: 'The fire-lance',
  about: 'Fire flung to hurt.',
  aspect: 'pyro',
  spells: ['fire-dart', 'fire-ward', 'searing-touch'],
};

export default fireLance;
