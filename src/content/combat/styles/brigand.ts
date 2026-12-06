import type { FightStyle } from '../../../core/fightmind';
import { RANGED_LINES } from '../ranged-lines';

/**
 * A brigand (B8c): brave in numbers, quick to break when the numbers turn. Goes for a foe nobody else is on (or helps a
 * friend), hits hard while ahead, and asks to yield as soon as their side is outnumbered and they are hurt, or when left
 * alone. Hard to beg off while winning.
 */
const style: FightStyle = {
  id: 'job-brigand',
  spare: 10,
  lines: [
    { when: { alone: true }, do: 'offerYield' },
    { when: { fewer: true, beaten: 0.75 }, do: 'offerYield' },
    { when: { beaten: 1.5 }, do: 'offerYield' },
    ...RANGED_LINES,
    { do: 'pickUp' },
    { do: 'closeIn', pick: 'help', run: true },
    { when: { attacking: true, outnumbering: true }, do: 'strike', weights: { standard: 2, powerful: 3 } },
    { when: { attacking: true, outnumbered: true }, do: 'strike', weights: { standard: 1, group: 1 } },
    { do: 'strike', weights: { standard: 3, quick: 2, powerful: 2 } },
    { do: 'defend', weights: { standard: 3, defensive: 2, counter: 1 } },
  ],
};

export default style;
