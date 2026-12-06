import { DIFFICULTY } from '../../../core/checks';
import type { SpellDef } from '../../../core/world3d/actions';

/**
 * Fire dart (plan B9, ours): a dart of flame flung from the hand at someone in sight within 25 m. In a fight it is cast
 * in the mystic phase: they may dodge against the cast; a hit does 3D6 fire damage (+1D6 an advantage), and fire
 * wounds can set clothes alight. Out of a fight it sets something that burns alight, as Call a flame does, but further.
 */
const fireDart: SpellDef = {
  id: 'fire-dart',
  name: 'Fire dart',
  label: 'Fling a fire dart at the {name}',
  about: 'A dart of flame at someone or something in sight within 25 m: 3D6 fire damage, and it may catch.',
  aspect: 'pyro',
  skill: 'Pyrotropi',
  difficulty: DIFFICULTY.tricky,
  fight: { on: 'foe', reach: 25, resist: 'dodge', does: [{ k: 'harm', dice: 3, type: 'burn', burn: 'fire' }] },
  on: { has: 'material' },
  reach: 25,
  gates: [{ gate: 'reshaped' }, { gate: 'state', key: 'burning', is: 0 }, { gate: 'state', key: 'burnt', is: false }, { gate: 'in-sight' }, { gate: 'owner', act: 'harm' }],
  wet: true,
  noise: { loud: 12, kind: 'fire' },
  success: [{ state: 'burning', value: 1 }, { say: 'A dart of flame leaps from your hand and bursts on the {name}.', tone: 'good' }],
};

export default fireDart;
