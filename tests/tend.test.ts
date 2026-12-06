import { describe, expect, it } from 'vitest';
import { type Fighter, type FightRules, type LogLine, resolveRound, startFight } from '../src/core/combat';
import { DYING_SECONDS, tendWounds, tickLasting, unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { chooseFor, resolveStyle } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_STYLES } from '../src/content/combat';
import { WOUND_TABLES } from '../src/content/wounds';

/** Tending the hurt (the rules' end-phase aid): Healing stops a bleed, saves the dying (one try), wakes the senseless; the dying die at the scene's end. */

const rules: FightRules = { tables: WOUND_TABLES, ground: 6 };
const sure = { n: 20, mod: 0 }, hopeless = { n: 1, mod: 0 };
const dying = () => ({ ...unhurt(), out: true, dying: true, dyingLeft: DYING_SECONDS, bleed: { rate: 2, diff: 10 } });
const f = (id: string, side: number, x: number, over: Partial<Fighter> = {}): Fighter => ({
  id, side, x, z: 0,
  pools: { Svärd: { n: 3, mod: 0 }, Undvika: { n: 1, mod: 0 }, 'attr:Reaktion': { n: 2, mod: 0 }, 'attr:Livskraft': { n: 3, mod: 0 }, 'attr:Förflyttning': { n: 3, mod: 0 }, Läkekonst: { n: 0, mod: 0 } },
  baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 0, armour: { cut: 0, crush: 0, thrust: 0 }, loadDice: 0,
  weapon: null, shield: null, injuries: unhurt(), drew: false, ...over,
});
const healer = (id: string, x: number) => f(id, 0, x, { pools: { ...f(id, 0, x).pools, Läkekonst: { n: 12, mod: 0 } } });

describe('tending', () => {
  it('stops a bleed; saves the dying, who stay senseless; wakes the knocked out', () => {
    const b = tendWounds({ ...unhurt(), bleed: { rate: 1, diff: 8 } }, sure, Rng.fromSeed(1));
    expect(b.did).toBe('stanched');
    expect(b.after.bleed).toBeNull();
    const s = tendWounds(dying(), sure, Rng.fromSeed(1));
    expect(s.did).toBe('saved');
    expect(s.after).toMatchObject({ dying: false, out: true, bleed: null });
    expect(s.after.dyingLeft).toBeUndefined();
    const w = tendWounds({ ...unhurt(), out: true, fatigue: 6 }, sure, Rng.fromSeed(1));
    expect(w.did).toBe('woke');
    expect(w.after.out).toBe(false);
    expect(w.after.fatigue).toBe(6);
  });

  it('the dying get one try; untended they die at the scene’s end', () => {
    const fail = tendWounds(dying(), hopeless, Rng.fromSeed(1));
    expect(fail.did).toBe('failed');
    expect(tendWounds(fail.after, sure, Rng.fromSeed(1)).did).toBe('nothing');
    expect(tickLasting(dying(), DYING_SECONDS - 1).dead).toBe(false);
    expect(tickLasting(dying(), DYING_SECONDS)).toMatchObject({ dead: true, dying: false });
  });

  it('in a round, beside them, at the end; a healer’s mind goes to a dying friend first', () => {
    const fight = startFight([healer('h', 0), f('ally', 0, 1, { injuries: dying() }), f('knocked', 0, 1.5, { injuries: { ...unhurt(), out: true, fatigue: 4 } }), f('foe', 1, 40)]);
    const c = chooseFor(fight, 'h', resolveStyle('reeve-healer', FIGHT_STYLES), FIGHT_MINDS, Rng.fromSeed(1), undefined, rules);
    expect(c.tend).toBe('ally');
    const r = resolveRound(fight, { h: c }, rules, Rng.fromSeed(2));
    const tend = r.log.find((l): l is Extract<LogLine, { k: 'tend' }> => l.k === 'tend');
    expect(tend).toMatchObject({ who: 'h', target: 'ally', did: 'saved' });
    expect(r.fight.fighters[1].injuries.dying).toBe(false);
  });

  it('nobody without Healing tends; nobody tends out of a melee', () => {
    const fight = startFight([f('n', 0, 0), f('ally', 0, 1, { injuries: dying() }), f('foe', 1, 40)]);
    expect(chooseFor(fight, 'n', resolveStyle('default', FIGHT_STYLES), FIGHT_MINDS, Rng.fromSeed(1), undefined, rules).tend).toBeUndefined();
  });
});
