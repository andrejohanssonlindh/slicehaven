import type { GateDef } from '../../../core/world3d/actions';
import { reshaped as isReshaped } from '../../../core/magic';

/**
 * Gates for magic (plan B9): `reshaped`, only someone who feels the flow at all (a base value in Sensing) is offered
 * it; `in-sight`, a spell cast at a distance needs the thing in view (nothing that stops the eye between).
 */
const reshaped: GateDef = {
  id: 'reshaped',
  about: 'The doer is reshaped: they have Sensing, and feel the flow at all; otherwise it is not offered.',
  kind: 'requirement',
  hides: true,
  check: ({ doer }) => (isReshaped(doer.dice('Förnimma')) ? null : 'You feel nothing of the flow.'),
};

const inSight: GateDef = {
  id: 'in-sight',
  about: 'The thing acted on is in view of the doer.',
  kind: 'requirement',
  check: ({ doer, target, world }) => (!target || (world.canSee?.(doer.id, target) ?? true) ? null : 'You can\'t see the {name} from here.'),
};

export default [reshaped, inSight];
