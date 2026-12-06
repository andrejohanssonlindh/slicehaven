import type { FightStyle } from '../../../core/fightmind';
import { RANGED_LINES } from '../ranged-lines';

/**
 * A soldier in a band (B8c): goes to the side of a friend already fighting, so two stand against one; alone against
 * several, swings at them all or holds them off carefully; presses a flagging foe; gives up only when the rest of the
 * band is down and it is going badly. Lets a beaten foe yield.
 */
const style: FightStyle = {
  id: 'job-soldier',
  spare: 12,
  lines: [
    { when: { alone: true, beaten: 1 }, do: 'offerYield' },
    { when: { beaten: 2 }, do: 'offerYield' },
    ...RANGED_LINES,
    { do: 'pickUp' },
    { do: 'closeIn', pick: 'help', run: true },
    { when: { attacking: true, outnumbered: true }, do: 'strike', weights: { standard: 2, group: 3 } },
    { when: { attacking: true, foeBeaten: 1 }, do: 'strike', weights: { standard: 2, powerful: 2 } },
    { do: 'strike', weights: { standard: 4, quick: 2, powerful: 1 } },
    { when: { outnumbered: true }, do: 'defend', weights: { standard: 1, defensive: 3 } },
    { do: 'defend', weights: { standard: 4, defensive: 2, counter: 1 } },
  ],
};

export default style;
