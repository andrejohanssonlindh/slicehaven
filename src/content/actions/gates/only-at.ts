import type { GateDef } from '../../../core/world3d/actions';
import place from './place';

/**
 * As `place`, but where the facts don't hold the action is not offered at all: { "gate": "only-at", "must": ["byWater"] }
 * (drinking where you stand shows only on the shore).
 */
const onlyAt: GateDef = {
  ...place,
  id: 'only-at',
  about: 'Facts that must (or must not) hold where it is done; otherwise the action is not offered.',
  hides: true,
};

export default onlyAt;
