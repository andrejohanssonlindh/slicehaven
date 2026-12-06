import type { FightLine } from '../../core/fightmind';

/**
 * The lines anyone with a bow, crossbow or thrown weapon fights by (plan B8d), put at the top of a style: each does
 * nothing for someone without one in hand, so the rest of the style takes over. A blade drawn when they come close,
 * a step back from someone closing in, nock or aim, shoot. And casting (B9), first for one who knows a fight spell.
 */
export const RANGED_LINES: FightLine[] = [
  // (A spell that can be cast in a fight comes first for one who knows it, plan B9; nobody else is touched by it.)
  { do: 'mend', urgent: true },
  { do: 'tend' },
  { do: 'cast' },
  { do: 'mend' },
  { do: 'drawSidearm', within: 3 },
  { do: 'keepAway', within: 5 },
  // (Everyone out past 30 m: shots there mostly go wide, so they walk up rather than trade misses for ever.)
  { when: { foeFurther: 30 }, do: 'closeIn' },
  { do: 'ready' },
  { do: 'shoot' },
];
