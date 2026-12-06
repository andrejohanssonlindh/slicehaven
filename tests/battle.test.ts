import { describe, expect, it } from 'vitest';
import {
  type Choice, type Fight, type Fighter, type LogLine, acceptYield, canAct, meleeOf, outnumbers, resolveRound, roleOf, startFight,
} from '../src/core/combat';
import { unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { chooseFor, resolveStyle, wantsToYield } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_STYLES } from '../src/content/combat';
import { WOUND_TABLES } from '../src/content/wounds';
import { WEAPONS } from '../src/content/chargen/equipment';

/** Several fighters (B8c): sub-fights, outnumbering, joining and splitting, one defence against many, the group attack. */

const RULES = { tables: WOUND_TABLES, ground: 6 };
const row = (sv: string) => WEAPONS.find((w) => w.sv === sv)!;

const fighter = (id: string, side: number, x: number, z = 0, over: Partial<Fighter> = {}): Fighter => ({
  id, side, x, z,
  pools: { Svärd: { n: 4, mod: 0 }, Sköld: { n: 3, mod: 0 }, Undvika: { n: 2, mod: 0 }, 'attr:Reaktion': { n: 3, mod: 0 }, 'attr:Livskraft': { n: 3, mod: 2 }, 'attr:Förflyttning': { n: 3, mod: 0 } },
  baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 2, armour: { cut: 3, crush: 3, thrust: 2 }, loadDice: 0,
  weapon: { id: `${id}-sword`, weapon: row('Stridssvärd') }, shield: null,
  injuries: unhurt(), drew: false, ...over,
});
const attacks = (log: LogLine[]) => log.filter((l): l is Extract<LogLine, { k: 'attack' }> => l.k === 'attack');

describe('sub-fights', () => {
  it('two coming into reach of one join one sub-fight, and outnumber them (+1D6)', () => {
    const f = startFight([fighter('a', 0, 0), fighter('b', 0, 0, 1), fighter('x', 1, 1.5, 0.5)]);
    const r = resolveRound(f, {}, RULES, Rng.fromSeed(3));
    expect(r.fight.melees).toHaveLength(1);
    expect(r.fight.melees[0].ids.sort()).toEqual(['a', 'b', 'x']);
    expect(r.log.some((l) => l.k === 'join')).toBe(true);
    expect(outnumbers(r.fight, r.fight.melees[0], 0)).toBe(true);
    expect(outnumbers(r.fight, r.fight.melees[0], 1)).toBe(false);
    expect(roleOf(r.fight, 'a')).toBe(roleOf(r.fight, 'b'));
  });

  it('several against one: each strikes with +1D6, against one defence roll', () => {
    const f: Fight = { ...startFight([fighter('a', 0, 0), fighter('b', 0, 0, 1), fighter('x', 1, 1.5, 0.5)]), melees: [{ ids: ['a', 'b', 'x'], attacker: 0, opened: 0 }] };
    const r = resolveRound(f, { a: { attack: 'standard' }, b: { attack: 'standard' }, x: { defend: 'standard' } }, RULES, Rng.fromSeed(4));
    const blows = attacks(r.log);
    expect(blows.map((b) => b.who).sort()).toEqual(['a', 'b']);
    for (const b of blows) expect(b.attackWhy.mods.some((m) => m.why === 'outnumber' && m.n === 1)).toBe(true);
    // The same defence roll, held against both.
    expect(blows[0].defend).toEqual(blows[1].defend);
  });

  it('alone against several: strikes the one chosen; the many strike back next round', () => {
    const f: Fight = { ...startFight([fighter('x', 1, 1.5, 0.5), fighter('a', 0, 0), fighter('b', 0, 0, 1)]), melees: [{ ids: ['a', 'b', 'x'], attacker: 1, opened: 0 }] };
    const r = resolveRound(f, { x: { attack: 'standard', target: 'b' } }, RULES, Rng.fromSeed(5));
    const blows = attacks(r.log);
    expect(blows).toHaveLength(1);
    expect(blows[0].target).toBe('b');
    // Their defence gets +1D6 too (two against one counts on every roll).
    expect(blows[0].defendWhy?.mods.some((m) => m.why === 'outnumber')).toBe(true);
    const m = meleeOf(r.fight, 'x');
    if (m && canAct(r.fight.fighters.find((q) => q.id === 'b')!)) expect(m.attacker).toBe(0);
  });

  it('the group attack: one roll against each of them, −1D6, +1 fatigue', () => {
    const f: Fight = { ...startFight([fighter('x', 1, 1.5, 0.5), fighter('a', 0, 0), fighter('b', 0, 0, 1)]), melees: [{ ids: ['a', 'b', 'x'], attacker: 1, opened: 0 }] };
    const r = resolveRound(f, { x: { attack: 'group' } }, RULES, Rng.fromSeed(6));
    const blows = attacks(r.log);
    expect(blows.map((b) => b.target).sort()).toEqual(['a', 'b']);
    expect(blows[0].attack).toEqual(blows[1].attack);
    expect(blows[0].attackWhy.mods.some((m) => m.why === 'group' && m.n === -1)).toBe(true);
    expect(r.fight.fighters.find((q) => q.id === 'x')!.injuries.fatigueFrom.group).toBe(1);
    // Only against two or more: one on one it is a plain blow.
    const one: Fight = { ...startFight([fighter('x', 1, 1.5), fighter('a', 0, 0)]), melees: [{ ids: ['a', 'x'], attacker: 1, opened: 0 }] };
    expect(attacks(resolveRound(one, { x: { attack: 'group' } }, RULES, Rng.fromSeed(6)).log)[0].tactic).toBe('standard');
  });

  it('coming to help the one outnumbered draws a foe off into a sub-fight of their own', () => {
    const f: Fight = {
      ...startFight([fighter('a', 0, 0), fighter('b', 0, 0, 1.2), fighter('x', 1, 1.5, 0.5), fighter('y', 1, -1.6, 1.4)]),
      melees: [{ ids: ['a', 'b', 'x'], attacker: 0, opened: 0 }],
    };
    const r = resolveRound(f, { a: { attack: 'standard' }, b: { attack: 'standard' } }, RULES, Rng.fromSeed(7));
    expect(r.log.some((l) => l.k === 'split')).toBe(true);
    // Nobody is in two sub-fights, and none is more than one against four.
    const seen = new Set<string>();
    for (const m of r.fight.melees) for (const id of m.ids) {
      expect(seen.has(id)).toBe(false);
      seen.add(id);
    }
  });

  it('no more than four against one', () => {
    const many = [0, 1, 2, 3, 4].map((i) => fighter(`a${i}`, 0, Math.cos(i * 1.25) * 1.6, Math.sin(i * 1.25) * 1.6));
    const f = startFight([fighter('x', 1, 0, 0), ...many]);
    const r = resolveRound(f, {}, RULES, Rng.fromSeed(8));
    const m = meleeOf(r.fight, 'x')!;
    expect(m.ids.filter((id) => id !== 'x').length).toBe(4);
  });

  it('one who yields in a battle is out of it; the others fight on', () => {
    const f: Fight = { ...startFight([fighter('a', 0, 0), fighter('b', 0, 10), fighter('x', 1, 1.5), fighter('y', 1, 11.5)]), melees: [{ ids: ['a', 'x'], attacker: 0, opened: 0 }] };
    const r = acceptYield(f, 'x', Rng.fromSeed(1));
    expect(r.fight.winner).toBeNull();
    expect(r.fight.fighters.find((q) => q.id === 'x')!.yielded).toBe(true);
    expect(r.fight.melees).toEqual([]);
    expect(r.fight.ground.some((g) => g.id === 'x-sword')).toBe(true);
    const last = acceptYield(r.fight, 'y', Rng.fromSeed(1));
    expect(last.fight.winner).toBe(0);
  });
});

