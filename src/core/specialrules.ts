/**
 * The creator's special rules, read by the game (plan B15). The creator gives each as a line of text (`regel:` in its
 * data, our own wording); the ones the game can read are given here a shape, by that very text
 * (`content/chargen/specialrules.ts`), tagged by where they apply. A rule with no shape yet is only shown. Pure data.
 *
 * First shape: dice on the body's own rolls (the rules' death, shock, infection, bleeding and fear rolls…), added to
 * the pool before injuries take theirs (`damage.ts`, `withPenalty`).
 */
export type BodyRoll = 'death' | 'shock' | 'infection' | 'bleeding' | 'fear' | 'breakrisk';

export interface SpecialRule {
  /** Dice added on these rolls (negative takes off). */
  dice?: { on: readonly BodyRoll[]; n: number };
}

/** Dice on each of the body's rolls, from someone's rules. */
export type BodyBonus = Partial<Record<BodyRoll, number>>;

/** What a set of rules adds to each of the body's rolls; the texts with no shape are left out. */
export function bodyBonus(texts: readonly string[], shapes: Readonly<Record<string, SpecialRule>>): BodyBonus {
  const out: BodyBonus = {};
  for (const t of texts) {
    const d = shapes[t]?.dice;
    if (!d) continue;
    for (const on of d.on) out[on] = (out[on] ?? 0) + d.n;
  }
  return out;
}

/** Which of someone's rules the game reads, and which it only shows. */
export const readRules = (texts: readonly string[], shapes: Readonly<Record<string, SpecialRule>>): { read: string[]; shown: string[] } => ({
  read: texts.filter((t) => !!shapes[t]),
  shown: texts.filter((t) => !shapes[t]),
});
