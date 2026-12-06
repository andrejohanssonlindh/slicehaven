import { describe, expect, it } from 'vitest';
import {
  type Choice, type Fight, type Fighter, type LogLine, canAct, readyToShoot, resolveRound, shotNeed, startFight, weaponFromRow,
} from '../src/core/combat';
import { unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { bandOf, reachOf, withinReach, windStrength } from '../src/core/ranged';
import { coverOnLine } from '../src/core/world3d/cover';
import { circle } from '../src/core/world3d/space';
import { chooseFor, resolveStyle } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_STYLES } from '../src/content/combat';
import { WOUND_TABLES } from '../src/content/wounds';
import { SHIELDS, WEAPONS } from '../src/content/chargen/equipment';
import { shieldFromRow } from '../src/core/combat';

/** Ranged combat (B8d): bands in metres, cover, aiming, nocking and loading, shots before blades cross, the archer's mind. */

const RULES = { tables: WOUND_TABLES, ground: 6 };
const row = (sv: string) => WEAPONS.find((w) => w.sv === sv)!;

const fighter = (id: string, side: number, x: number, z = 0, over: Partial<Fighter> = {}): Fighter => ({
  id, side, x, z,
  pools: { Svärd: { n: 4, mod: 0 }, Båge: { n: 5, mod: 0 }, Armborst: { n: 4, mod: 0 }, Kastvapen: { n: 4, mod: 0 }, Dolk: { n: 3, mod: 0 }, Sköld: { n: 3, mod: 0 }, Undvika: { n: 2, mod: 0 }, 'attr:Reaktion': { n: 3, mod: 0 }, 'attr:Livskraft': { n: 3, mod: 2 }, 'attr:Förflyttning': { n: 3, mod: 0 } },
  baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 2, armour: { cut: 3, crush: 3, thrust: 2 }, loadDice: 0,
  weapon: { id: `${id}-sword`, weapon: row('Stridssvärd') }, shield: null,
  injuries: unhurt(), drew: false, ...over,
});
const archer = (id: string, side: number, x: number, z = 0, over: Partial<Fighter> = {}) => fighter(id, side, x, z, { weapon: { id: `${id}-bow`, weapon: row('Kortbåge') }, ...over });
const shots = (log: LogLine[]) => log.filter((l): l is Extract<LogLine, { k: 'shot' }> => l.k === 'shot');

describe('bands and reach', () => {
  it('metres fall in the book’s bands; a weapon reaches as far as its band', () => {
    expect([1, 8, 20, 40, 90, 120].map(bandOf)).toEqual(['adjacent', 'short', 'medium', 'long', 'veryLong', null]);
    expect(reachOf('Very long')).toBe('veryLong');
    expect(withinReach('long', 45)).toBe(true);
    expect(withinReach('long', 60)).toBe(false);
    expect(withinReach('medium', 1.5)).toBe(false); // adjacent: no shooting
  });

  it('a bow row becomes a ranged weapon: reach, damage, the crossbow’s reload', () => {
    const bow = weaponFromRow(row('Kortbåge'), { n: 2, mod: 0 }, { n: 3, mod: 0 });
    expect(bow.ranged).toEqual({ reach: 'long', type: 'thrust', dice: { n: 4, mod: 2 } });
    const xbow = weaponFromRow(row('Lätt armborst'), { n: 2, mod: 0 }, { n: 3, mod: 0 });
    expect(xbow.ranged?.reload).toBe(6);
    // A thrown axe adds the thrower's base damage.
    expect(weaponFromRow(row('Kastyxa'), { n: 2, mod: 0 }, { n: 3, mod: 0 }).ranged?.dice).toEqual({ n: 5, mod: 0 });
  });

  it('the wind from the weather: calm, a breeze, a storm', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(windStrength)).toEqual([0, 0, 1, 2, 3, 4, 4]);
  });
});

