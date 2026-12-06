import type { FightStyle } from '../../../core/fightmind';

/**
 * A fire-witch in a fight (plan B9; the brigands' `brigand-witch`): flings fire from afar, keeps her distance, comes no
 * nearer than she must to have someone in reach, and fights with what she has only when caught. Gives up like a
 * brigand when the numbers turn.
 */
const style: FightStyle = {
  id: 'brigand-witch',
  spare: 10,
  lines: [
    { when: { alone: true }, do: 'offerYield' },
    { when: { fewer: true, beaten: 0.75 }, do: 'offerYield' },
    { when: { beaten: 1.5 }, do: 'offerYield' },
    { do: 'cast' },
    { do: 'keepAway', within: 8 },
    { when: { foeFurther: 20 }, do: 'closeIn' },
    { do: 'strike', weights: { standard: 3, quick: 1 } },
    { do: 'defend', weights: { standard: 2, defensive: 3 } },
  ],
};

export default style;
