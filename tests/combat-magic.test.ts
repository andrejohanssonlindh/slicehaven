import { describe, expect, it } from 'vitest';
import { type Choice, type Fighter, type FightRules, type LogLine, castWhy, castable, resolveRound, startFight, weaponFromRow } from '../src/core/combat';
import { unhurt } from '../src/core/damage';
import { Rng } from '../src/core/rng';
import { chooseFor, resolveStyle } from '../src/core/fightmind';
import { FIGHT_MINDS, FIGHT_STYLES } from '../src/content/combat';
import { WOUND_TABLES } from '../src/content/wounds';
import { DISSIPATION, SPELLS } from '../src/content/magic';
import { WEAPONS } from '../src/content/chargen/equipment';

/** Magic in a fight (B9): the mystic phase after the melee, a cast against its difficulty, the dodge, a dissipation, the caster's mind. */

const rules = (flow = 0, over: Partial<FightRules> = {}): FightRules => ({ tables: WOUND_TABLES, ground: 6, spells: SPELLS, dissipation: DISSIPATION, flowFor: () => flow, ...over });
const row = (sv: string) => WEAPONS.find((w) => w.sv === sv)!;

const fighter = (id: string, side: number, x: number, over: Partial<Fighter> = {}): Fighter => ({
  id, side, x, z: 0,
  pools: { Svärd: { n: 4, mod: 0 }, Undvika: { n: 2, mod: 0 }, 'attr:Reaktion': { n: 3, mod: 0 }, 'attr:Livskraft': { n: 3, mod: 2 }, 'attr:Förflyttning': { n: 3, mod: 0 } },
  baseDamage: { n: 2, mod: 0 }, physique: { n: 3, mod: 0 }, baseArmour: 2, armour: { cut: 3, crush: 3, thrust: 2 }, loadDice: 0,
  weapon: { id: `${id}-sword`, weapon: row('Stridssvärd') }, shield: null, injuries: unhurt(), drew: false, ...over,
});
const witch = (id: string, side: number, x: number, over: Partial<Fighter> = {}) => fighter(id, side, x, {
  weapon: null, spells: ['fire-dart'], ...over,
  pools: { ...fighter(id, side, x).pools, Pyrotropi: { n: 6, mod: 0 }, Harmonisera: { n: 2, mod: 0 }, ...(over.pools ?? {}) },
});
const casts = (log: LogLine[]) => log.filter((l): l is Extract<LogLine, { k: 'cast' }> => l.k === 'cast');
const dart = { cast: { spell: 'fire-dart', target: 'foe' } } satisfies Choice;

describe('magic in a fight', () => {
  it('casts in reach and in sight only, and only what they know', () => {
    const w = witch('w', 0, 0), near = fighter('foe', 1, 20), far = fighter('far', 1, 30);
    expect(castable(w, near, rules())).toEqual(['fire-dart']);
    expect(castable(w, far, rules())).toEqual([]);
    expect(castable(w, near, rules(0, { lineOf: () => null }))).toEqual([]);
    expect(castable(fighter('x', 0, 0), near, rules())).toEqual([]);
  });

  it('rolls the aspect skill plus the flow, −1D6 with something in hand; nothing where the flow is dead', () => {
    const s = SPELLS['fire-dart'];
    expect(castWhy(witch('w', 0, 0), s, rules(2))?.dice.n).toBe(8);
    expect(castWhy(witch('w', 0, 0, { weapon: { id: 'd', weapon: row('Dolk') } }), s, rules(0))?.dice.n).toBe(5);
    expect(castWhy(witch('w', 0, 0), s, rules(-3))).toBeNull();
  });

  it('a cast that takes flies at them: they may dodge; a hit burns as a blow lands', () => {
    let hits = 0, dodged = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const quick = fighter('foe', 1, 15, { pools: { ...fighter('foe', 1, 15).pools, Undvika: { n: 6, mod: 0 } } });
      const r = resolveRound(startFight([witch('w', 0, 0), quick]), { w: dart }, rules(1), Rng.fromSeed(seed));
      const c = casts(r.log)[0];
      expect(c).toBeDefined();
      if (!c.ok) continue;
      expect(c.how).toBe('dodge');
      if (c.hit) {
        hits++;
        expect(c.type).toBe('burn');
        expect(c.damage?.weapon).toEqual({ n: 3, mod: 0 });
        expect(c.damage?.extra.n).toBe(c.advantages);
      } else dodged++;
    }
    expect(hits).toBeGreaterThan(5);
    expect(dodged).toBeGreaterThan(0);
  });

  it('a failed cast dissipates on the caster: Harmonizing off the flow’s strength, and the row’s harm', () => {
    let seen = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = witch('w', 0, 0, { pools: { Pyrotropi: { n: 1, mod: 0 } } });
      const r = resolveRound(startFight([w, fighter('foe', 1, 15)]), { w: dart }, rules(-2), Rng.fromSeed(seed));
      const c = casts(r.log)[0];
      if (c.ok) continue;
      seen++;
      expect(c.dissipation?.base).toBe(10);
      if (c.dissipation?.row?.fatigue) expect(r.fight.fighters[0].injuries.fatigueFrom.magic).toBe(c.dissipation.row.fatigue);
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('casting is the main action: an attacker in a melee who casts strikes no blow', () => {
    const f0 = startFight([witch('w', 0, 0, { weapon: { id: 'w-sword', weapon: row('Stridssvärd') } }), fighter('foe', 1, 1.5)]);
    const met = resolveRound(f0, {}, rules(), Rng.fromSeed(3)).fight;
    const m = met.melees[0];
    expect(m).toBeDefined();
    const r = resolveRound({ ...met, melees: [{ ...m, attacker: 0 }] }, { w: dart }, rules(), Rng.fromSeed(4));
    expect(r.log.some((l) => l.k === 'attack' && l.who === 'w')).toBe(false);
    expect(casts(r.log).length).toBe(1);
  });

  it('someone who knows a fight spell casts it by their style; nobody else does', () => {
    const fight = startFight([witch('w', 0, 0), fighter('foe', 1, 15)]);
    const style = resolveStyle('default', FIGHT_STYLES);
    expect(chooseFor(fight, 'w', style, FIGHT_MINDS, Rng.fromSeed(1), undefined, rules()).cast).toEqual({ spell: 'fire-dart', target: 'foe' });
    expect(chooseFor(fight, 'foe', style, FIGHT_MINDS, Rng.fromSeed(1), undefined, rules()).cast).toBeUndefined();
    // (A brigand's style too: the lines for bows and spells stand at the top of it.)
    expect(chooseFor(fight, 'w', resolveStyle('job-brigand', FIGHT_STYLES), FIGHT_MINDS, Rng.fromSeed(1), undefined, rules(-2)).cast).toEqual({ spell: 'fire-dart', target: 'foe' });
  });

  it('the fire dart is a spell out of a fight too (in the world it sets a thing alight)', () => {
    expect(SPELLS['fire-dart'].fight).toMatchObject({ on: 'foe', reach: 25, resist: 'dodge', does: [{ k: 'harm', dice: 3, type: 'burn', burn: 'fire' }] });
    void weaponFromRow;
  });
});
