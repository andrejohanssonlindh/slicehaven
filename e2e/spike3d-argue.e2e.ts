/* Browser test: a social conflict in a talk (B3d): holding a household's stool, argue it's yours with one of them; three rounds on the panel (your skills with their pools, both rolls), then how it ended. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OUT, openPage, startEnv, stopEnv, type Env } from './harness';

let env: Env;
beforeAll(async () => {
  env = await startEnv();
});
afterAll(async () => {
  await stopEnv(env);
});

const easy = { 'slicehaven.settings': JSON.stringify({ v: 1, dice: 'result', diceSkin: 'bone', diceClose: 'auto', difficulty: 'easy' }) };

describe('spike3d arguing in a talk', () => {
  it('three rounds against their sheet, then given or not', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    const t = (await w(`(() => {
      for (const hs of w.houses) for (const g of hs.furniture) {
        const t = w.acting.targetOf(g);
        if (t.kind === 'stool' && w.cast.some((c) => c.who.home === t.house)) return t;
      }
      return null;
    })()`)) as { id: string; x: number; z: number; level: number; house: string };
    expect(t).toBeTruthy();
    const strong = '{ id: "hero", dice: () => ({ n: 9, mod: 0 }) }';
    await w(`(w.placeHeroAt(${t.x}, ${t.z}, ${t.level}), w.acting.act('verb:pick-up', ${JSON.stringify(t)}, ${strong}), 0)`);
    expect(await w('w.carrying.holding')).toBe('stool');
    // Stand by one of its household and talk.
    const owner = (await w(`w.cast.find((c) => c.who.home === ${JSON.stringify(t.house)}).who.id`)) as string;
    await w(`(() => { const s = w.talking.personSpot(${JSON.stringify(owner)}); w.placeHeroAt(s.x + 0.8, s.z, s.level); return 0; })()`);
    await page.evaluate((id) => (window as any).spike.talk.open(id), owner);
    await page.waitForSelector('#talk:not([hidden])', { timeout: 15_000 });
    await page.locator('#talk .choices button', { hasText: /^Argue the stool/ }).click();
    for (let n = 1; n <= 3; n++) {
      await page.waitForFunction((n) => (document.querySelector('#talk .choices .round')?.textContent ?? '').includes(`Round ${n} of 3`), n, { timeout: 15_000 });
      if (n === 2) {
        expect(await page.locator('#talk .choices .round').textContent()).toMatch(/comes back with/);
        await page.screenshot({ path: `${OUT}argue-round.png` });
      }
      await page.locator('#talk .choices button').first().click();
    }
    await page.waitForFunction(() => /Control: you/.test(document.querySelector('#talk .log')!.textContent ?? ''), undefined, { timeout: 20_000 });
    await page.screenshot({ path: `${OUT}argue-end.png` });
    expect(await w('w.talking.argument')).toBeNull();
    // Won, the stool is the hero's to keep; lost, it isn't.
    const won = /Keep the stool/.test((await page.locator('#talk .log').textContent()) ?? '');
    expect(await w(`!!w.carry.loose[${JSON.stringify(t.id)}].mine`)).toBe(won);
    expect(await page.locator('#talk .choices .round').count()).toBe(0);
    expect(errors).toEqual([]);
  });
});
