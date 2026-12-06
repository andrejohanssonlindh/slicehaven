/* Browser test: magic (B9): someone with the hearth-fire mystery kindles a cold hearth from the act sheet, feels the flow of fire (the map shows it), and the hedge witch knows her spells; a bleeding villager stanched from the talk sheet; a fire dart cast in a duel. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OUT, openPage, startEnv, stopEnv, type Env } from './harness';

let env: Env;
beforeAll(async () => {
  env = await startEnv();
});
afterAll(async () => {
  await stopEnv(env);
});

const quick = { 'slicehaven.settings': JSON.stringify({ v: 1, dice: 'result', diceSkin: 'bone', diceClose: 'auto' }) };

describe('spike3d magic', () => {
  it('kindles a cold hearth by magic, feels the flow of fire, and the hedge witch knows her spells', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; const sp = window.spike; return ${fn}; })()`);
    // (Walk the hero over to the herbalist's, so its house is built.)
    await w(`(() => { const p = w.layout.houses.find((h) => h.id === 'herbs'); w.placeHeroAt(p.x, p.z + 6, 0); return 0; })()`);
    await page.waitForFunction(() => !!(window as unknown as { spike: { world: { standingOf(id: string): unknown } } }).spike.world.standingOf('herbs'), undefined, { timeout: 60_000 });
    // A caster: reshaped (Sensing), the fire aspect, the mystery; in the herbalist's house with its hearth gone out.
    const hearth = (await w(`(() => {
      Object.assign(sp.hero.dice, { 'Förnimma': { n: 6, mod: 0 }, Pyrotropi: { n: 9, mod: 0 }, Harmonisera: { n: 4, mod: 0 } });
      sp.hero.mysteries = ['The hearth-fire'];
      const hs = w.standingOf('herbs');
      w.placeHeroAt(hs.built.place.x, hs.built.place.z, 0);
      const t = hs.furniture.map((g) => w.acting.targetOf(g)).find((t) => t.kind === 'hearth');
      w.states.set(t.id, t.kind, 'lit', false);
      return t;
    })()`)) as { id: string; kind: string };
    expect(hearth).not.toBeNull();
    expect(await w('w.acting.doerOf("witch").spells')).toEqual(['kindle', 'call-flame', 'quell-flame', 'fire-dart', 'fire-ward', 'searing-touch']);
    await w(`(sp.sheet.open(${JSON.stringify(hearth)}), 0)`);
    await page.click('#act .offers button.spell:has-text("Kindle the hearth")');
    await page.waitForFunction((h) => (window as unknown as { spike: { world: { lights: { fireLit(t: unknown): boolean } } } }).spike.world.lights.fireLit(h), hearth, { timeout: 20_000 });
    // Feel the flow, where you stand.
    await w('(sp.sheet.open(null), 0)');
    await page.click('#act .offers button:has-text("Feel the flow of fire")');
    await page.waitForFunction(() => (window as unknown as { spike: { world: { filaments: { shownAspect: string | null } } } }).spike.world.filaments.shownAspect === 'pyro', undefined, { timeout: 20_000 });
    await page.screenshot({ path: `${OUT}/magic-kindle.png` });
    expect(errors).toEqual([]);
  }, 180_000);

  it('stanches a bleeding villager from the talk sheet (a helping spell cast on someone out of a fight)', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const id = await page.evaluate(`(() => {
      const sp = window.spike, w = sp.world, c = w.cast[0], a = c.mind.actor;
      Object.assign(sp.hero.dice, { 'Förnimma': { n: 5, mod: 0 }, Biotropi: { n: 14, mod: 0 }, Harmonisera: { n: 4, mod: 0 } });
      sp.hero.mysteries = ['The mending hand'];
      const i = { fatigue: 0, fatigueFrom: {}, rested: 0, baseFatigue: 0, shockDue: false, short: [], blinded: false, pain: 0, wounds: {}, bleed: { rate: 1, diff: 8 }, infection: null, ignited: null, internal: 0, broken: [], lost: [], armourOff: [], eyes: 0, features: 0, teeth: 0, genitals: false, attr: {}, hands: 0, out: false, dying: false, dead: false };
      w.fights.setInjuries(c.who.id, i);
      w.placeHeroAt(a.x + 1.2, a.z, a.level ?? 0);
      sp.talk.open(c.who.id);
      return c.who.id;
    })()`);
    const cast = '#talk button.spell:has-text("Cast Stanch blood on them")';
    await page.waitForSelector(cast, { timeout: 20_000 });
    await page.click(cast);
    await page.waitForFunction((who) => (window as unknown as { spike: { world: { fights: { injuriesOf(id: string): { bleed: unknown } | null } } } }).spike.world.fights.injuriesOf(who as string)?.bleed === null, id, { timeout: 30_000 });
    await page.waitForFunction(() => [...document.querySelectorAll('#talk .log p')].some((p) => /The spell takes: Stanch blood/.test(p.textContent ?? '')), undefined, { timeout: 30_000 });
    expect(errors).toEqual([]);
  }, 180_000);

  it('casts a fire dart in a duel (the mystic phase): the log tells the cast and what it did', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=arena&nogov', { storage: { 'slicehaven.settings': JSON.stringify({ v: 1, dice: 'result', diceSkin: 'bone', diceClose: 'auto', difficulty: 'easy' }) } });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    await page.waitForTimeout(1500);
    await page.evaluate(`(() => { const sp = window.spike; Object.assign(sp.hero.dice, { 'Förnimma': { n: 5, mod: 0 }, Pyrotropi: { n: 12, mod: 0 }, Harmonisera: { n: 4, mod: 0 } }); sp.hero.mysteries = ['The fire-lance']; sp.fight.start('gladiator'); return 0; })()`);
    const cast = '#fight .mine button[data-move="cast:fire-dart"]';
    await page.waitForSelector(cast, { state: 'attached', timeout: 60_000 });
    if (!(await page.isVisible(cast))) await page.click('#fight .tabs button[data-tab="other"]');
    await page.click(cast);
    if (await page.$(`${cast}.armed`)) await page.click(cast);
    await page.waitForFunction(() => [...document.querySelectorAll('#fight .log p')].some((p) => /^You cast Fire dart: .* against 10/.test(p.textContent ?? '')), undefined, { timeout: 60_000 });
    await page.screenshot({ path: `${OUT}/magic-dart.png` });
    expect(errors).toEqual([]);
  }, 180_000);
});
