/* Browser test: a battle the hero watches (B8c, B8d archers): on the field, blow the war horn; both bands march out, and when one sees the other a battle starts; it plays itself round by round (sub-fights, blows floating up, the log, who is down struck through), at a faster speed, to its end; OK ends it, the world goes on, and the injuries are kept. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OUT, openPage, startEnv, stopEnv, type Env } from './harness';

let env: Env;
beforeAll(async () => {
  env = await startEnv();
});
afterAll(async () => {
  await stopEnv(env);
});

describe('spike3d battle', () => {
  it('the horn sends both bands out; the battle plays itself to an end and is kept', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=field&nogov&save');
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; const battle = window.spike.battle; return ${fn}; })()`);
    await page.waitForFunction(() => (window as unknown as { spike?: { built?: boolean } }).spike?.built, null, { timeout: 60_000 }).catch(() => undefined);
    await page.waitForTimeout(2500);
    const horn = await w(`(() => {
      for (const lc of w.chunks.values()) for (const g of lc.standing.objects) if (g.userData.thing?.kind === 'war-horn') return w.acting.targetOf(g);
      return null;
    })()`);
    expect(horn).not.toBeNull();
    await w(`(window.spike.sheet.open(${JSON.stringify(horn)}), 0)`);
    await page.click('#act .offers button:has-text("Blow the war horn")');
    // They march out and meet: the battle starts by itself, and the hero is not in it.
    await page.waitForSelector('#battle:not([hidden])', { timeout: 60_000 });
    expect(await w('battle.on')).toBe(true);
    expect(await w('w.fights.fighting.has("hero")')).toBe(false);
    expect(await page.textContent('#battle .title')).toMatch(/against/);
    await page.click('#battle button[data-move="speed"]');
    await page.click('#battle button[data-move="speed"]');
    await page.click('#battle button[data-move="watch"]');
    expect(await w('w.fights.watching')).toBe(true);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/battle.png` });
    // To the end (a few rounds of 6 s at 4×).
    await page.waitForSelector('#battle button[data-move="ok"]', { timeout: 180_000 });
    expect(await page.$$eval('#battle .log p', (ps) => ps.some((p) => /have won|No one is left/.test(p.textContent ?? '')))).toBe(true);
    expect(await page.$$eval('#battle .log p', (ps) => ps.some((p) => /hits|strikes at/.test(p.textContent ?? '')))).toBe(true);
    // The archers shot (B8d).
    expect(await page.$$eval('#battle .log p', (ps) => ps.some((p) => /shoots/.test(p.textContent ?? '')))).toBe(true);
    const down = (await w('Object.keys(w.hurt).length')) as number;
    expect(down).toBeGreaterThan(0);
    await page.click('#battle button[data-move="ok"]');
    expect(await page.isHidden('#battle')).toBe(true);
    expect(await w('w.fights.inFight')).toBe(false);
    // Kept through a reload.
    await page.waitForTimeout(1500);
    await page.reload();
    await page.waitForTimeout(4000);
    expect((await w('Object.keys(w.hurt).length')) as number).toBe(down);
    expect(errors).toEqual([]);
  }, 300_000);
});
