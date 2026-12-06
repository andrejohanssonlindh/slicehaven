import { describe, expect, it } from 'vitest';
import { type Fighter, startFight, swapSides, withoutFighter } from '../src/core/combat';
import { unhurt } from '../src/core/damage';

/** Joining a battle (B8e): the sides renumbered so the player's is side 0, and back; someone getting away. */

const f = (id: string, side: number): Fighter => ({
  id, side, x: 0, z: 0, pools: {}, baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 0,
  armour: { cut: 0, crush: 0, thrust: 0 }, loadDice: 0, weapon: null, shield: null, injuries: unhurt(), drew: false,
});

describe('joining a battle', () => {
  it('swaps a side with side 0, sub-fights and all; twice gives it back', () => {
    const fight = { ...startFight([f('a', 0), f('b', 1), f('c', 1)]), melees: [{ ids: ['a', 'b'], attacker: 1, opened: 1 }], offer: 'b' };
    const s = swapSides(fight, 1);
    expect(s.fighters.map((x) => x.side)).toEqual([1, 0, 0]);
    expect(s.melees[0].attacker).toBe(0);
    expect(s.offer).toBeUndefined();
    const back = swapSides(s, 1);
    expect(back.fighters.map((x) => x.side)).toEqual([0, 1, 1]);
    expect(back.melees[0].attacker).toBe(1);
  });

  it('someone who gets away leaves their sub-fight; one with no foes left in it closes', () => {
    const fight = { ...startFight([f('hero', 0), f('b', 1), f('c', 1), f('d', 0)]), melees: [{ ids: ['hero', 'b'], attacker: 0, opened: 1 }, { ids: ['d', 'c', 'hero'], attacker: 1, opened: 1 }] };
    const w = withoutFighter(fight, 'hero');
    expect(w.fighters.map((x) => x.id)).toEqual(['b', 'c', 'd']);
    expect(w.melees).toEqual([{ ids: ['d', 'c'], attacker: 1, opened: 1 }]);
  });
});
