import { describe, expect, it } from 'vitest';
import { WATER } from '../src/content/effects/water';
import { infect, infectionDay, unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { drinkWater, worseWater } from '../src/core/world3d/water';

describe('water by where it came from (B14)', () => {
  it('clean water never sickens; lake water seldom does a hale drinker; puddle water often', () => {
    const hale = { n: 4, mod: 0 };
    let lake = 0, puddle = 0;
    for (let s = 1; s <= 200; s++) {
      expect(drinkWater('clean', hale, WATER, Rng.fromSeed(s))).toEqual({ roll: null, infection: null });
      if (drinkWater('open', hale, WATER, Rng.fromSeed(s)).infection) lake++;
      if (drinkWater('foul', hale, WATER, Rng.fromSeed(s)).infection) puddle++;
    }
    expect(lake).toBeLessThan(20);
    expect(puddle).toBeGreaterThan(lake * 2);
    expect(drinkWater('foul', { n: 0, mod: 0 }, WATER, Rng.fromSeed(1)).infection).toEqual({ level: 1, diff: 6 });
  });

  it('the worse water wins in one skin', () => {
    expect(worseWater('clean', 'open')).toBe('open');
    expect(worseWater('foul', 'open')).toBe('foul');
  });

  it('an infection: base fatigue on, a death roll a day, two advantages heal it; sickened twice, harder', () => {
    const sick = infect(unhurt(), 1, 4);
    expect(sick.infection).toEqual({ level: 1, diff: 4 });
    expect(infect(sick, 1, 4).infection!.diff).toBeGreaterThan(4);
    let healed = 0;
    for (let s = 1; s <= 100; s++) {
      const r = infectionDay(sick, { n: 4, mod: 0 }, Rng.fromSeed(s));
      expect(r.roll?.target).toBe(4);
      if (r.injuries.infection === null) healed++;
      expect(r.injuries.dead).toBeFalsy();
    }
    expect(healed).toBeGreaterThan(30);
    expect(infectionDay(unhurt(), { n: 4, mod: 0 }, Rng.fromSeed(1)).roll).toBeNull();
  });
});
