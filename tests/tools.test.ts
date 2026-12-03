import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../src/content/actions';
import { PERSON_KINDS } from '../src/content/people';
import { LIBRARY } from '../src/content/skillweb';
import { TAGGED } from '../src/content/skillweb/tags';
import { THINGS } from '../src/content/things';
import { Rng } from '../src/core/rng';
import { type ActWorld, type Doer, type Spot, perform, thingName } from '../src/core/world3d/actions';
import { ThingStates } from '../src/core/world3d/state';
import { type TalkCase, newTalkMemory, talk, talkOffers } from '../src/core/world3d/talk';
import { helped, toolHelp } from '../src/core/world3d/tools';

/** Tools that help (plan B6): carried gear adds to the rolls it fits, as the rules give helpful equipment a bonus. */

const helpsOf = (k: string) => (THINGS.has(k) ? THINGS.get(k).helps : undefined);
const doer: Doer = { id: 'hero', dice: () => ({ n: 2, mod: 0 }) };
const out: Spot = { x: 30, z: 30, level: 0, house: null };
const world = (carried: string[]): ActWorld => ({
  things: THINGS, states: new ThingStates(THINGS), flags: {}, rng: Rng.fromSeed(1), library: LIBRARY,
  view: { rain: 0, hour: 12, housesNear: () => 0 }, carriedKinds: () => carried,
});

describe('tools that help (B6)', () => {
  it('adds up different tools that fit, once each; ignores what doesn\'t fit; +4 is a die', () => {
    expect(toolHelp(['thief-tools', 'medical-kit', 'thief-tools'], ['pick'], helpsOf)).toEqual({ bonus: 2, tools: ['thief-tools'] });
    expect(toolHelp(['musical-instrument', 'entertainers-kit'], ['perform'], helpsOf).bonus).toBe(4);
    expect(toolHelp(['loaf'], ['pick'], helpsOf).bonus).toBe(0);
    expect(helped({ n: 2, mod: 3 }, 2)).toEqual({ n: 3, mod: 1 });
    expect(helped({ n: 0, mod: 0 }, 2)).toEqual({ n: 0, mod: 0 });
  });

  it('every tool helps a kind of effort or a verb that exists', () => {
    for (const id of THINGS.placeable) {
      const h = THINGS.get(id).helps;
      for (const w of h?.with ?? []) expect(!!TAGGED[w] || Object.values(ACTIONS.verbs).some((v) => v.id === w), `${id}: ${w}`).toBe(true);
    }
  });

  it('wilderness gear helps make a fire: a bigger pool, and a line saying so', () => {
    const bare = perform('verb:makefire', null, out, doer, world([]), ACTIONS);
    const geared = perform('verb:makefire', null, out, doer, world(['wilderness-gear']), ACTIONS);
    expect(bare.roll!.dice).toEqual({ n: 2, mod: 0 });
    expect(geared.roll!.dice).toEqual({ n: 2, mod: 2 });
    const says = geared.events.flatMap((e) => (e.kind === 'say' ? [e.line.text] : []));
    expect(says).toContain(`Helped by your ${thingName(THINGS.get('wilderness-gear'))}: +2.`);
  });

  it('in a talk, an entertainer\'s kit helps keep someone busy', () => {
    const r = PERSON_KINDS.resolve({ is: ['human', 'job-farmer'] });
    const p = { id: 'wenna', name: 'Wenna', kind: r.facets.people ?? 'human', tags: r.chain };
    const c = (carried: string[]): TalkCase => ({ hero: {}, flags: {}, memory: newTalkMemory(), library: LIBRARY, tools: { carried, helpsOf, nameOf: (k) => thingName(THINGS.get(k)) } });
    const busy = talkOffers(p, c([])).find((o) => /busy/.test(o.label))!;
    const res = talk(busy.id, p, doer, c(['entertainers-kit']), Rng.fromSeed(2));
    expect(res.roll!.dice).toEqual({ n: 2, mod: 2 });
    expect(res.lines.some((l) => /Helped by your entertainer's kit: \+2/.test(l.text))).toBe(true);
    expect(talk(busy.id, p, doer, c([]), Rng.fromSeed(2)).roll!.dice).toEqual({ n: 2, mod: 0 });
  });
});
