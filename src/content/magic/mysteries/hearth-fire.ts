import type { MysteryDef } from '../../../core/magic';

/** The hearth-fire (plan B9, ours): the fire aspect's first mystery, the magic of the fire you live by. */
const hearthFire: MysteryDef = {
  id: 'hearth-fire',
  name: 'The hearth-fire',
  about: 'Light, call and quell the flame.',
  aspect: 'pyro',
  spells: ['kindle', 'call-flame', 'quell-flame'],
};

export default hearthFire;
