import { DIFFICULTY } from '../../../core/checks';
import type { VerbDef } from '../../../core/world3d/actions';
import { HAUL_SKILL } from '../../../core/world3d/carry';

/**
 * Heave something up that is more than you can carry (plan B6, lifting): offered instead of *Pick up* when taking it
 * would put you past your capacity. A Physique roll (toil and haul counts), tricky, harder more than 20 kg past it. Up,
 * it is held like anything picked up, and the load weighs on you (base fatigue, a slower walk); failed, it stays down.
 * Past 40 kg over, the weight gate refuses it outright.
 */
const heave: VerbDef = {
  id: 'heave',
  label: 'Heave up the {name}',
  on: { has: 'size' },
  gates: [
    { gate: 'state', key: 'broken', is: false, optional: true }, { gate: 'size' }, { gate: 'within-capacity', over: true },
    { gate: 'weight' }, { gate: 'hand-for' },
  ],
  roll: {
    skills: ['attr:Kroppsbyggnad', HAUL_SKILL], difficulty: DIFFICULTY.tricky,
    harder: [{ fact: 'far-over-capacity', add: 4, note: 'it is far more than you can carry' }],
  },
  success: [{ carry: 'open' }, { say: 'You get the {name} up, and stagger under it.' }],
  failure: [{ say: 'You strain, but the {name} won\'t come up.', tone: 'bad' }],
};

export default heave;
