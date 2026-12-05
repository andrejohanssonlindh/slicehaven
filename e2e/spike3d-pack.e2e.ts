/* Browser test: the pack (B6), and water in a skin (B14): the hero starts with a pack and kit in pockets and pack; the sheet shows the grids; an add-on is fitted on a side; a thing is taken out, put back from the hand, put down and packed again from the ground; auto-pack; it all stays through a reload. */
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

describe('spike3d pack', () => {
  it('kit, sheet, add-on, take out, put back, put down and pack again, auto-pack, through a reload', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov&save', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    const hero = '{ id: "hero", dice: () => ({ n: 3, mod: 0 }) }';
    const idOf = (kind: string) => w(`Object.keys(w.carry.loose).find((id) => w.carry.loose[id].kind === ${JSON.stringify(kind)})`) as Promise<string>;

    // The kit: a pack worn, the rest laid in; the tinderbox in a pocket.
    expect(await w('w.pack.worn?.l.kind')).toBe('backpack');
    const kinds = (await w('w.pack.items.map((i) => w.carry.loose[i.id].kind).sort()')) as string[];
    expect(kinds).toEqual(['loaf', 'purse', 'side-pouch', 'tinderbox', 'waterskin', 'wilderness-gear']);
    expect(await w(`w.carry.loose[${JSON.stringify(await idOf('purse'))}].in.grid`)).toBe('pocket:0');
    expect(await w(`w.carry.loose[${JSON.stringify(await idOf('tinderbox'))}].in.grid`)).toMatch(/^pocket:/);
    expect(await w('w.pack.carriedKg')).toBeGreaterThan(4);

    // The sheet: pockets and the pack, a thing picked, then moved by tapping a cell.
    await page.click('#pack-open');
    await page.waitForSelector('#pack:not([hidden]) .grid');
    expect(await page.locator('#pack .grid').count()).toBe(3);
    await page.screenshot({ path: `${OUT}pack-sheet.png` });
    const loaf = await idOf('loaf');
    await page.locator(`#pack .item[data-id="${loaf}"]`).first().click();
    expect(await page.locator('#pack .item.picked').count()).toBe(2);
    await page.locator('#pack .grid[data-grid="pack"] .cell').last().click();
    expect(await w(`w.carry.loose[${JSON.stringify(loaf)}].in`)).toMatchObject({ grid: 'pack', x: 3, y: 5 });

    // The side pouch fitted on the left: a grid of its own beside the pack.
    const pouch = await idOf('side-pouch');
    await page.locator(`#pack .item[data-id="${pouch}"]`).first().click();
    await page.getByRole('button', { name: 'Fit on the side' }).click();
    expect(await w(`w.carry.loose[${JSON.stringify(pouch)}].fitted`)).toBe('left');
    expect(await page.locator('#pack .grid[data-grid="side:left"]').count()).toBe(1);
    await page.screenshot({ path: `${OUT}pack-sheet-addon.png` });

    // Taken out into the hand, then put back in from the hand (the verb on the spot where you stand).
    expect(await w(`w.pack.takeOut(${JSON.stringify(loaf)})`)).toBe(true);
    expect(await w('w.carrying.holding')).toBe('loaf');
    const offers = (await w(`w.acting.offersFor(null, ${hero}).map((o) => o.id)`)) as string[];
    expect(offers).toContain('verb:pack-held');
    expect(((await w(`w.acting.act('verb:pack-held', null, ${hero})`)) as { done: boolean }).done).toBe(true);
    expect(await w('w.carrying.holding')).toBeNull();
    expect(await w(`!!w.carry.loose[${JSON.stringify(loaf)}].in`)).toBe(true);

    // Put down on the ground (the wilderness gear, the shepherd's package): it lies there, drawn; packed again from there (yours: no wrong).
    const pan = await idOf('wilderness-gear');
    expect(await w(`w.pack.drop(${JSON.stringify(pan)})`)).toBe(true);
    expect(await w(`w.carrying.looseDrawn.has(${JSON.stringify(pan)})`)).toBe(true);
    const target = await w(`w.acting.targetOf(w.carrying.looseDrawn.get(${JSON.stringify(pan)}).g)`);
    const r = (await w(`w.acting.act('verb:pack', ${JSON.stringify(target)}, ${hero})`)) as { done: boolean; wrongs?: unknown[] };
    expect(r.done).toBe(true);
    expect(r.wrongs ?? []).toEqual([]);
    expect(await w(`w.carrying.looseDrawn.has(${JSON.stringify(pan)})`)).toBe(false);
    expect(await w(`!!w.carry.loose[${JSON.stringify(pan)}].in`)).toBe(true);

    // Auto-pack, then a reload: the same pack, the pouch still fitted.
    expect(await w('w.pack.autoPack()')).toBe(true);
    const before = await w('JSON.stringify(Object.fromEntries(w.pack.items.map((i) => [i.id, i.at])))');
    await page.reload();
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    await page.waitForTimeout(1500);
    expect(await w('JSON.stringify(Object.fromEntries(w.pack.items.map((i) => [i.id, i.at])))')).toBe(before);
    expect(await w(`w.carry.loose[${JSON.stringify(pouch)}].fitted`)).toBe('left');
    expect(errors).toEqual([]);
  }, 180_000);

  it('a footlocker opened: its grid in the sheet, what was in it to take, a thing put in; not carried; kept through a reload', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov&save', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    const hero = '{ id: "hero", dice: () => ({ n: 3, mod: 0 }) }';
    const box = (await w(`(() => {
      for (const hs of w.houses) for (const g of hs.furniture) { const t = w.acting.targetOf(g); if (t.kind === 'footlocker' && t.level === 0) return t; }
      return null;
    })()`)) as { id: string; x: number; z: number; level: number } | null;
    expect(box).not.toBeNull();
    const b = JSON.stringify(box);
    await w(`(w.placeHeroAt(${box!.x + 0.8}, ${box!.z + 0.8}, 0), 0)`);
    const r = (await w(`w.acting.act('verb:open-box', ${b}, ${hero})`)) as { done: boolean; events: { kind: string; what?: string }[] };
    expect(r.done).toBe(true);
    expect(r.events).toContainEqual(expect.objectContaining({ kind: 'choose', what: 'box' }));
    // (The page opens the sheet on that event; here, as it does.)
    const kg = (await w('w.pack.carriedKg')) as number;
    expect(await w(`w.pack.openBox(${b})`)).toBe(true);
    await page.click('#pack-open');
    const grid = `box:${box!.id}`;
    await page.waitForSelector(`#pack .grid[data-grid="${grid}"]`);
    const inside = () => w(`Object.entries(w.carry.loose).filter(([, l]) => l.in && l.in.grid === ${JSON.stringify(grid)}).map(([id, l]) => [id, l.kind])`) as Promise<[string, string][]>;
    expect((await inside()).map(([, k]) => k).sort()).toEqual(['loaf', 'tinderbox']);
    // What is in it weighs nothing on you.
    expect(await w('w.pack.carriedKg')).toBe(kg);
    await page.screenshot({ path: `${OUT}pack-box.png` });
    // Take its loaf (tap it, Take): into your pockets or pack, and now carried.
    const loaf = (await inside()).find(([, k]) => k === 'loaf')![0];
    await page.locator(`#pack .item[data-id="${loaf}"]`).first().click();
    await page.getByRole('button', { name: 'Take', exact: true }).click();
    expect(await w(`w.carry.loose[${JSON.stringify(loaf)}].in.grid`)).not.toBe(grid);
    expect((await w('w.pack.carriedKg')) as number).toBeGreaterThan(kg);
    // Put your own tinderbox in.
    const mine = (await w(`Object.keys(w.carry.loose).find((id) => id.startsWith('hero:kit:') && w.carry.loose[id].kind === 'tinderbox')`)) as string;
    await page.locator(`#pack .item[data-id="${mine}"]`).first().click();
    await page.getByRole('button', { name: 'Put in the footlocker' }).click();
    expect(await w(`w.carry.loose[${JSON.stringify(mine)}].in.grid`)).toBe(grid);
    // Closed with the sheet: its grid is gone from yours, and opened again it isn't filled a second time.
    await page.click('#pack .close');
    expect(await w('w.pack.box')).toBeNull();
    expect(await w(`w.pack.grids.some((g) => g.id === ${JSON.stringify(grid)})`)).toBe(false);
    await page.reload();
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    await page.waitForTimeout(1500);
    expect(await w(`w.pack.openBox(${b})`)).toBe(true);
    expect((await inside()).map(([, k]) => k).sort()).toEqual(['tinderbox', 'tinderbox']);
    expect(errors).toEqual([]);
  }, 180_000);

  it('a sack of grain on top of the kit is more than the shepherd can carry: load, base fatigue, gone when it is put down', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    const t = (await w(`(() => {
      for (const hs of w.houses) for (const g of hs.furniture) { const t = w.acting.targetOf(g); if (t.kind === 'sacks') return t; }
      return null;
    })()`)) as { x: number; z: number; level: number } | null;
    expect(t).not.toBeNull();
    const hero = '{ id: "hero", dice: (s) => window.spike.hero.dice[s] ?? { n: 0, mod: 0 } }';
    await w(`(w.placeHeroAt(${t!.x}, ${t!.z}, ${t!.level}), 0)`);
    // More than the shepherd can carry: not picked up but heaved up, a Physique roll (tried until it comes up).
    const offered = (await w(`w.acting.offersFor(${JSON.stringify(t)}, ${hero}).map((o) => o.id)`)) as string[];
    expect(offered).toContain('verb:heave');
    expect(offered).not.toContain('verb:pick-up');
    const r = (await w(`(() => { let r; for (let i = 0; i < 30; i++) { r = w.acting.act('verb:heave', ${JSON.stringify(t)}, ${hero}); if (r.success) break; } return r; })()`)) as { done: boolean; success?: boolean; reason?: string };
    expect(r.reason ?? '').toBe('');
    expect(r.success).toBe(true);
    expect(await w('w.pack.loadPoints')).toBeGreaterThan(0);
    await page.waitForFunction(() => ((window as any).spike.world.hurt.hero?.baseFatigue ?? 0) > 0, undefined, { timeout: 5_000 });
    await page.screenshot({ path: `${OUT}pack-overloaded.png` });
    // Slower than just holding something in both hands (0.7): the load slows the walk too.
    expect((await w('w.carrying.pace')) as number).toBeLessThan(0.7);
    await w(`(w.acting.act('verb:put-down', null, ${hero}), 0)`);
    await page.waitForFunction(() => ((window as any).spike.world.hurt.hero?.baseFatigue ?? 0) === 0, undefined, { timeout: 5_000 });
    expect(await w('w.carrying.pace')).toBe(1);
    expect(errors).toEqual([]);
  });
  it('water (B14): drink at the well; fill the waterskin on the lake shore; it says lake water; boil it clean at the hearth', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?map=hamlet&nogov', { storage: easy });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 90_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await page.waitForTimeout(1500);
    const hero = '{ id: "hero", dice: () => ({ n: 3, mod: 0 }) }';
    // The well on the green.
    const well = (await w(`(() => { const p = w.layout.props.find((q) => q.kind === 'well'); return { id: p.kind + "@" + Math.round(p.x * 10) + "," + Math.round(p.z * 10), kind: p.kind, x: p.x, z: p.z, level: 0, house: null }; })()`)) as { x: number; z: number };
    await w(`(w.placeHeroAt(${well.x + 1.2}, ${well.z}), 0)`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}water-well.png` });
    const d = (await w(`w.acting.act('verb:drink', ${JSON.stringify(well)}, ${hero})`)) as { done: boolean; events: { kind: string; water?: string }[] };
    expect(d.events).toContainEqual({ kind: 'drink', water: 'clean' });
    // The skin from the kit, full of clean water.
    const skin = (await w(`Object.keys(w.carry.loose).find((id) => w.carry.loose[id].kind === 'waterskin')`)) as string;
    expect(skin).toBeTruthy();
    const water = () => w(`w.states.get(${JSON.stringify(skin)}, 'waterskin', 'water')`);
    expect(await water()).toBe('clean');
    // The lake shore: walk out from the middle of the lake to where it is still within reach.
    const shore = (await w(`(() => {
      const L = w.ground.lake, v = w.acting.world.view;
      for (let r = L.r + 4; r > 0; r -= 0.25) { const x = L.x + r, z = L.z; if (v.waterHere({ x, z, level: 0, house: null }) === 'open') return { x, z }; }
      return null;
    })()`)) as { x: number; z: number } | null;
    expect(shore).not.toBeNull();
    await w(`(w.placeHeroAt(${shore!.x}, ${shore!.z}), 0)`);
    expect(await w(`w.acting.offersFor(null, ${hero}).map((o) => o.id)`)).toContain('verb:fill-here');
    const f = (await w(`w.acting.act('verb:fill-here', null, ${hero})`)) as { done: boolean };
    expect(f.done).toBe(true);
    expect(await water()).toBe('open');
    // The Pack sheet says what is in it, and offers a drink.
    await page.click('#pack-open');
    await page.locator(`#pack .item[data-id="${skin}"]`).first().click();
    expect(await page.textContent('#pack .what')).toContain('Holds lake water');
    await page.getByRole('button', { name: 'Drink', exact: true }).click();
    await page.waitForTimeout(300);
    expect(await page.textContent('#notice')).toMatch(/lake|bad/);
    await page.screenshot({ path: `${OUT}water-skin.png` });
    await page.click('#pack .close');
    // Boiled on the inn's hearth, with the kettle in the wilderness gear: clean.
    const hearth = (await w(`(() => { const hs = w.standingOf('inn'); return w.acting.targetOf(hs.furniture.find((g) => g.userData.thing && g.userData.thing.kind === 'hearth')); })()`)) as { id: string; kind: string; x: number; z: number };
    await w(`(w.states.set(${JSON.stringify(hearth.id)}, 'hearth', 'lit', true), 0)`);
    const b = (await w(`w.acting.act('verb:boil', ${JSON.stringify(hearth)}, ${hero})`)) as { done: boolean; reason?: string };
    expect(b).toMatchObject({ done: true });
    expect(await water()).toBe('clean');
    expect(errors).toEqual([]);
  }, 120_000);
});
