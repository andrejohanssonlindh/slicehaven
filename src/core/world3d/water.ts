import type { Dice } from '../chargen/tables';
import { type Roll, rollTest } from '../dice';
import type { Rng } from '../rng';
import type { BodyDice } from '../damage';

/**
 * Water by where it came from (plan B14): a well's is clean, a lake's or a stream's (open water) wants boiling first, a
 * puddle's is foul. Drinking what isn't clean is a Vitality roll against how bad it is; failed, a sickness (the rules'
 * *infection*, with its level and its difficulty: base fatigue, and a death roll a day until it passes, `damage.ts`).
 * The numbers are data (`content/effects/water.ts`). Pure: no world here.
 */
export type WaterKind = 'clean' | 'open' | 'foul';

export interface WaterDef {
  /** What a line calls it ("lake water"). */
  name: string;
  /** Drinking it: the Vitality roll against this, failed, the sickness. None: nothing to fear. */
  sickens?: { resist: number; infection: { level: number; diff: number } };
}

/** Which of two waters is worse (mixed in one skin, the worse wins). */
export const WATER_ORDER: readonly WaterKind[] = ['clean', 'open', 'foul'];
export const worseWater = (a: WaterKind, b: WaterKind): WaterKind => (WATER_ORDER.indexOf(a) >= WATER_ORDER.indexOf(b) ? a : b);
export const isWater = (v: unknown): v is WaterKind => typeof v === 'string' && (WATER_ORDER as readonly string[]).includes(v);

/** Someone drinks: the roll (if the water can sicken), and the infection it gives, or null. */
export function drinkWater(kind: WaterKind, vitality: Dice, defs: Record<WaterKind, WaterDef>, rng: Rng): { roll: Roll | null; infection: { level: number; diff: number } | null } {
  const s = defs[kind].sickens;
  if (!s) return { roll: null, infection: null };
  // (A special rule's dice against sickness count here: "+2D6 on all rolls to resist infections and disease", B15.)
  const extra = (vitality as BodyDice).extra?.infection ?? 0;
  const roll = rollTest(extra && vitality.n > 0 ? { n: Math.max(1, vitality.n + extra), mod: vitality.mod } : vitality, s.resist, rng, 'Vitality');
  return { roll, infection: roll.success ? null : { ...s.infection } };
}
