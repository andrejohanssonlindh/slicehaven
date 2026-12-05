/* Browser test: effects (B7): setting fire to something in the inn, it burning and drawn, putting it out. */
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

describe('spike3d effects', () => {
  it('a stool set alight burns with a flame, and is put out again', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    // A stool in the inn, where the hero starts.
    const stool = (await w(`(() => {
      const hs = w.standingOf('inn');
      const g = hs.furniture.find((f) => f.userData.thing && f.userData.thing.kind === 'stool');
      return g ? w.acting.targetOf(g) : null;
    })()`)) as { id: string; kind: string } | null;
    expect(stool).not.toBeNull();
    const t = JSON.stringify(stool);
    const strong = "{ id: 'hero', dice: () => ({ n: 8, mod: 0 }) }";
    const r = (await w(`w.acting.act('verb:setfire', ${t}, ${strong})`)) as { done: boolean; success?: boolean };
    expect(r).toMatchObject({ done: true, success: true });
    expect(await w(`w.effects.burning(${JSON.stringify(stool!.id)})`)).toBe(true);
    // It grows over the rounds (each 4 s).
    for (let i = 0; i < 3; i++) await w('(w.effects.round(), 0)');
    expect(Number(await w(`w.states.get(${JSON.stringify(stool!.id)}, 'stool', 'burning')`))).toBeGreaterThan(1);
    // Stand beside it to see it (indoors, the roof lifts).
    const s = stool as unknown as { x: number; z: number };
    await w(`(w.placeHeroAt(${s.x + 1.2}, ${s.z + 1.4}), 0)`);
    for (let i = 0; i < 2; i++) await page.click('#zoom button[data-zoom="1"]');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}spike3d-effects-burning.png` });
    // Standing in it burns you (outside a fight, the rules' burn each round).
    await w(`(w.placeHeroAt(${s.x}, ${s.z + 0.3}), 0)`);
    for (let i = 0; i < 2; i++) await w('(w.effects.round(), 0)');
    expect(await w("w.fights.injuriesOf('hero') !== null")).toBe(true);
    await w(`(w.placeHeroAt(${s.x + 1.5}, ${s.z + 1.5}), 0)`);
    // Put out (with a strong Speed it takes).
    // (Read in the same step: a round between could let a neighbour that caught set it alight again.)
    const d = (await w(`(() => { const r = w.acting.act('verb:douse', ${t}, ${strong}); return { ...r, lit: w.effects.burning(${JSON.stringify(stool!.id)}) }; })()`)) as { done: boolean; success?: boolean; lit: boolean };
    expect(d.done).toBe(true);
    if (d.success) expect(d.lit).toBe(false);
    expect(errors).toEqual([]);
  });

  it('a stool smashed lies as wreckage: no longer in the way, not to be sat on', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    const stool = (await w(`(() => {
      const hs = w.standingOf('inn');
      const g = hs.furniture.find((f) => f.userData.thing && f.userData.thing.kind === 'stool');
      return w.acting.targetOf(g);
    })()`)) as { id: string; kind: string; x: number; z: number };
    const t = JSON.stringify(stool);
    const blocks = () => w(`(() => { const b = w.moves.byId('inn'); return w.carrying.furnitureRects(b, 0).length; })()`) as Promise<number>;
    const before = await blocks();
    const offers = () => w(`w.acting.offersFor(${t}, { id: 'hero', dice: () => ({ n: 3, mod: 0 }) }).map((o) => o.id)`) as Promise<string[]>;
    expect(await offers()).toContain('verb:smash');
    const r = (await w(`w.acting.act('verb:smash', ${t}, { id: 'hero', dice: () => ({ n: 10, mod: 0 }) })`)) as { done: boolean; success?: boolean };
    expect(r).toMatchObject({ done: true, success: true });
    expect(await w(`w.states.get(${JSON.stringify(stool.id)}, 'stool', 'broken')`)).toBe(true);
    expect(await blocks()).toBe(before - 1);
    const after = await offers();
    expect(after).not.toContain('verb:sit');
    expect(after).not.toContain('verb:smash');
    // Mended (a sure hand): it stands again, in the way and to be sat on.
    expect(after).toContain('verb:mend');
    const m = (await w(`w.acting.act('verb:mend', ${t}, { id: 'hero', dice: () => ({ n: 10, mod: 0 }) })`)) as { done: boolean; success?: boolean };
    expect(m).toMatchObject({ done: true, success: true });
    expect(await w(`w.states.get(${JSON.stringify(stool.id)}, 'stool', 'broken')`)).toBe(false);
    expect(await blocks()).toBe(before);
    expect(await offers()).toContain('verb:sit');
    expect(errors).toEqual([]);
  });

  it('someone whose home is burning fetches the bucket first, puts the fire out with it, and sets it down', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    // A home with a household, a stool and a bucket on the ground floor; the hero inside (so the house stands drawn).
    const found = (await w(`(() => {
      for (const hs of w.houses) {
        const id = hs.built.place.id, c = w.cast.find((x) => x.who.home === id);
        if (!c) continue;
        const ts = hs.furniture.map((g) => w.acting.targetOf(g)).filter((t) => t.level === 0);
        const stool = ts.find((t) => t.kind === 'stool'), bucket = ts.find((t) => t.kind === 'bucket');
        if (stool && bucket) return { house: id, who: c.who.id, stool, bucket };
      }
      return null;
    })()`)) as { house: string; who: string; stool: { id: string; x: number; z: number }; bucket: { id: string } } | null;
    expect(found).not.toBeNull();
    const f = found!;
    await w(`(w.placeHeroAt(${f.stool.x + 1}, ${f.stool.z + 1}, 0), 0)`);
    await w(`(() => { const a = w.cast.find((c) => c.who.id === ${JSON.stringify(f.who)}).mind.actor; a.legs = []; a.stair = null; a.foot = null; a.x = ${f.stool.x + 2}; a.z = ${f.stool.z + 1.5}; a.house = ${JSON.stringify(f.house)}; a.level = 0; delete a.answer; return 0; })()`);
    await w(`(w.states.set(${JSON.stringify(f.stool.id)}, 'stool', 'burning', 1), 0)`);
    await w('(w.effects.round(), 0)');
    expect(await w(`w.cast.find((c) => c.who.id === ${JSON.stringify(f.who)}).mind.fire.bucket.id`)).toBe(f.bucket.id);
    // (Only them: no one else who heard the cry comes to beat it out first.)
    await w(`(w.cast.forEach((x) => { if (x.who.id !== ${JSON.stringify(f.who)}) { x.mind.senses.heard = []; delete x.mind.fire; } }), 0)`);
    await page.waitForFunction((a) => (window as any).spike.world.carry.loose[a.b]?.by === a.who, { b: f.bucket.id, who: f.who }, { timeout: 30_000 });
    await page.screenshot({ path: `${OUT}fire-bucket.png` });
    // (Keep it burning until they have doused it with the bucket in their hands.)
    await page.waitForFunction((who) => (window as any).spike.world.acting.recentActs.some((a: { who: string; offer: string }) => a.who === who && a.offer === 'verb:douse'), f.who, { timeout: 40_000 });
    await w(`(w.states.set(${JSON.stringify(f.stool.id)}, 'stool', 'burning', 0), w.effects.round(), 0)`);
    expect(await w(`(() => { const l = w.carry.loose[${JSON.stringify(f.bucket.id)}]; return !l.by && !!l.at; })()`)).toBe(true);
    expect(errors).toEqual([]);
  });

  it('who fights a fire cries out, and the guard outside who hears it comes too', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    const r = (await w(`(() => {
      for (const hs of w.houses) {
        const id = hs.built.place.id, c = w.cast.find((x) => x.who.home === id);
        if (!c) continue;
        const stool = hs.furniture.map((g) => w.acting.targetOf(g)).find((t) => t.kind === 'stool' && t.level === 0);
        if (!stool) continue;
        const put = (who, x, z, house) => { const a = who.mind.actor; a.legs = []; a.stair = null; a.foot = null; a.x = x; a.z = z; a.house = house; a.level = 0; };
        w.placeHeroAt(stool.x + 1, stool.z + 1, 0);
        put(c, stool.x + 1.5, stool.z + 1, id);
        // The guard: out in the street, by the door, where the fire can't be seen.
        const guard = w.cast.find((x) => x.who.id === 'guard'), door = w.houseIndex.byId(id);
        put(guard, door.x + 3, door.z + 3, null);
        w.states.set(stool.id, 'stool', 'burning', 1);
        w.effects.round();
        const heard = guard.mind.senses.heard.map((h) => h.kind);
        w.effects.round();
        return { stool: stool.id, keeper: c.mind.fire?.thing.id ?? null, heard, guard: guard.mind.fire ? { id: guard.mind.fire.thing.id, fight: guard.mind.fire.fight } : null };
      }
      return null;
    })()`)) as { stool: string; keeper: string | null; heard: string[]; guard: { id: string; fight: boolean } | null } | null;
    expect(r).not.toBeNull();
    expect(r!.keeper).toBe(r!.stool);
    expect(r!.heard).toContain('fire-cry');
    expect(r!.guard).toEqual({ id: r!.stool, fight: true });
    expect(errors).toEqual([]);
  });

  it('a fire set unseen: whoever finds it with you beside it blames you, once', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    // All in one go (no frame between): no one sees the hero set a householder's stool alight; then one of them finds it.
    const r = (await w(`(() => {
      for (const hs of w.houses) {
        const id = hs.built.place.id, c = w.cast.find((x) => x.who.home === id);
        if (!c) continue;
        const stool = hs.furniture.map((g) => w.acting.targetOf(g)).find((t) => t.kind === 'stool' && t.level === 0);
        if (!stool) continue;
        w.placeHeroAt(stool.x + 1, stool.z + 1, 0);
        for (const x of w.cast) x.mind.senses.sees = [];
        const lit = w.acting.act('verb:setfire', stool, { id: 'hero', dice: () => ({ n: 10, mod: 0 }) });
        const before = w.owners.regardOf(c.who.id);
        const a = c.mind.actor;
        a.legs = []; a.stair = null; a.foot = null; a.x = stool.x + 3; a.z = stool.z + 1; a.house = id; a.level = 0;
        c.mind.senses.sees = ['hero'];
        w.effects.round();
        const blamed = w.owners.regardOf(c.who.id);
        c.mind.senses.sees = ['hero'];
        w.effects.round();
        return { lit: lit.success, seen: lit.events.some((e) => e.kind === 'seen'), before, blamed, after: w.owners.regardOf(c.who.id) };
      }
      return null;
    })()`)) as { lit: boolean; seen: boolean; before: number; blamed: number; after: number } | null;
    expect(r).not.toBeNull();
    expect(r).toMatchObject({ lit: true, seen: false });
    expect(r!.blamed).toBeLessThan(r!.before);
    expect(r!.after).toBe(r!.blamed);
    expect(errors).toEqual([]);
  });

  it('who keeps away from a fire moves off again when it spreads to a thing beside them', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    // In the inn: two burnable things on the taproom floor 4–9 m apart, and a guest (not of the inn, not bold) by one.
    const r = (await w(`(() => {
      const ts = w.standingOf('inn').furniture.map((g) => w.acting.targetOf(g)).filter((t) => t.level === 0 && ['stool', 'table', 'innbench', 'longTable'].includes(t.kind));
      let pair = null;
      for (const a of ts) for (const b of ts) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (!pair && d > 4 && d < 9) pair = [a, b]; }
      if (!pair) return null;
      const [near, far] = pair;
      w.placeHeroAt(far.x + 1, far.z + 1, 0);
      const put = (c) => { const a = c.mind.actor; a.legs = []; a.stair = null; a.foot = null; a.x = near.x + 0.8; a.z = near.z + 0.8; a.house = 'inn'; a.level = 0; delete a.answer; };
      w.states.set(far.id, far.kind, 'burning', 1);
      for (const c of w.cast) {
        if (c.who.home === 'inn') continue;
        put(c);
        for (const x of w.cast) if (x !== c) { delete x.mind.fire; x.mind.senses.heard = []; }
        w.effects.round();
        if (c.mind.fire && !c.mind.fire.fight) {
          // Everyone else out of it (no one else comes to beat it out).
          for (const x of w.cast) if (x !== c) { x.mind.actor.house = null; x.mind.actor.x += 200; delete x.mind.fire; }
          return { who: c.who.id, near, far };
        }
        delete c.mind.fire;
        c.mind.actor.house = null; c.mind.actor.x += 200;
      }
      return null;
    })()`)) as { who: string; near: { id: string; kind: string; x: number; z: number }; far: { id: string } } | null;
    expect(r).not.toBeNull();
    const { who, near } = r!;
    // The thing beside them catches: the burning thing nearest them is now that one, and they move off from it.
    await w(`(() => { const a = w.cast.find((c) => c.who.id === ${JSON.stringify(who)}).mind.actor; a.legs = []; a.x = ${near.x + 0.8}; a.z = ${near.z + 0.8}; w.states.set(${JSON.stringify(near.id)}, ${JSON.stringify(near.kind)}, 'burning', 1); w.effects.round(); return 0; })()`);
    expect(await w(`w.cast.find((c) => c.who.id === ${JSON.stringify(who)}).mind.fire.thing.id`)).toBe(near.id);
    await page.waitForFunction(
      (a) => { const m = (window as any).spike.world.cast.find((c: any) => c.who.id === a.who).mind.actor; return Math.hypot(m.x - a.x, m.z - a.z) > 3; },
      { who, x: near.x, z: near.z }, { timeout: 20_000 },
    );
    await page.screenshot({ path: `${OUT}fire-flee.png` });
    expect(errors).toEqual([]);
  });

  it("your special rules from the creator on the You sheet (B15): those the game uses marked; and the world rolls them", async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    await page.evaluate(`window.spike.hero.rules = ['+1D6 on all shock rolls.', 'Daggers do +1D6 damage in your hands.']`);
    await page.click('#condition-open');
    const txt = await page.textContent('#condition .rules');
    expect(txt).toContain('+1D6 on all shock rolls. (the game uses this)');
    expect(txt).toContain('Daggers do +1D6 damage in your hands. (not used by the game yet)');
    await page.screenshot({ path: `${OUT}you-rules.png` });
    // What the world rolls for the hero carries it.
    expect(await page.evaluate('window.spike.world.acting.doerOf("hero").body')).toEqual({ shock: 1 });
    expect(errors).toEqual([]);
  });

  it('the innkeeper sees a stool burning in the inn and goes to put it out', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    const stool = (await w(`(() => {
      const hs = w.standingOf('inn');
      const g = hs.furniture.find((f) => f.userData.thing && f.userData.thing.kind === 'stool');
      return w.acting.targetOf(g);
    })()`)) as { id: string; kind: string; x: number; z: number };
    // The keeper on the taproom floor, a few metres off; the stool alight.
    await w(`(() => { const a = w.cast.find((c) => c.who.id === 'keeper').mind.actor; a.legs = []; a.stair = null; a.foot = null; a.x = ${stool.x + 2.5}; a.z = ${stool.z + 1.5}; a.house = 'inn'; a.level = 0; return 0; })()`);
    await w(`(w.states.set(${JSON.stringify(stool.id)}, 'stool', 'burning', 2), 0)`);
    await w('(w.effects.round(), 0)');
    // (What they do changes on the next frame, not in the round.)
    await page.waitForFunction(() => (window as any).spike.world.schedule.minds.find((m: { id: string }) => m.id === 'keeper').doing === 'firefight', undefined, { timeout: 10_000 });
    await page.waitForFunction(`window.spike.world.acting.recentActs.some((a) => a.who === 'keeper' && a.offer === 'verb:douse')`, undefined, { timeout: 40_000 });
    expect(errors).toEqual([]);
  });

  it('out in a storm you get soaked, and stay wet a while under a roof', async () => {
    const { page, errors } = await openPage(env, '/spike3d/?nogov&map=hamlet', { storage: quick });
    await page.waitForFunction(() => !!(window as unknown as { spike?: unknown }).spike, undefined, { timeout: 60_000 });
    const w = (fn: string) => page.evaluate(`(() => { const w = window.spike.world; return ${fn}; })()`);
    await w("(w.weather.set('storm'), w.weather.rain = 1, 0)");
    expect(await w("w.hero.house")).toBeNull();
    expect(await w("w.effects.wetOf('hero')")).toBe(4);
    for (let i = 0; i < 40; i++) await w('(w.effects.round(), 0)');
    await w("(w.walkIn('inn'), 0)");
    await page.waitForFunction(() => !(window as any).spike.world.walking, undefined, { timeout: 30_000 });
    expect(await w("w.effects.wetOf('hero')")).toBe(2);
    // Saved: what the save keeps of it comes back.
    expect(await w("w.saveState().soaked.hero")).toBe(2);
    expect(await w("(() => { const s = w.saveState().soaked; w.effects.soakedFrom({}); const dry = w.effects.wetOf('hero'); w.effects.soakedFrom(s); return [dry, w.effects.wetOf('hero')]; })()")).toEqual([0, 2]);
    expect(errors).toEqual([]);
  });
});
