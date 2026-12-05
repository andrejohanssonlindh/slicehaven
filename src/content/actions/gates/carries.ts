import type { GateDef } from '../../../core/world3d/actions';
import type { ThingDef } from '../../../core/world3d/things';

/**
 * The doer carries something on them (in hand, pockets or pack) whose kind says this: { "gate": "carries", "has":
 * "liquid" } (a waterskin to fill), { …, "has": "boils" } (a pan or a kettle). Offered either way, and refused with what
 * is missing (`missing`, or a plain line).
 */
const carries: GateDef = {
  id: 'carries',
  about: 'The doer carries something whose kind says `has` (a waterskin, a pan).',
  kind: 'requirement',
  problem: (use) => (typeof use.has !== 'string' || !use.has ? 'give what the kind must say (has)' : null),
  check({ use, doer, world }) {
    const key = String(use.has) as keyof ThingDef;
    const kinds = world.carriedKinds?.(doer.id) ?? [];
    return kinds.some((k) => world.things.has(k) && !!world.things.get(k)[key]) ? null : String(use.missing ?? 'You have nothing to do it with.');
  },
};

export default carries;
