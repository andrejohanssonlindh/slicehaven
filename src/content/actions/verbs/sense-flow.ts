import { DIFFICULTY } from '../../../core/checks';
import type { VerbDef } from '../../../core/world3d/actions';

/**
 * Feel the flow (plan B9): someone reshaped stills themselves and feels the filaments round them, a Sensing roll. Done,
 * the flow of fire is shown on the map for a while, longer the better it went (fire first; other aspects come with
 * their mysteries). Not offered to anyone who feels nothing of it.
 */
const senseFlow: VerbDef = {
  id: 'sense-flow',
  label: 'Feel the flow of fire',
  on: 'here',
  gates: [{ gate: 'reshaped' }],
  roll: { skills: ['Förnimma'], difficulty: DIFFICULTY.easy },
  takes: 1,
  success: [{ sense: 'pyro' }, { say: 'You still yourself, and the warmth of every flame round you comes to you as threads.', tone: 'good' }],
  failure: [{ say: 'You reach for the flow, and feel only the wind.', tone: 'bad' }],
};

export default senseFlow;
