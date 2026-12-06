/* Browser test: magic (B9): someone with the hearth-fire mystery kindles a cold hearth from the act sheet, feels the flow of fire (the map shows it), and the hedge witch knows her spells. */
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
    expect(await w('w.acting.doerOf("witch").spells')).toEqual(['kindle', 'call-flame', 'quell-flame']);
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
});
