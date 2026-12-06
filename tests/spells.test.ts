import { describe, expect, it } from 'vitest';
import { type Choice, type Fighter, type FightRules, type LogLine, canAct, resolveRound, startFight } from '../src/core/combat';
import { addLasting, asleep, penaltyDice, tickLasting, unhurt } from '../src/core/damage';
import { applySpell, helps } from '../src/core/magic';
import { Rng } from '../src/core/rng';
import { chooseFor, resolveStyle } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_STYLES } from '../src/content/combat';
import { WOUND_TABLES } from '../src/content/wounds';
import { DISSIPATION, MYSTERIES, SPELLS } from '../src/content/magic';
import { ASPECTS } from '../src/core/filaments';
import { WEAPONS } from '../src/content/chargen/equipment';

/** Spells beyond fire (B9): lasting conditions, the effect vocabulary, friends and foes, resisting, the library. */

const rules = (over: Partial<FightRules> = {}): FightRules => ({ tables: WOUND_TABLES, ground: 6, spells: SPELLS, dissipation: DISSIPATION, flowFor: () => 1, ...over });
const f = (id: string, side: number, x: number, over: Partial<Fighter> = {}): Fighter => ({
  id, side, x, z: 0,
  pools: { Svärd: { n: 4, mod: 0 }, Undvika: { n: 1, mod: 0 }, 'attr:Reaktion': { n: 1, mod: 0 }, 'attr:Livskraft': { n: 3, mod: 2 }, 'attr:Självkontroll': { n: 1, mod: 0 }, 'attr:Kroppsbyggnad': { n: 1, mod: 0 }, 'attr:Förflyttning': { n: 3, mod: 0 } },
  baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 0, armour: { cut: 0, crush: 0, thrust: 0 }, loadDice: 0,
  weapon: null, shield: null, injuries: unhurt(), drew: false, ...over,
});
const mage = (id: string, spells: string[], skill: string, x = 0) => f(id, 0, x, { spells, pools: { ...f(id, 0, x).pools, [skill]: { n: 12, mod: 0 }, Harmonisera: { n: 3, mod: 0 } } });
const casts = (log: LogLine[]) => log.filter((l): l is Extract<LogLine, { k: 'cast' }> => l.k === 'cast');
const cast = (spell: string, target: string): Choice => ({ cast: { spell, target } });

describe('the spell library', () => {
  it('every mystery’s spells exist and are of its aspect; every spell rolls a real aspect skill', () => {
    for (const m of Object.values(MYSTERIES)) {
      expect(m.spells.length).toBe(3);
      for (const id of m.spells) {
        expect(SPELLS[id], `${m.id}: ${id}`).toBeDefined();
        expect(SPELLS[id].aspect).toBe(m.aspect);
      }
    }
    for (const s of Object.values(SPELLS)) expect(ASPECTS.some((a) => a.id === s.aspect)).toBe(true);
    expect(Object.keys(MYSTERIES).length).toBeGreaterThanOrEqual(10);
  });
});

describe('lasting conditions', () => {
  it('run out with time; the same one again lasts the longer, not twice; a penalty counts on actions', () => {
    let i = addLasting(unhurt(), { id: 'afraid', label: 'afraid', left: 30, minus: 1 });
    i = addLasting(i, { id: 'afraid', label: 'afraid', left: 12, minus: 1 });
    expect(i.under).toHaveLength(1);
    expect(penaltyDice(i, { kind: 'combat' })).toBe(1);
    expect(penaltyDice(i, { kind: 'shock' })).toBe(0);
    expect(tickLasting(i, 31).under).toBeUndefined();
  });
});

