import type { BurnRules } from '../../core/world3d/effects';

/**
 * Burning (plan B7; rules in `core/world3d/effects.ts`, design director/design/effects.md). The catching difficulties
 * are the rules' own (*burning materials*): straw, paper, oil, wax 2 · cotton, twigs, linen 6 · hard wood, fur,
 * clothes, a deck 10 · silk, wool 14 · leather 18. How big each burns and how long are ours, to be tuned by eye.
 */
export const BURNING: BurnRules = {
  materials: {
    straw: { catches: 2, peak: 3, fuel: 40 },
    cloth: { catches: 6, peak: 3, fuel: 90 },
    wood: { catches: 10, peak: 4, fuel: 300 },
    wool: { catches: 14, peak: 3, fuel: 120 },
    leather: { catches: 18, peak: 2, fuel: 200 },
  },
  round: 4,
  reach: 0.6,
  perDie: 0.25,
};

/**
 * How the map's people meet a fire (plan B7): within `notice` metres on the same floor they react; those whose
 * household it belongs to, and anyone of temper `fightAt` or more (`content/people/temper.ts`: a dwarf, a tirak, a
 * guard), go to put it out; the rest keep away. Those who fight it first fetch a bucket (anything that `douses`) within
 * `bucket` metres on the same floor, if one stands free. Who goes to fight it cries out (heard as loud as `cry` metres
 * in the open); whoever hears it and would fight it (theirs, or bold) comes to the fire within `cryNear` metres of the
 * cry, from any floor or the street.
 */
export const FIRE_REACTION = { notice: 10, fightAt: 1, bucket: 12, cry: 30, cryNear: 12 };

/** The kind of noise the cry of fire is. */
export const FIRE_CRY = 'fire-cry';

/**
 * Who set a fire unseen may still be blamed (plan B7): anyone who finds it, or a fire that spread from it (within
 * `spread` metres of where it was set, within `hours`), and sees its setter within `near` metres of it, takes it as the
 * harm done before their eyes.
 */
export const FIRE_BLAME = { near: 6, spread: 8, hours: 2 };

/** The dice of an open fire by its size (the rules: a torch 1D6, a campfire 2D6), for kinds that are fires. */
export const FIRE_DICE = { torch: 1, campfire: 2 } as const;
