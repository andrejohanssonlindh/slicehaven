import { type Dice, modify } from '../checks';

/**
 * Tools that help (plan B6; the rules: helpful equipment is a bonus on the roll, +2 a fitting advantage, and +4 turns
 * into +1D6). A kind of thing says what it `helps` (`ThingDef.helps`); whatever the doer carries (in hand, on them,
 * in pockets or the pack) helps every roll whose kind of effort or verb it names. Several different tools add up; two
 * of the same kind help once.
 */

/** What a tool helps: kinds of effort (skill tags: `pick`, `heal`, `perform`) or verbs (`makefire`), and by how many pips. */
export interface Helps {
  with: readonly string[];
  bonus: number;
}

/** The help carried tools give a roll for these keys (its verb id, its kind of effort): the pips, and which tools gave them. */
export function toolHelp(carried: readonly string[], keys: readonly string[], helpsOf: (kind: string) => Helps | undefined): { bonus: number; tools: string[] } {
  let bonus = 0;
  const tools: string[] = [];
  for (const kind of new Set(carried)) {
    const h = helpsOf(kind);
    if (!h || !h.with.some((w) => keys.includes(w))) continue;
    bonus += h.bonus;
    tools.push(kind);
  }
  return { bonus, tools };
}

/** A pool with the tools' pips added (every 4 a die). Nothing to roll stays nothing. */
export const helped = (d: Dice, bonus: number): Dice => (bonus ? modify(d, 0, bonus) : d);
