import { DIFFICULTY } from '../../../core/checks';
import type { VerbDef } from '../../../core/world3d/actions';

/**
 * Mend something smashed (plan B7, things that break): a craft roll, tricky, harder for something sturdy; half an hour
 * either way. The crafts that fix furniture and cloth (as the skill library's mending hooks), else Agility at −2D6 for
 * anyone with a hammer and patience. Craft tools help (its effort is `craft`). Mended, it stands as it stood. In
 * someone's house it is using their things without asking.
 */
const mend: VerbDef = {
  id: 'mend',
  label: 'Mend the {name}',
  on: { has: 'toughness' },
  gates: [{ gate: 'state', key: 'broken', is: true }, { gate: 'hands-free' }, { gate: 'owner', act: 'use' }],
  roll: {
    skills: ['H:Snickare', 'H:Timmerman', 'H:Byggare', 'H:Skräddare', 'H:Lädermakare', 'H:Repslagare', 'E:Lappa & laga'],
    attr: 'attr:Förflyttning', difficulty: DIFFICULTY.tricky, effort: 'craft',
    harder: [{ fact: 'sturdy', add: 2, note: 'it is big and heavy to put back together' }],
  },
  takes: 30,
  // (Knocking pegs back in.)
  noise: { loud: 10, kind: 'knock' },
  success: [{ state: 'broken', value: false }, { say: 'You fit the pieces of the {name} back together. It will hold.', tone: 'good' }],
  failure: [{ say: 'Half an hour, and the {name} is still in pieces.', tone: 'bad' }],
};

export default mend;
