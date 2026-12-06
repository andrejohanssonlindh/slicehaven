import type { FightStyle } from '../../../core/fightmind';

/**
 * A healer in a fight (plan B9; the Reeve's `reeve-healer`): goes to whoever is bleeding first, then wards and mends
 * the rest, flings what harm they know only when no friend needs them, keeps out of the press, and yields early.
 */
const style: FightStyle = {
  id: 'reeve-healer',
  spare: 12,
  lines: [
    { when: { alone: true }, do: 'offerYield' },
    { when: { beaten: 1 }, do: 'offerYield' },
    { do: 'mend', urgent: true },
    { do: 'tend', wake: true },
    { do: 'mend' },
    { do: 'cast' },
    { do: 'keepAway', within: 4 },
    { do: 'defend', weights: { defensive: 3, standard: 1 } },
    { do: 'strike', weights: { standard: 1 } },
  ],
};

export default style;