describe('the difficulty of a shot', () => {
  it('is the band’s, with the melee, running, cover, the shield and the wind on it', () => {
    const a = archer('a', 0, 0);
    const t = fighter('t', 1, 20, 0, { ran: true, shield: { id: 'sh', shield: shieldFromRow(SHIELDS.find((s) => s.sv === 'Liten rundsköld')!) } });
    const f: Fight = { ...startFight([a, t, fighter('u', 0, 21, 0)]), melees: [{ ids: ['t', 'u'], attacker: 0, opened: 0 }] };
    const need = shotNeed(f, a, t, { lineOf: () => 8, wind: 1 })!;
    expect(need.band).toBe('medium');
    expect(need.base).toBe(10);
    expect(Object.fromEntries(need.mods.map((m) => [m.why, m.n]))).toEqual({ melee: 4, running: 4, cover: 8, shield: 4, wind: 2 });
    expect(need.total).toBe(32);
  });

  it('can’t be made out of reach, adjacent, or through something solid', () => {
    const a = archer('a', 0, 0);
    expect(shotNeed(startFight([a]), a, fighter('t', 1, 60), {})).toBeNull(); // a short bow reaches 50 m
    expect(shotNeed(startFight([a]), a, fighter('t', 1, 1.5), {})).toBeNull();
    expect(shotNeed(startFight([a]), a, fighter('t', 1, 20), { lineOf: () => null })).toBeNull();
  });

  it('cover from the world: a trunk stops it; a low wall just before the target covers, one by the shooter does not', () => {
    const wall = (x: number) => ({ shape: circle(x, 0, 0.5), cover: 8 });
    expect(coverOnLine({ x: 0, z: 0 }, { x: 20, z: 0 }, [circle(10, 0, 0.4)], [])).toBeNull();
    expect(coverOnLine({ x: 0, z: 0 }, { x: 20, z: 0 }, [], [wall(18.5)])).toBe(8);
    expect(coverOnLine({ x: 0, z: 0 }, { x: 20, z: 0 }, [], [wall(1.5)])).toBe(0);
    expect(coverOnLine({ x: 0, z: 0 }, { x: 20, z: 0 }, [], [wall(18.5), { shape: circle(19, 0.2, 0.3), cover: 4 }])).toBe(8);
  });
});

