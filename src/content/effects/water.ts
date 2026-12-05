import type { WaterDef, WaterKind } from '../../core/world3d/water';

/**
 * Water by where it came from (plan B14, `core/world3d/water.ts`). The book gives no numbers for bad water, so these are
 * ours, in its terms: sickness is the rules' infection (level / difficulty), the mild one as a weak blood poison gives
 * (1/4). Open water rarely sickens a hale drinker; a puddle often does. Boiling makes any of it clean.
 */
export const WATER: Record<WaterKind, WaterDef> = {
  clean: { name: 'clean water' },
  open: { name: 'lake water', sickens: { resist: 6, infection: { level: 1, diff: 4 } } },
  foul: { name: 'puddle water', sickens: { resist: 10, infection: { level: 1, diff: 6 } } },
};

/** How near open water you must stand to drink or fill from it, metres from its edge. And how full the hollows must be (0..1) for a puddle. */
export const WATER_REACH = 1.5;
export const PUDDLE_FULL = 0.25;
/** Minutes to boil a skin of water over a fire. */
export const BOIL_MINUTES = 20;
