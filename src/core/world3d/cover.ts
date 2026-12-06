import type { Shape } from './space';
import { lineOfSight, rayThrough } from './vision';

/**
 * Cover for a shot (plan B8d), from what stands in the world. What stops the eye (a trunk, a boulder, a house, a tall
 * wall) stops the shot. Something low between the two (a knee-high wall, a cart, a bale, a bush: a kind's `cover`)
 * makes it harder, if it stands close to the target, as a parapet helps whoever crouches behind it: shooting over your
 * own wall costs you nothing. The highest cover on the line counts, not the sum.
 */

/** How close to the target something low must stand to cover them, metres. */
export const COVER_NEAR = 3;

/** What a shot from `a` to `b` meets: null if something stops it, else the cover on the difficulty (0 none). */
export function coverOnLine(a: { x: number; z: number }, b: { x: number; z: number }, blockers: readonly Shape[], covers: readonly { shape: Shape; cover: number }[]): number | null {
  if (!lineOfSight(a, b, blockers)) return null;
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return 0;
  let best = 0;
  for (const c of covers) {
    if (c.cover <= best) continue;
    const h = rayThrough(c.shape, a.x, a.z, dx / d, dz / d);
    if (h && h[0] < d && d - h[0] <= COVER_NEAR) best = c.cover;
  }
  return best;
}
