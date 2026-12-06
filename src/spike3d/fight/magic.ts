import type { FightRules } from '../../core/combat';
import type { SpikeWorld } from '../../engine3d/world';
import { DISSIPATION, SPELLS } from '../../content/magic';

/** What a fight needs to know of magic (plan B9): the spells, the table a failed cast is read on, the flow where each fighter stands. */
export const magicRules = (world: () => SpikeWorld): Pick<FightRules, 'spells' | 'dissipation' | 'flowFor'> => ({
  spells: SPELLS,
  dissipation: DISSIPATION,
  flowFor: (id, aspect) => world().acting.world.flowFor?.(id, aspect) ?? 0,
});
