/* Browser test: a battle the hero watches (B8c, B8d archers): on the field, blow the war horn; both bands march out, and when one sees the other a battle starts; it plays itself round by round (sub-fights, blows floating up, the log, who is down struck through), at a faster speed, to its end; OK ends it, the world goes on, and the injuries are kept. The hero joins a side (B8e), gets away, joins again and fights it out; leads their side by orders and steers each ally (B8f). */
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
    await page.waitForSelector('#battle button[data-move="ok"]', { timeout: 300_000 });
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
  }, 420_000);

  it('the hero joins a side, gets away (it goes on without them), joins again and fights it to the end', async () => {
    const settings = { 'slicehaven.settings': JSON.stringify({ v: 1, dice: 'result', diceSkin: 'bone', diceClose: 'auto', fight: 'fast' }) };
    const { page, errors } = await openPage(env, '/spike3d/?map=field&nogov&taps=1', { storage: settings });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; const battle = window.spike.battle; return ${fn}; })()`);
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    // (A hero who can hold their own.)
    await w(`(Object.assign(window.spike.hero.dice, { Svärd: { n: 6, mod: 0 }, Slagsmål: { n: 5, mod: 0 }, Undvika: { n: 5, mod: 0 } }), 0)`);
    const horn = await w(`(() => {
      for (const lc of w.chunks.values()) for (const g of lc.standing.objects) if (g.userData.thing?.kind === 'war-horn') return w.acting.targetOf(g);
      return null;
    })()`);
    await w(`(window.spike.sheet.open(${JSON.stringify(horn)}), 0)`);
    await page.click('#act .offers button:has-text("Blow the war horn")');
    await page.waitForSelector('#battle:not([hidden])', { timeout: 60_000 });
    const reeves = await page.textContent('#battle button[data-move="join:1"]');
    expect(reeves).toMatch(/Reeve/);
    // Join the Reeve's men: the fight page takes the battle over at the next round.
    await page.click('#battle button[data-move="join:1"]');
    await page.waitForSelector('#fight:not([hidden])', { timeout: 30_000 });
    expect(await page.isHidden('#battle')).toBe(true);
    expect(await w('w.fights.fighting.has("hero")')).toBe(true);
    expect(await page.$$eval('#fight .log p', (ps) => ps.some((p) => /You join the Reeve/.test(p.textContent ?? '')))).toBe(true);
    // Get away (still far from them): the battle goes on in its panel, the sides as they were.
    const flee = '#fight .mine button[data-move="flee"]';
    await page.waitForSelector(flee, { state: 'attached', timeout: 30_000 });
    if (!(await page.isVisible(flee))) await page.click('#fight .tabs button[data-tab="other"]');
    await page.click(flee);
    await page.waitForSelector('#battle:not([hidden])', { timeout: 30_000 });
    expect(await w('w.fights.fighting.has("hero")')).toBe(false);
    expect(await page.textContent('#battle button[data-move="join:1"]')).toBe(reeves);
    // Join again and fight on: whatever is there to take, until it is over.
    await page.click('#battle button[data-move="join:1"]');
    await page.waitForSelector('#fight:not([hidden])', { timeout: 30_000 });
    const over = () => page.$$eval('#fight .log p', (ps) => ps.some((p) => /You have won|You are beaten|No one is left|You are dead/.test(p.textContent ?? '')));
    const log = () => page.$$eval('#fight .log p', (ps) => ps.map((p) => p.textContent ?? '').join('\n'));
    for (let i = 0; i < 400 && !(await over()); i++) {
      await page.evaluate(() => {
        for (const k of ['accept', 'atk:standard', 'def:parry:standard', 'def:dodge:standard', 'def:block:standard', 'wait', 'hold']) {
          const b = document.querySelector<HTMLButtonElement>(`#fight .mine button[data-move="${k}"]`);
          if (b && !b.disabled && !b.classList.contains('off')) { b.click(); return; }
        }
      });
      await page.waitForTimeout(700);
    }
    await page.screenshot({ path: `${OUT}/battle-joined.png` });
    if (!(await over())) console.log(await log());
    expect(await over()).toBe(true);
    // Blows fell among the others too, and they are told.
    expect(await page.$$eval('#fight .log p', (ps) => ps.filter((p) => /strikes|thrusts|shoots/.test(p.textContent ?? '')).length)).toBeGreaterThan(2);
    if (!(await w('w.fights.injuriesOf("hero")?.dead'))) {
      await page.click('#fight .mine button[data-move="ok"]');
      expect(await w('w.fights.inFight')).toBe(false);
    }
    expect(errors).toEqual([]);
  }, 420_000);

  it('leading your side: orders for everyone, then steering each ally in turn after your own move', async () => {
    const settings = { 'slicehaven.settings': JSON.stringify({ v: 1, dice: 'result', diceSkin: 'bone', diceClose: 'auto', fight: 'fast' }) };
    const { page, errors } = await openPage(env, '/spike3d/?map=field&nogov&taps=1', { storage: settings });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    const horn = await w(`(() => {
      for (const lc of w.chunks.values()) for (const g of lc.standing.objects) if (g.userData.thing?.kind === 'war-horn') return w.acting.targetOf(g);
      return null;
    })()`);
    await w(`(window.spike.sheet.open(${JSON.stringify(horn)}), 0)`);
    await page.click('#act .offers button:has-text("Blow the war horn")');
    await page.waitForSelector('#battle:not([hidden])', { timeout: 60_000 });
    await page.click('#battle button[data-move="join:1"]');
    await page.waitForSelector('#fight:not([hidden])', { timeout: 30_000 });
    // (Buttons are pressed in the page: on a phone the Allies tab may be folded away.)
    const press = (key: string) => page.evaluate((k) => { const b = document.querySelector<HTMLButtonElement>(`#fight .mine button[data-move="${k}"]`); if (!b || b.disabled) return false; b.click(); return true; }, key);
    const idle = () => page.waitForFunction(() => !!document.querySelector('#fight .mine button[data-move="hold"]:not([disabled]), #fight .mine button[data-move="wait"]:not([disabled])'), null, { timeout: 60_000 });
    await idle();
    // Orders: everyone holds where they stand. A round goes by, and nobody on your side walked.
    expect(await press('allies:all:order:hold')).toBe(true);
    expect(await page.$$eval('#fight .group.allies button.lit', (bs) => bs.map((b) => b.dataset.move))).toContain('allies:all:order:hold');
    const before = await w(`JSON.stringify(window.spike.world.fights.fighting && [...window.spike.world.fights.fighting].filter((id) => id.startsWith('reeve')).map((id) => window.spike.world.fights.fighterAt(id)))`);
    await press('hold');
    await page.waitForTimeout(500);
    await idle();
    const after = await w(`JSON.stringify(window.spike.world.fights.fighting && [...window.spike.world.fights.fighting].filter((id) => id.startsWith('reeve')).map((id) => window.spike.world.fights.fighterAt(id)))`);
    expect(after).toBe(before);
    // Steer: after your move the panel acts for each of them in turn, then the round is played.
    expect(await press('allies:all:steer')).toBe(true);
    await press(await page.$('#fight .mine button[data-move="wait"]:not([disabled])') ? 'wait' : 'hold');
    await page.waitForSelector('#fight.steering', { timeout: 10_000 });
    const steered: string[] = [];
    for (let i = 0; i < 10 && (await page.$('#fight.steering')); i++) {
      steered.push(((await page.textContent('#fight .head')) ?? '').split(':')[0]);
      await press('hold');
      await page.waitForTimeout(300);
    }
    expect(steered.length).toBeGreaterThan(1);
    expect(await page.$('#fight.steering')).toBeNull();
    await page.screenshot({ path: `${OUT}/battle-steer.png` });
    expect(errors).toEqual([]);
  }, 300_000);
});
