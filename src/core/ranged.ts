/**
 * Ranged combat (plan B8d): the parts of the rules that are only about distance and what stands in the way, with no
 * fight in them. The ruleset in our words is `director/design/combat-rules.md` section 3; the design is
 * `director/design/ranged.md`. The shot itself is resolved in `core/combat.ts` (the ranged phase of `resolveRound`).
 *
 * The book's bands become metres (Q45): adjacent up to 2 m (no shooting), short to 10, medium to 25, long to 50, very
 * long to 100 (ours: the book says "across a battlefield"). A weapon reaches as far as its band in the table.
 */

export type Band = 'adjacent' | 'short' | 'medium' | 'long' | 'veryLong';

export const BANDS: Band[] = ['adjacent', 'short', 'medium', 'long', 'veryLong'];

/** The far edge of each band, metres. */
export const BAND_EDGE: Record<Band, number> = { adjacent: 2, short: 10, medium: 25, long: 50, veryLong: 100 };

/** The difficulty to hit at each band (the book). */
export const BAND_DIFFICULTY: Record<Band, number> = { adjacent: Infinity, short: 6, medium: 10, long: 14, veryLong: 18 };

/** The band a distance falls in, or null past very long. */
export function bandOf(metres: number): Band | null {
  for (const b of BANDS) if (metres <= BAND_EDGE[b]) return b;
  return null;
}

/** A weapon's reach as the table writes it ("Short", "Medium", "Long", "Very long"). */
export function reachOf(range: string): Band {
  const r = range.trim().toLowerCase();
  return r.startsWith('very') ? 'veryLong' : r === 'long' ? 'long' : r === 'medium' ? 'medium' : 'short';
}

/** Can a weapon of this reach shoot this far? */
export const withinReach = (reach: Band, metres: number): boolean => {
  const b = bandOf(metres);
  return b !== null && b !== 'adjacent' && BANDS.indexOf(b) <= BANDS.indexOf(reach);
};

/** The table's damage type word for a ranged weapon ("Stick", "Hugg", "Kross"); null for the odd ones (a bola). */
export function rangedType(word: string): 'thrust' | 'cut' | 'crush' | null {
  return word === 'Stick' ? 'thrust' : word === 'Hugg' ? 'cut' : word === 'Kross' ? 'crush' : null;
}

/**
 * Why a shot is harder, each a number on the difficulty: the target fights in a melee (+4), ran this round (+4), stands
 * behind something (from the world: a low wall, a cart, `cover`), carries a shield (its cover value, aware or not),
 * the wind (medium range and beyond), its size.
 */
export type CoverWhy = 'melee' | 'running' | 'cover' | 'shield' | 'wind' | 'size';

/** The difficulty of a shot, and why. */
export interface ShotNeed {
  band: Band;
  metres: number;
  base: number;
  mods: { why: CoverWhy; n: number }[];
  total: number;
}

/** Cover modifiers from the book (p. 87). */
export const COVER = { melee: 4, running: 4 } as const;

/** The wind's strength for a shot (0 calm .. 4 storm) from the weather's force (0–6): 2 a fresh breeze, 3 a strong one, 4 a gale, 5 or more a storm. */
export const windStrength = (force: number): number => Math.max(0, Math.min(4, Math.round(force) - 1));

/** The wind's difficulty by its strength (0 calm .. 4 storm): a fresh breeze +2, a strong one +6, a gale +8; a storm makes it impossible. */
export const WIND_DIFFICULTY = [0, 2, 6, 8, Infinity];

/**
 * How much a shot from `from` to `to` is helped by what stands between, as the world measures it (`core/world3d/cover.ts`):
 * a number on the difficulty (0 nothing), or null when the line is blocked and no shot can be made.
 */
export type LineOf = (from: { x: number; z: number }, to: { x: number; z: number }) => number | null;
