import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../src/content/actions';
import { THINGS } from '../src/content/things';
import { DISSIPATION, MYSTERIES, SPELLS } from '../src/content/magic';
import { Rng } from '../src/core/rng';
import { dissipate, dissipationBand, dissipationBase, flowDice, spellsOf } from '../src/core/magic';
import { type ActTarget, type ActWorld, type Doer, offers, perform } from '../src/core/world3d/actions';
import { ThingStates, pieceId } from '../src/core/world3d/state';
import type { Dice } from '../src/core/chargen/tables';

const pools = (p: Record<string, number>): Doer['dice'] => (s) => ({ n: p[s] ?? 0, mod: 0 }) as Dice;
const witch: Doer = { id: 'witch', dice: pools({ Förnimma: 3, Pyrotropi: 4, Harmonisera: 2 }), spells: spellsOf(['The hearth-fire'], MYSTERIES) };
const plain: Doer = { id: 'plain', dice: pools({ Pyrotropi: 4 }), spells: ['kindle'] };

function world(flow = 0, seed = 1, wet = 0): ActWorld {
  return {
    things: THINGS, states: new ThingStates(THINGS), flags: {}, rng: Rng.fromSeed(seed),
    view: { rain: 0, hour: 12, housesNear: () => 0 },
    flowFor: () => flow, wetOf: () => wet, canSee: () => true,
  };
}

const hearth: ActTarget = { id: pieceId('home', 0, 'hearth'), kind: 'hearth', x: 0, z: 0, level: 0, house: 'home' };
const hay: ActTarget = { id: 'hay@5,5', kind: 'hay', x: 5, z: 5, level: 0, house: null };

describe('magic: the rules', () => {
  it('turns the flow into dice: magic-dead is no cast, very weak −2D6 … extreme +3D6', () => {
    expect(flowDice(-3)).toBeNull();
    expect([-2, -1, 0, 1, 2, 3].map(flowDice)).toEqual([-2, -1, 0, 1, 2, 3]);
  });

  it('starts a dissipation from the flow (very weak 10, normal 20, extreme 35) and bands what is left', () => {
    expect([-2, 0, 3].map(dissipationBase)).toEqual([10, 20, 35]);
    expect([0, 5, 15, 25, 31].map(dissipationBand)).toEqual(['none', 'mild', 'troublesome', 'dangerous', 'crippling']);
  });

  it('takes a Harmonizing roll (at least 1D6) off a dissipation and picks a row of its band', () => {
    for (let seed = 1; seed < 30; seed++) {
      const d = dissipate(0, { n: 0, mod: 0 }, DISSIPATION, Rng.fromSeed(seed));
      expect(d.harmony.dice.n).toBe(1);
      expect(d.left).toBe(Math.max(0, 20 - d.harmony.total));
      if (d.band !== 'none') expect(DISSIPATION[d.band]).toContain(d.row);
    }
  });

  it('knows a mystery by its name as the creator writes it, in any case, and gives its spells', () => {
    expect(spellsOf(['the HEARTH-fire '], MYSTERIES)).toEqual(['kindle', 'call-flame', 'quell-flame']);
    expect(spellsOf(['Something else'], MYSTERIES)).toEqual([]);
    for (const m of Object.values(MYSTERIES)) for (const s of m.spells) expect(SPELLS[s], s).toBeDefined();
  });
});

describe('magic: casting as an action', () => {
  it('offers the spells a reshaped caster knows where they fit, from afar for a far one; never to one who feels nothing', () => {
    const w = world();
    w.states.set(hearth.id, hearth.kind, 'lit', false);
    const at = offers(hearth, hearth, witch, w, ACTIONS);
    expect(at.find((o) => o.id === 'spell:kindle')).toMatchObject({ from: 'spell', skills: ['Pyrotropi'] });
    const far = offers(hay, hay, witch, w, ACTIONS).find((o) => o.id === 'spell:call-flame');
    expect(far?.reach).toBe(10);
    // (Knows the spell, but no Sensing: not reshaped.)
    expect(offers(hearth, hearth, plain, w, ACTIONS).some((o) => o.from === 'spell')).toBe(false);
  });

  it('casts with the aspect skill plus the flow, against the spell’s difficulty, and says what the flow gave', () => {
    const w = world(2);
    w.states.set(hearth.id, hearth.kind, 'lit', false);
    const r = perform('spell:kindle', hearth, hearth, witch, w, ACTIONS);
    expect(r.done).toBe(true);
    expect(r.roll?.dice.n).toBe(6);
    expect(r.roll?.target).toBe(6);
    expect(r.events.some((e) => e.kind === 'say' && e.line.text.includes('very strong: +2D6'))).toBe(true);
    if (r.success) expect(w.states.get(hearth.id, hearth.kind, 'lit')).toBe(true);
  });

  it('is hindered by being wet (fire), and impossible where the flow is dead', () => {
    const w = world(0, 1, 1);
    w.states.set(hearth.id, hearth.kind, 'lit', false);
    expect(perform('spell:kindle', hearth, hearth, witch, w, ACTIONS).roll?.dice.n).toBe(3);
    const dead = perform('spell:kindle', hearth, hearth, witch, world(-3), ACTIONS);
    expect(dead.done).toBe(false);
  });

  it('sets fire to something in sight, and a failed cast dissipates on the caster', () => {
    let lit = 0, failed = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = world(-2, seed);
      const r = perform('spell:call-flame', hay, hay, witch, w, ACTIONS);
      expect(r.done).toBe(true);
      if (r.success) {
        lit++;
        expect(Number(w.states.get(hay.id, hay.kind, 'burning'))).toBe(1);
      } else {
        failed++;
        const d = r.events.find((e) => e.kind === 'dissipate');
        expect(d && d.kind === 'dissipate' && d.d.base).toBe(10);
      }
    }
    expect(lit).toBeGreaterThan(0);
    expect(failed).toBeGreaterThan(0);
  });

  it('can’t be cast on what the caster can’t see, nor by one who doesn’t know it', () => {
    const w = { ...world(), canSee: () => false };
    expect(perform('spell:call-flame', hay, hay, witch, w, ACTIONS).done).toBe(false);
    expect(perform('spell:call-flame', hay, hay, plain, world(), ACTIONS).done).toBe(false);
  });

  it('lets the reshaped feel the flow of fire, longer the better they did', () => {
    const r = perform('verb:sense-flow', null, { x: 0, z: 0, level: 0, house: null }, witch, world(), ACTIONS);
    expect(r.skill).toBe('Förnimma');
    if (r.success) expect(r.events).toContainEqual({ kind: 'sense', aspect: 'pyro', advantages: r.roll!.advantages });
    expect(offers(null, { x: 0, z: 0, level: 0, house: null }, plain, world(), ACTIONS).some((o) => o.id === 'verb:sense-flow')).toBe(false);
  });
});