describe('shooting', () => {
  it('a shot is a roll against the higher of the difficulty and the dodge; aiming adds +2', () => {
    let seen = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const f = startFight([archer('a', 0, 0, 0, { loaded: true }), fighter('t', 1, 30)]);
      const r = resolveRound(f, { a: { shoot: 't', aim: true } }, RULES, Rng.fromSeed(seed));
      const [s] = shots(r.log);
      expect(s.need.total).toBe(14); // long range
      expect(s.attackWhy.mods.find((m) => m.why === 'aim')?.dice).toEqual({ n: 0, mod: 2 });
      expect(s.hit).toBe(s.attack.total >= Math.max(14, s.defend?.total ?? 0));
      if (s.hit) {
        seen++;
        expect(s.result).toBeDefined();
      }
      // The arrow is spent.
      expect(r.fight.fighters[0].loaded).toBeFalsy();
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('a bow with Bågpil nocks with the shot for 1 fatigue; a crossbow must be loaded first', () => {
    const f = startFight([archer('a', 0, 0), fighter('t', 1, 15)]);
    expect(readyToShoot(f.fighters[0])).toBe(true);
    const r = resolveRound(f, { a: { shoot: 't' } }, RULES, Rng.fromSeed(2));
    expect(shots(r.log)[0].nock).toBe('quick');
    expect(r.fight.fighters[0].injuries.fatigueFrom.nock).toBe(1);
    const x = fighter('x', 0, 0, 0, { weapon: { id: 'x-xbow', weapon: row('Lätt armborst') } });
    expect(readyToShoot(x)).toBe(false);
    expect(shots(resolveRound(startFight([x, fighter('t', 1, 15)]), { x: { shoot: 't' } }, RULES, Rng.fromSeed(2)).log)).toHaveLength(0);
  });

  it('loading a crossbow: a roll against Omladdning; under 3 advantages it takes the main action too', () => {
    let fast = 0, slow = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const x = fighter('x', 0, 0, 0, { weapon: { id: 'x-xbow', weapon: row('Lätt armborst') } });
      const r = resolveRound(startFight([x, fighter('t', 1, 15)]), { x: { load: true, shoot: 't' } }, RULES, Rng.fromSeed(seed));
      const l = r.log.find((q) => q.k === 'load') as Extract<LogLine, { k: 'load' }>;
      expect(l.roll?.target).toBe(6);
      const shot = shots(r.log).length;
      if (l.slow) { slow++; expect(shot).toBe(0); }
      else { fast++; expect(shot).toBe(1); }
    }
    expect(fast).toBeGreaterThan(0);
    expect(slow).toBeGreaterThan(0);
  });

  it('a thrown weapon leaves the hand and lies where it lands', () => {
    const k = fighter('k', 0, 0, 0, { weapon: { id: 'k-knife', weapon: row('Kastkniv') } });
    const r = resolveRound(startFight([k, fighter('t', 1, 8)]), { k: { shoot: 't' } }, RULES, Rng.fromSeed(4));
    const [s] = shots(r.log);
    expect(s.thrown).toBe(true);
    expect(r.fight.fighters[0].weapon).toBeNull();
    expect(r.fight.ground.find((g) => g.id === 'k-knife')).toMatchObject(s.lands);
  });

  it('no shooting from inside a melee; a foe charging is shot at on the way in (the ranged phase first); who shot strikes no blow', () => {
    const f: Fight = { ...startFight([archer('a', 0, 0, 0, { loaded: true }), fighter('m', 1, 1.5), fighter('t', 1, 20)]), melees: [{ ids: ['a', 'm'], attacker: 0, opened: 0 }] };
    expect(shots(resolveRound(f, { a: { shoot: 't' } }, RULES, Rng.fromSeed(1)).log)).toHaveLength(0);
    // A foe runs up as the archer shoots: the shot first, then they meet.
    const g = startFight([archer('a', 0, 0, 0, { loaded: true }), fighter('r', 1, 4)]);
    const r = resolveRound(g, { a: { shoot: 'r' }, r: { move: { x: 1.5, z: 0 } } }, RULES, Rng.fromSeed(1));
    const kinds = r.log.map((l) => l.k);
    expect(kinds.indexOf('shot')).toBeGreaterThan(-1);
    if (kinds.includes('open')) expect(kinds.indexOf('shot')).toBeLessThan(kinds.indexOf('open'));
    expect(r.log.some((l) => l.k === 'attack' && l.who === 'a')).toBe(false);
  });

  it('a target busy in a melee who dodges a shot pays 1 fatigue', () => {
    const f: Fight = { ...startFight([archer('a', 0, 0, 0, { loaded: true }), fighter('t', 1, 20), fighter('u', 0, 21)]), melees: [{ ids: ['t', 'u'], attacker: 0, opened: 0 }] };
    const r = resolveRound(f, { a: { shoot: 't' } }, RULES, Rng.fromSeed(6));
    const [s] = shots(r.log);
    expect(s.how).toBe('dodge');
    expect(r.fight.fighters.find((q) => q.id === 't')!.injuries.fatigueFrom.outside).toBe(1);
  });

  it('drawing a blade with a bow in hand lets the bow fall', () => {
    const a = archer('a', 0, 0, 0, { belt: [{ id: 'a-dagger', weapon: row('Dolk') }] });
    const r = resolveRound(startFight([a, fighter('t', 1, 3)]), { a: { draw: 'a-dagger' } }, RULES, Rng.fromSeed(1));
    expect(r.fight.fighters[0].weapon?.id).toBe('a-dagger');
    expect(r.fight.ground.some((g) => g.id === 'a-bow')).toBe(true);
  });
});

describe('the archer’s mind', () => {
  const style = resolveStyle('job-soldier', FIGHT_STYLES);
  it('nocks, then aims and shoots at the easiest target; backs off from one closing in; draws a blade when close', () => {
    const rng = Rng.fromSeed(1);
    const f = startFight([archer('a', 0, 0), fighter('t', 1, 20), fighter('m', 1, 8, 0)]);
    const c1 = chooseFor(f, 'a', style, FIGHT_MINDS, rng);
    expect(c1.load).toBe(true);
    expect(c1.shoot).toBe('m');
    const loaded: Fight = { ...f, fighters: f.fighters.map((x) => (x.id === 'a' ? { ...x, loaded: true } : x)) };
    expect(chooseFor(loaded, 'a', style, FIGHT_MINDS, rng).aim).toBe(true);
    // Someone 4 m away: step back.
    const near = startFight([archer('a', 0, 0), fighter('m', 1, 4)]);
    expect(chooseFor(near, 'a', style, FIGHT_MINDS, rng).move?.x).toBeLessThan(0);
    // With a dagger at the belt and a foe 2.5 m off: draw it.
    const close = startFight([archer('a', 0, 0, 0, { belt: [{ id: 'd', weapon: row('Dolk') }] }), fighter('m', 1, 2.5)]);
    expect(chooseFor(close, 'a', style, FIGHT_MINDS, rng).draw).toBe('d');
    // A sword in hand: none of it.
    const sw = chooseFor(startFight([fighter('s', 0, 0), fighter('m', 1, 20)]), 's', style, FIGHT_MINDS, rng);
    expect(sw.shoot).toBeUndefined();
    expect(sw.move).toBeDefined();
  });

  it('archers and swords on both sides play to an end', () => {
    for (const seed of [1, 2, 3, 4]) {
      const rng = Rng.fromSeed(seed);
      const team = (s: number, x: number): Fighter[] => [
        fighter(`${s}s0`, s, x, -3), fighter(`${s}s1`, s, x, 3),
        archer(`${s}a0`, s, x * 1.6, -2, { belt: [{ id: `${s}a0-d`, weapon: row('Dolk') }] }), archer(`${s}a1`, s, x * 1.6, 2, { belt: [{ id: `${s}a1-d`, weapon: row('Dolk') }] }),
      ];
      let fight = startFight([...team(0, -15), ...team(1, 15)]);
      const styles = [resolveStyle('job-soldier', FIGHT_STYLES), resolveStyle('job-brigand', FIGHT_STYLES)];
      let rounds = 0;
      while (fight.winner === null && rounds < 60) {
        rounds++;
        const choices: Record<string, Choice> = {};
        for (const f of fight.fighters) if (canAct(f)) choices[f.id] = chooseFor(fight, f.id, styles[f.side], FIGHT_MINDS, rng);
        fight = resolveRound(fight, choices, RULES, rng).fight;
      }
      expect(fight.winner, `seed ${seed}`).not.toBeNull();
    }
  });
});