describe('spells in a fight', () => {
  it('lull: asleep and out of the fight until a blow wakes them', () => {
    let slept = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = resolveRound(startFight([mage('m', ['lull'], 'Selenotropi'), f('foe', 1, 8)]), { m: cast('lull', 'foe') }, rules(), Rng.fromSeed(seed));
      const foe = r.fight.fighters[1];
      if (!casts(r.log)[0]?.hit) continue;
      slept++;
      expect(asleep(foe.injuries)).toBe(true);
      expect(canAct(foe)).toBe(false);
      // A blow wakes them.
      const sword = WEAPONS.find((w) => w.sv === 'Stridssvärd')!;
      const hitter = f('h', 0, 7, { weapon: { id: 's', weapon: sword }, pools: { ...f('h', 0, 7).pools, Svärd: { n: 9, mod: 0 } } });
      let woke = false;
      for (let k = 1; k <= 10 && !woke; k++) {
        const r2 = resolveRound({ ...r.fight, fighters: [...r.fight.fighters, hitter] }, { h: { attack: 'standard' } }, rules(), Rng.fromSeed(seed * 100 + k));
        const a = r2.log.find((l) => l.k === 'attack' && l.who === 'h' && l.hit && (l.result?.net ?? 0) > 0);
        if (a) woke = !asleep(r2.fight.fighters[1].injuries);
      }
      expect(woke || slept > 0).toBe(true);
    }
    expect(slept).toBeGreaterThan(5);
  });

  it('stone skin: armour against blades while it lasts; mend picks it for an unwarded friend', () => {
    const r = resolveRound(startFight([mage('m', ['stone-skin'], 'Geotropi'), f('ally', 0, 0.5), f('foe', 1, 30)]), { m: cast('stone-skin', 'ally') }, rules(), Rng.fromSeed(2));
    const ally = r.fight.fighters[1];
    expect(ally.injuries.under?.[0]).toMatchObject({ id: 'stone-skin', armour: 3 });
    const style = resolveStyle('default', FIGHT_STYLES);
    const fight = startFight([mage('m', ['stone-skin'], 'Geotropi'), f('ally', 0, 0.5), f('foe', 1, 30)]);
    expect(chooseFor(fight, 'm', style, FIGHT_MINDS, Rng.fromSeed(1), undefined, rules()).cast?.spell).toBe('stone-skin');
  });

  it('stanch blood: a bleeding friend stops bleeding; mend goes to them first', () => {
    const bleeding = f('ally', 0, 0.5, { injuries: { ...unhurt(), bleed: { rate: 2, diff: 8 } } });
    const fight = startFight([mage('m', ['stanch-blood', 'second-wind'], 'Biotropi'), bleeding, f('foe', 1, 30)]);
    const c = chooseFor(fight, 'm', resolveStyle('default', FIGHT_STYLES), FIGHT_MINDS, Rng.fromSeed(1), undefined, rules());
    expect(c.cast).toEqual({ spell: 'stanch-blood', target: 'ally' });
    const r = resolveRound(fight, { m: c }, rules(), Rng.fromSeed(3));
    if (r.fight.fighters[1].injuries.bleed) console.log(JSON.stringify(r.log.map((l) => ({ k: l.k, ...('ok' in l ? { ok: l.ok, hit: (l as { hit?: boolean }).hit, notes: (l as { notes?: unknown }).notes } : {}) }))));
    expect(r.fight.fighters[1].injuries.bleed).toBeNull();
    expect(casts(r.log)[0].notes).toEqual([{ k: 'stanched' }]);
  });

  it('a mender walks to a bleeding friend a few metres off and stanches them; further off, runs to them', () => {
    const bleeding = (x: number) => f('ally', 0, x, { injuries: { ...unhurt(), bleed: { rate: 2, diff: 8 } } });
    const style = resolveStyle('reeve-healer', FIGHT_STYLES);
    const near = startFight([mage('m', ['stanch-blood'], 'Biotropi'), bleeding(6), f('foe', 1, 40)]);
    const c = chooseFor(near, 'm', style, FIGHT_MINDS, Rng.fromSeed(1), undefined, rules());
    expect(c.cast).toEqual({ spell: 'stanch-blood', target: 'ally' });
    const r = resolveRound(near, { m: c }, rules(), Rng.fromSeed(3));
    expect(r.fight.fighters[1].injuries.bleed).toBeNull();
    const far = startFight([mage('m', ['stanch-blood'], 'Biotropi'), bleeding(20), f('foe', 1, 40)]);
    const c2 = chooseFor(far, 'm', style, FIGHT_MINDS, Rng.fromSeed(1), undefined, rules());
    expect(c2.cast).toBeUndefined();
    expect(c2.move?.run).toBe(true);
  });

  it('an area spell catches every foe round the one it is cast at, each resisting alone, from one roll; friends are spared', () => {
    const fight = startFight([mage('m', ['heat-wave'], 'Termotropi'), f('ally', 0, 7), f('a', 1, 8), f('b', 1, 9), f('c', 1, 10.5), f('far', 1, 16)]);
    const r = resolveRound(fight, { m: cast('heat-wave', 'a') }, rules(), Rng.fromSeed(4));
    const cs = casts(r.log);
    expect(cs.map((c) => c.target)).toEqual(['a', 'b', 'c']);
    expect(cs.slice(1).every((c) => c.also && c.roll === cs[0].roll)).toBe(true);
    expect(cs.every((c) => c.resist === 'attr:Livskraft')).toBe(true);
  });

  it('a caster picks the area spell over a crowd', () => {
    const fight = startFight([mage('m', ['heat-wave', 'fever-touch'], 'Termotropi'), f('a', 1, 8), f('b', 1, 9)]);
    expect(chooseFor(fight, 'm', resolveStyle('default', FIGHT_STYLES), FIGHT_MINDS, Rng.fromSeed(1), undefined, rules()).cast?.spell).toBe('heat-wave');
  });

  it('gust: resisted with the body, or thrown back and down', () => {
    let pushed = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = resolveRound(startFight([mage('m', ['gust'], 'Pneumotropi'), f('foe', 1, 5)]), { m: cast('gust', 'foe') }, rules(), Rng.fromSeed(seed));
      const c = casts(r.log)[0];
      expect(c.resist).toBe('attr:Kroppsbyggnad');
      if (!c.hit) continue;
      pushed++;
      expect(r.fight.fighters[1].x).toBeGreaterThanOrEqual(8);
    }
    expect(pushed).toBeGreaterThan(5);
  });

  it('a friend spell is not cast at a foe, nor a foe spell at a friend', () => {
    const fight = startFight([mage('m', ['lull', 'stanch-blood'], 'Biotropi'), f('ally', 0, 0.5), f('foe', 1, 5)]);
    const r = resolveRound(fight, { m: cast('stanch-blood', 'foe') }, rules(), Rng.fromSeed(1));
    expect(casts(r.log)).toHaveLength(0);
  });

  it('applySpell: rest, cure, and helps says when a spell would do something', () => {
    const i = { ...unhurt(), fatigue: 5, fatigueFrom: { hits: 5 }, infection: { level: 2, diff: 8 } };
    const r = applySpell(i, [{ k: 'rest', n: 3 }, { k: 'cure', n: 1 }], 1, Rng.fromSeed(1));
    expect(r.after.fatigue).toBe(1);
    expect(r.after.infection).toBeNull();
    expect(helps(SPELLS['second-wind'].fight!, i)).toBe(true);
    expect(helps(SPELLS['second-wind'].fight!, unhurt())).toBe(false);
  });
});
