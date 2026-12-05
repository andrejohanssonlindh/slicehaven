/* Browser test: leads (B11): tap the statue on the Hamlet's west road and the lead is added; the innkeeper can be asked about it and hands over the next; the journal shows both. A letter by the statue, read from the Pack sheet. Overheard leads. */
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

describe('spike3d leads', () => {
  it('a found lead, asked about, grows into the next', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await w('(w.dayMinutes = 0, w.weather.setHour(11), w.placeHeroAt(-50, 3.5), w.heroDir = { x: 0, z: -1 }, w.facing = -Math.PI / 2, 0)');
    await page.waitForTimeout(3000);
    // (Villagers on the green may have been overheard talking of it on the way: start from nothing.)
    await w('(Object.keys(w.leads).forEach((k) => delete w.leads[k]), 0)');
    expect(await w('w.journal.entries.length')).toBe(0);
    // Tap the statue.
    const at = (await page.evaluate(`(() => { const w = window.spike.world; const v = w.camera.position.clone().set(-50, w.store.heightAt(-50, -0.5) + 1.4, -0.5).project(w.camera); const r = document.getElementById('view').getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; })()`)) as { x: number; y: number };
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(600);
    expect(await page.textContent('#notice')).toContain('Lead added');
    expect(await w('w.journal.entries.map((j) => j.id)')).toEqual(['statue-north']);
    await page.screenshot({ path: `${OUT}leads-statue.png` });
    // Now that you know of it, the statue can be studied (a hidden knowledge read, once), by someone with a knowledge skill.
    const t = '(() => { const o = w.layout.props.find((p) => p.lead); return { id: o.kind + "@" + Math.round(o.x * 10) + "," + Math.round(o.z * 10), kind: o.kind, x: o.x, z: o.z, level: 0, house: null }; })()';
    const study = (await w(`w.acting.offersFor(${t}, { id: "hero", dice: () => ({ n: 3, mod: 0 }) }).find((o) => o.id.startsWith("study:"))`)) as { id: string } | undefined;
    expect(study?.id).toBe('study:statue-north');
    // Without one: not offered (there is no attribute to fall back on).
    const none = await w(`w.acting.offersFor(${t}, { id: "hero", dice: (s) => (s.startsWith("attr:") ? { n: 3, mod: 0 } : { n: 0, mod: 0 }) }).some((o) => o.id.startsWith("study:"))`);
    expect(none).toBe(false);
    // The innkeeper cares: asking about it is offered, and tells you of the well.
    const hero = '{ kind: "human", tags: [] }';
    const r = (await w(`w.talking.talkTo("lead:statue-north", "keeper", { id: "hero", dice: () => ({ n: 3, mod: 0 }) }, ${hero})`)) as { done: boolean; lead?: string };
    expect(r.done).toBe(true);
    expect(r.lead).toBe('hesma-well');
    // The journal shows both.
    await page.click('#act .close').catch(() => {});
    await page.click('#journal-open');
    await page.waitForTimeout(300);
    expect(await page.locator('#journal .lead').count()).toBe(2);
    await page.screenshot({ path: `${OUT}leads-journal.png` });
    expect(errors).toEqual([]);
  });

  it('carried: a letter by the statue, packed and read from the Pack sheet; only who knows the script reads it', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await w('(w.dayMinutes = 0, w.weather.setHour(11), w.placeHeroAt(-48.6, 2.4), 0)');
    await page.waitForTimeout(1500);
    await w('(Object.keys(w.leads).forEach((k) => delete w.leads[k]), 0)');
    const letter = (await w(`(() => { const p = w.layout.props.find((q) => q.kind === 'pilgrims-letter'); return { id: p.kind + "@" + Math.round(p.x * 10) + "," + Math.round(p.z * 10), kind: p.kind, x: p.x, z: p.z, level: 0, house: null }; })()`)) as { id: string };
    // Looking at it gives nothing yet: a letter is read.
    expect(await w(`w.journal.lookAt(${JSON.stringify(letter)})`)).toBeNull();
    const r = (await w(`w.acting.act('verb:pack', ${JSON.stringify(letter)}, { id: "hero", dice: () => ({ n: 3, mod: 0 }) })`)) as { done: boolean };
    expect(r.done).toBe(true);
    expect(await w(`!!w.carry.loose[${JSON.stringify(letter.id)}]?.in`)).toBe(true);
    // In the Pack sheet: tap it, Read. The shepherd reads no script.
    await page.click('#pack-open');
    await page.locator(`#pack .item[data-id="${letter.id}"]`).first().click();
    await page.getByRole('button', { name: 'Read', exact: true }).click();
    await page.waitForTimeout(300);
    expect(await page.textContent('#notice')).toContain("can't read");
    expect(await w('Object.keys(w.leads)')).toEqual([]);
    // Someone who writes the Jargian script (as the creator gives it) reads it: what it says, and the lead.
    await page.evaluate('window.spike.hero.scripts = ["Jargisk skrift"]');
    // (Still picked in the sheet.)
    await page.getByRole('button', { name: 'Read', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('notice')!.textContent!.includes('Lead added'), undefined, { timeout: 10_000 });
    expect(await page.textContent('#notice')).toContain('Saint Hesma');
    expect(await w('Object.keys(w.leads)')).toEqual(['hesma-well']);
    await page.screenshot({ path: `${OUT}leads-letter.png` });
    expect(errors).toEqual([]);
  });

  it('overheard: two villagers standing together within hearing hand the hero a lead', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    // Two humans of the map, set side by side out of doors, the hero 4 m off.
    const pair = (await w(`(() => {
      const humans = w.cast.filter((c) => w.talking.talkPerson(c.who.id).tags.includes('human')).slice(0, 2);
      humans.forEach((c, i) => { const a = c.mind.actor; a.x = 10 + i * 1.2; a.z = 20; a.house = null; a.level = 0; a.stair = null; a.legs = []; });
      w.placeHeroAt(10.6, 24, 0);
      return humans.map((c) => c.who.id);
    })()`)) as string[];
    expect(pair.length).toBe(2);
    // (Start from nothing: they may have been overheard already; and they haven't met this hour.)
    await w('(Object.keys(w.leads).forEach((k) => delete w.leads[k]), w.owners.metAt.clear(), w.owners.gossip(), 0)');
    expect(await w('w.leads["statue-north"]?.lines[0] ?? null')).toMatch(/^Overheard: .*wildflowers/);
    expect(await page.locator('#journal-open.new').count()).toBe(1);
    await page.screenshot({ path: `${OUT}leads-overheard.png` });
    expect(errors).toEqual([]);
  });
});
