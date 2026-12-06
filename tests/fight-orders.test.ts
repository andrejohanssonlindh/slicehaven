import { describe, expect, it } from 'vitest';
import { type Fighter, startFight } from '../src/core/combat';
import { unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { chooseFor, resolveStyle, styleProblems, withOrder } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_ORDERS, FIGHT_STYLES, ORDER_LIST } from '../src/content/combat';

/** Standing orders to one's side (B8f): lines in front of a style, a foe they name, the leader's spot. */

const f = (id: string, side: number, x: number, z = 0): Fighter => ({
  id, side, x, z, pools: { Svärd: { n: 3, mod: 0 }, 'attr:Förflyttning': { n: 3, mod: 0 } }, baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 },
  baseArmour: 0, armour: { cut: 0, crush: 0, thrust: 0 }, loadDice: 0, weapon: null, shield: null, injuries: unhurt(), drew: false,
});
const soldier = resolveStyle('default', FIGHT_STYLES);
const rng = () => Rng.fromSeed(5);

describe('fight orders', () => {
  it('every order is well written and listed', () => {
    for (const o of Object.values(FIGHT_ORDERS)) expect(styleProblems({ id: o.id, lines: o.lines }, FIGHT_MINDS, FIGHT_STYLES)).toEqual([]);
    expect(ORDER_LIST.map((o) => o.id)).toEqual(['attack', 'my-foe', 'with-me', 'hold', 'fall-back']);
  });

  it('at my foe: goes for the foe named, not the nearest', () => {
    const fight = startFight([f('ally', 0, 0), f('near', 1, 6), f('far', 1, 0, 14)]);
    const c = chooseFor(fight, 'ally', withOrder(soldier, FIGHT_ORDERS['my-foe']), FIGHT_MINDS, rng(), undefined, undefined, { target: 'far' });
    expect(c.move!.z).toBeGreaterThan(5);
    expect(Math.abs(c.move!.x)).toBeLessThan(0.5);
  });

  it('hold here: no moving at all; with me: back to the leader, and at a foe coming at them', () => {
    const fight = startFight([f('ally', 0, 0), f('foe', 1, 12)]);
    expect(chooseFor(fight, 'ally', withOrder(soldier, FIGHT_ORDERS.hold), FIGHT_MINDS, rng()).move).toBeUndefined();
    const back = chooseFor(fight, 'ally', withOrder(soldier, FIGHT_ORDERS['with-me']), FIGHT_MINDS, rng(), undefined, undefined, { leader: { x: -12, z: 0 } });
    expect(back.move!.x).toBeLessThan(0);
    const guard = chooseFor(fight, 'ally', withOrder(soldier, FIGHT_ORDERS['with-me']), FIGHT_MINDS, rng(), undefined, undefined, { leader: { x: 9, z: 0 } });
    expect(guard.move!.x).toBeGreaterThan(5);
  });

  it('fall back: towards the leader, away from the foe', () => {
    const fight = startFight([f('ally', 0, 0), f('foe', 1, 4)]);
    const c = chooseFor(fight, 'ally', withOrder(soldier, FIGHT_ORDERS['fall-back']), FIGHT_MINDS, rng(), undefined, undefined, { leader: { x: -15, z: 0 } });
    expect(c.move!.x).toBeLessThan(0);
  });
});
