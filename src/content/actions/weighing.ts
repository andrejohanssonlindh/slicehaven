import type { ActTarget, ActWorld, Doer } from '../../core/world3d/actions';
import { HAUL_SKILL, carryCapacity } from '../../core/world3d/carry';

/**
 * What taking up a thing would mean for the doer's load (plan B6), for the gates and facts about weight: what it weighs,
 * what they carry already, what they can carry, and how far past that they would be (0 within it).
 */
export function weighing(target: ActTarget | null, doer: Doer, world: Pick<ActWorld, 'things' | 'holding' | 'carried'>): { kg: number; have: number; can: number; over: number } {
  const kg = target && world.things.has(target.kind) ? world.things.get(target.kind).weight ?? 0 : 0;
  const k = world.holding?.(doer.id);
  const held = k && world.things.has(k) ? world.things.get(k).weight ?? 0 : 0;
  const have = world.carried ? world.carried(doer.id) : held;
  const can = carryCapacity(doer.dice('attr:Kroppsbyggnad'), doer.dice(HAUL_SKILL), doer.load ?? 0);
  return { kg, have, can, over: Math.max(0, have + kg - can) };
}

/** Past this many kilograms over capacity, heaving it up is much harder. */
export const HEAVE_HARD = 20;