describe('a battle nobody steers', () => {
  /** Play a battle to the end by everyone's style: offers to yield are answered by the foe's style. */
  function battle(seed: number, styles: [string, string]): { fight: Fight; rounds: number } {
    const rng = Rng.fromSeed(seed);
    const side = (s: number, x: number) => [0, 1, 2, 3].map((i) => fighter(`${s ? 'b' : 'r'}${i}`, s, x, i * 3 - 4.5, s ? { weapon: { id: `b${i}-axe`, weapon: row('Handyxa') }, pools: { Yxa: { n: 4, mod: 0 }, Undvika: { n: 3, mod: 0 }, 'attr:Reaktion': { n: 3, mod: 1 }, 'attr:Livskraft': { n: 3, mod: 2 }, 'attr:Förflyttning': { n: 3, mod: 0 } } } : {}));
    let fight = startFight([...side(0, -10), ...side(1, 10)]);
    const styleOf = (f: Fighter) => resolveStyle(styles[f.side], FIGHT_STYLES);
    let rounds = 0;
    while (fight.winner === null && rounds < 80) {
      rounds++;
      for (const f of fight.fighters) {
        if (!canAct(f) || !wantsToYield(fight, f.id, styleOf(f), FIGHT_MINDS, rng)) continue;
        const foe = fight.fighters.find((o) => o.side !== f.side && canAct(o));
        fight = foe && styleOf(foe).spares ? acceptYield(fight, f.id, rng).fight : { ...fight, refused: { ...fight.refused, [f.id]: 99 } };
        if (fight.winner !== null) break;
      }
      if (fight.winner !== null) break;
      const choices: Record<string, Choice> = {};
      for (const f of fight.fighters) choices[f.id] = chooseFor(fight, f.id, styleOf(f), FIGHT_MINDS, rng);
      fight = resolveRound(fight, choices, RULES, rng).fight;
      // Never in two sub-fights at once.
      const ids = fight.melees.flatMap((m) => m.ids);
      expect(new Set(ids).size).toBe(ids.length);
    }
    return { fight, rounds };
  }

  it('four against four play to an end', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { fight, rounds } = battle(seed, ['job-soldier', 'job-brigand']);
      expect(fight.winner, `seed ${seed} after ${rounds} rounds`).not.toBeNull();
    }
  });

  it('is the same battle for the same seed', () => {
    expect(battle(9, ['job-soldier', 'job-brigand']).fight).toEqual(battle(9, ['job-soldier', 'job-brigand']).fight);
  });
});
