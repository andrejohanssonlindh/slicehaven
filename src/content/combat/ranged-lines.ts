import type { FightLine } from '../../core/fightmind';

/**
 * The lines anyone with a bow, crossbow or thrown weapon fights by (plan B8d), put at the top of a style: each does
 * nothing for someone without one in hand, so the rest of the style takes over. A blade drawn when they come close,
 * a step back from someone closing in, nock or aim, shoot.
 */
export const RANGED_LINES: FightLine[] = [
  { do: 'drawSidearm', within: 3 },
  { do: 'keepAway', within: 5 },
  { do: 'ready' },
  { do: 'shoot' },
];
