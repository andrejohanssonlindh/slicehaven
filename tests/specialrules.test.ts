import { describe, expect, it } from 'vitest';
import { SPECIAL_RULES } from '../src/content/chargen/specialrules';
import { infectionDay, infect, unhurt, withPenalty } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { bodyBonus, readRules } from '../src/core/specialrules';

// Every rule text in the creator's data (`regel:` grants), as written there.
const files = import.meta.glob<string>('../src/content/chargen/**/*.ts', { eager: true, query: '?raw', import: 'default' });
const texts = new Set(Object.values(files).flatMap((src) => [...src.matchAll(/regel:([^;'"`\]]*)/g)].map((m) => m[1].trim())));

describe("the creator's special rules (B15)", () => {
  it('every rule the game reads is one the creator gives, word for word', () => {
    for (const k of Object.keys(SPECIAL_RULES)) expect(texts, k).toContain(k);
  });

  it("dice on the body's rolls: summed per roll, the rest only shown", () => {
    const mine = ['+1D6 on all death and infection rolls.', '+2D6 on all rolls to resist infections and disease.', 'Daggers do +1D6 damage in your hands.'];
    expect(bodyBonus(mine, SPECIAL_RULES)).toEqual({ death: 1, infection: 3 });
    expect(readRules(mine, SPECIAL_RULES).shown).toEqual(['Daggers do +1D6 damage in your hands.']);
  });

  it("a death roll takes the rule's dice, and an infection's day its own too", () => {
    const v = { n: 3, mod: 0, extra: { death: 1, infection: 2 } };
    expect(withPenalty(v, unhurt(), { kind: 'death' })).toEqual({ n: 4, mod: 0 });
    expect(withPenalty(v, unhurt(), { kind: 'shock' })).toEqual({ n: 3, mod: 0 });
    expect(withPenalty(v, unhurt(), { kind: 'death' }, 'infection')).toEqual({ n: 6, mod: 0 });
    const r = infectionDay(infect(unhurt(), 1, 4), v, Rng.fromSeed(1));
    expect(r.roll!.dice.n).toBe(6);
  });
});
