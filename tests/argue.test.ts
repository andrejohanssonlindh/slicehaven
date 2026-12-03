import { describe, expect, it } from 'vitest';
import { ARGUMENTS } from '../src/content/arguments';
import { PERSON_KINDS } from '../src/content/people';
import { LIBRARY } from '../src/content/skillweb';
import type { Dice } from '../src/core/checks';
import { Rng } from '../src/core/rng';
import type { Side } from '../src/core/social';
import { type Argument, argueChoices, argueOver, argueRound, argueRoundOf, theirLead } from '../src/core/world3d/argue';
import { CLAIM, DEMAND, type TalkCase, type TalkPerson, newTalkMemory, settleArgument, talk } from '../src/core/world3d/talk';

/** Social conflicts in a talk (plan B3d): three rounds of opposed rolls against their own sheet. */

const wenna = (): TalkPerson => {
  const r = PERSON_KINDS.resolve({ is: ['human', 'job-farmer'] });
  return { id: 'wenna', name: 'Wenna', kind: r.facets.people ?? 'human', tags: r.chain, home: 'home' };
};
const held = { id: 'home/0/stool', name: 'stool', house: 'home', loan: null as number | null, worth: 1 };
const ctx = (opts: { mood?: number; worth?: number; nerve?: { afraid: boolean; bold: boolean } } = {}): TalkCase => {
  const memory = newTalkMemory();
  memory.social.wenna = { talks: 0, mood: opts.mood ?? 0 };
  return { hero: {}, flags: {}, memory, library: LIBRARY, holding: { ...held, worth: opts.worth ?? 1 }, argues: ARGUMENTS, ...(opts.nerve ? { nerve: opts.nerve } : {}) };
};
const pool = (n: number) => (): Dice => ({ n, mod: 0 });
const side = (n: number): Side => ({ dice: pool(n), ids: ['attr:Intryck', 'attr:Självkontroll', 'attr:Vaksamhet', 'attr:Kroppsbyggnad', 'Genomskåda', 'Argumentera', 'Injaga fruktan'] });

/** Start one and play it out with the hero's best choice each round. */
function playOut(offer: string, mine: number, theirs: number, c: TalkCase, seed = 1): { a: Argument; c: TalkCase } {
  const rng = Rng.fromSeed(seed);
  const a = talk(offer, wenna(), { id: 'hero', dice: pool(mine) }, c, rng).argue!;
  const def = ARGUMENTS[offer];
  while (!argueOver(a)) argueRound(a, def, argueChoices(a, def, pool(mine))[0].skill, pool(mine), side(theirs), rng);
  return { a, c };
}

describe('social conflicts in a talk (B3d)', () => {
  it('opens with the pitch, costs a talk, and the lead goes you, them, you; they pick what they lead with', () => {
    const c = ctx(), rng = Rng.fromSeed(3);
    const r = talk(CLAIM, wenna(), { id: 'hero', dice: pool(3) }, c, rng);
    expect(r.lines[0].text).toContain('stool');
    expect(c.memory.social.wenna.talks).toBe(1);
    const a = r.argue!, def = ARGUMENTS[CLAIM];
    expect(argueRoundOf(a)).toEqual({ n: 1, lead: 'me' });
    expect(theirLead(a, def, side(3), rng)).toBeNull();
    argueRound(a, def, 'Argumentera', pool(3), side(3), rng);
    expect(argueRoundOf(a).lead).toBe('them');
    const theirs = theirLead(a, def, side(3), rng)!;
    expect(def.moves).toContain(theirs);
    const round = argueRound(a, def, 'Berättarkonst', pool(3), side(3), rng);
    expect(round.answer).toBe(theirs);
  });

  it('a skill used again rolls 2D6 less, and the last round must be the locked roll if it hasn\'t been made', () => {
    const c = ctx(), rng = Rng.fromSeed(4), def = ARGUMENTS[CLAIM];
    const a = talk(CLAIM, wenna(), { id: 'hero', dice: pool(4) }, c, rng).argue!;
    argueRound(a, def, 'Argumentera', pool(4), side(3), rng);
    expect(argueChoices(a, def, pool(4)).find((x) => x.skill === 'Argumentera')!.dice.n).toBe(2);
    argueRound(a, def, 'Berättarkonst', pool(4), side(3), rng);
    expect(argueChoices(a, def, pool(4)).map((x) => x.skill)).toEqual([def.locked]);
  });

  it('out-argued, they give it to you; out-argued yourself, they think less of you', () => {
    const won = playOut(CLAIM, 10, 1, ctx());
    expect(settleArgument(won.a, ARGUMENTS[CLAIM], wenna(), won.c)).toMatchObject({ success: true, given: held.id });
    expect(won.c.memory.social.wenna.mood).toBe(0);
    const lost = playOut(CLAIM, 1, 10, ctx());
    expect(settleArgument(lost.a, ARGUMENTS[CLAIM], wenna(), lost.c)).toMatchObject({ success: false });
    expect(lost.c.memory.social.wenna.mood).toBe(-1);
  });

  it('a threat that works still costs their liking; one that fails is answered', () => {
    const won = playOut(DEMAND, 10, 1, ctx());
    expect(settleArgument(won.a, ARGUMENTS[DEMAND], wenna(), won.c)).toMatchObject({ success: true, given: held.id });
    expect(won.c.memory.social.wenna.mood).toBe(-1);
    const lost = playOut(DEMAND, 1, 10, ctx());
    expect(settleArgument(lost.a, ARGUMENTS[DEMAND], wenna(), lost.c)).toMatchObject({ success: false, answer: true });
    expect(lost.c.memory.social.wenna.mood).toBe(-2);
  });

  it('the footing: liking helps an argument, nerve a threat; something dear costs more Control', () => {
    const hero = { id: 'hero', dice: pool(3) };
    const liked = talk(CLAIM, wenna(), hero, ctx({ mood: 2 }), Rng.fromSeed(1)).argue!;
    expect(liked.conflict.bonus!.control).toBeGreaterThan(0);
    // (A threat doesn't care whether they like you.)
    expect(talk(DEMAND, wenna(), hero, ctx({ mood: 2 }), Rng.fromSeed(1)).argue!.conflict.bonus).toBeUndefined();
    expect(talk(DEMAND, wenna(), hero, ctx({ nerve: { afraid: true, bold: false } }), Rng.fromSeed(1)).argue!.conflict.bonus!.control).toBe(2);
    expect(talk(DEMAND, wenna(), hero, ctx({ nerve: { afraid: false, bold: true } }), Rng.fromSeed(1)).argue!.conflict.bonus!.control).toBe(-2);
    expect(talk(CLAIM, wenna(), hero, ctx({ worth: 2.5 }), Rng.fromSeed(1)).argue!.cost).toBe(4);
  });
});
