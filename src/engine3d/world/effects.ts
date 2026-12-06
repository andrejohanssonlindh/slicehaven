import * as THREE from 'three';
import { THINGS } from '../../content/things';
import { BURNING, FIRE_BLAME, FIRE_CRY, FIRE_REACTION } from '../../content/effects/burning';
import type { Wrong } from '../../core/world3d/standing';
import { PERSON_KINDS } from '../../content/people';
import { temperOf } from '../../content/people/temper';
import { type Burnable, type FireSource, type PersonFireRound, burnRound, personFireRound, weatherWet } from '../../core/world3d/effects';
import { type BodyDice, type Injuries, infect, infectionDay, unhurt } from '../../core/damage';
import { type WaterKind, drinkWater } from '../../core/world3d/water';
import { WATER } from '../../content/effects/water';
import { WOUND_TABLES } from '../../content/wounds';
import { t } from '../../i18n';
import { Rng } from '../../core/rng';
import type { SpikeWorld } from './index';
import type { Tagged, Torch } from './types';
import type { ActTarget } from '../../core/world3d/actions';

/**
 * Effects on what stands (plan B7; rules `core/world3d/effects.ts`, design director/design/effects.md): every round of
 * 4 seconds the fire rules run over what can burn among the things standing now (the streamed chunks, every standing
 * house's furniture, things lying loose, campfires: out of sight is out of mind, as for torches). The states they set
 * (`burning`, `burnt`) are saved like any state; this part draws them: a flame and a light on what burns, sized by its
 * dice, and black on what burnt.
 */
export class Effects {
  private acc = 0;
  /** Seconds each burning thing has burnt (not saved: a reload gives a fire its fuel back). */
  private readonly spent = new Map<string, number>();
  /** What burns now, drawn: its flame and light. */
  private readonly flames = new Map<string, { torch: Torch; dice: number }>();
  /** How damp things out of doors still are after rain, 0..1 (dries over a few minutes of play). */
  private damp = 0;
  private readonly rng = Rng.fromSeed('fire');
  private readonly charMat = new THREE.MeshLambertMaterial({ color: 0x1c1612 });
  /**
   * Fires the hero set (plan B7): where, when, the wrongs it did, and who already knows (saw it set, or has blamed
   * them). Not saved: a reload forgets who did it.
   */
  private readonly setFires: { x: number; z: number; house: string | null; level: number; hours: number; wrongs: Wrong[]; knew: Set<string> }[] = [];

  constructor(private readonly w: SpikeWorld) {}

  /** The hero set this thing alight, doing these wrongs; those who saw it then already answered. */
  firedBy(t: ActTarget, wrongs: readonly Wrong[], seen: readonly string[]): void {
    if (!wrongs.length) return;
    this.setFires.push({ x: t.x, z: t.z, house: t.house, level: t.level, hours: this.w.worldHours, wrongs: [...wrongs], knew: new Set(seen) });
  }

  /** Someone finds a fire: if they see the hero near it, and the hero set it (or the fire it spread from), they blame them. */
  private blame(c: (typeof this.w.cast)[number], fire: Burnable): void {
    const w = this.w;
    if (!this.setFires.length || !c.mind.senses.sees.includes('hero')) return;
    const h = w.heroSpot();
    if (h.house !== fire.house || Math.hypot(h.x - fire.x, h.z - fire.z) > FIRE_BLAME.near) return;
    const now = w.worldHours;
    for (let i = this.setFires.length - 1; i >= 0; i--) {
      const s = this.setFires[i];
      if (now - s.hours > FIRE_BLAME.hours) {
        this.setFires.splice(i, 1);
        continue;
      }
      if (s.knew.has(c.who.id) || s.house !== fire.house || s.level !== fire.level || Math.hypot(s.x - fire.x, s.z - fire.z) > FIRE_BLAME.spread) continue;
      s.knew.add(c.who.id);
      for (const seen of w.owners.witness(s.wrongs, (x) => x === c)) if (seen.says) w.onSpeak?.(seen.id, seen.name, seen.says);
      return;
    }
  }

  /** Every tagged thing standing now, with its group. */
  private standing(): { g: THREE.Object3D; tag: Tagged }[] {
    const w = this.w, out: { g: THREE.Object3D; tag: Tagged }[] = [];
    const add = (g: THREE.Object3D): void => {
      const tag = g.userData.thing as Tagged | undefined;
      if (tag) out.push({ g, tag });
    };
    for (const hs of w.houses) for (const f of hs.furniture) add(f);
    for (const lc of w.chunks.values()) for (const o of lc.standing.objects) add(o);
    for (const d of w.carrying.looseDrawn.values()) add(d.g);
    for (const o of w.lights.campObjects()) add(o);
    return out;
  }

  step(dt: number): void {
    const w = this.w;
    const raining = w.weather.rain > 0.3;
    this.damp = raining ? 1 : Math.max(0, this.damp - dt / 240);
    if (this.people.size) this.follow();
    this.acc += dt;
    if (this.acc < BURNING.round) return;
    this.acc -= BURNING.round;
    if (this.acc > BURNING.round) this.acc = 0; // (a long pause doesn't run many rounds at once)
    this.round(raining);
  }

  /** Set everything that can burn within `r` metres of a spot alight (a dissipation's blaze, plan B9); the rounds take it from there. */
  blazeAt(at: { x: number; z: number; house: string | null; level: number }, r: number): void {
    const w = this.w, v = new THREE.Vector3();
    for (const { g, tag } of this.standing()) {
      if (!THINGS.has(tag.kind) || !THINGS.get(tag.kind).material || tag.house !== at.house || tag.level !== at.level) continue;
      g.getWorldPosition(v);
      if (Math.hypot(v.x - at.x, v.z - at.z) > r || w.states.get(tag.id, tag.kind, 'burnt') === true) continue;
      if (!Number(w.states.get(tag.id, tag.kind, 'burning'))) w.states.set(tag.id, tag.kind, 'burning', 1);
    }
  }

  /** One round: gather what can burn and the open fires, run the rules, set the states, draw the changes. */
  round(raining = this.w.weather.rain > 0.3): void {
    const w = this.w, states = w.states;
    const wetOut = weatherWet(raining ? w.weather.rain : 0, w.weather.sky === 'storm' && raining, this.damp);
    const things: Burnable[] = [];
    const sources: FireSource[] = [];
    const groups = new Map<string, THREE.Object3D>();
    const warm: { x: number; z: number; house: string | null }[] = [];
    const v = new THREE.Vector3();
    for (const { g, tag } of this.standing()) {
      if (!THINGS.has(tag.kind) || groups.has(tag.id)) continue;
      const k = THINGS.get(tag.kind);
      g.getWorldPosition(v);
      // Any lit fire warms and dries whoever is near it (a hearth too, which sets nothing alight).
      if (k.chain.includes('fire') && w.lights.fireLit({ id: tag.id, kind: tag.kind })) warm.push({ x: v.x, z: v.z, house: tag.house });
      if (k.spreads && w.lights.fireLit({ id: tag.id, kind: tag.kind })) {
        sources.push({ id: tag.id, x: v.x, z: v.z, house: tag.house, level: tag.level, dice: k.spreads });
      }
      if (k.toughness && states.get(tag.id, tag.kind, 'broken') === true) this.wreck(g);
      if (!k.material) continue;
      groups.set(tag.id, g);
      const burnt = states.get(tag.id, tag.kind, 'burnt') === true;
      if (burnt) this.char(g);
      things.push({
        id: tag.id, kind: tag.kind, material: k.material, x: v.x, z: v.z, house: tag.house, level: tag.level,
        burning: Number(states.get(tag.id, tag.kind, 'burning')), burnt, spent: this.spent.get(tag.id) ?? 0,
        wet: tag.house ? 0 : wetOut,
      });
    }
    for (const c of burnRound(things, sources, BURNING, this.rng)) {
      states.set(c.id, c.kind, 'burning', c.burning);
      if (c.burnt) states.set(c.id, c.kind, 'burnt', true);
    }
    for (const t of things) if (t.burning > 0) this.spent.set(t.id, t.spent);
    // Draw what burns now; take down what no longer does.
    for (const t of things) {
      const dice = Number(states.get(t.id, t.kind, 'burning'));
      const g = groups.get(t.id)!;
      if (states.get(t.id, t.kind, 'burnt') === true) this.char(g);
      this.show(t.id, dice, g);
      if (!dice) this.spent.delete(t.id);
    }
    // A flame whose thing is no longer standing (streamed out, picked up) goes too.
    for (const id of [...this.flames.keys()]) if (!groups.has(id) && !this.people.has(id)) this.show(id, 0, null);
    this.weatherRound(warm);
    this.sicknessRound();
    const ablaze = things.filter((t) => Number(states.get(t.id, t.kind, 'burning')) > 0);
    this.noticeFires(ablaze);
    // People in fire, or alight (a fight runs its own rounds).
    if (w.fights.inFight) return;
    const fires: FireSource[] = [...sources, ...ablaze.map((t) => ({ id: t.id, x: t.x, z: t.z, house: t.house, level: t.level, dice: Number(states.get(t.id, t.kind, 'burning')) }))];
    this.peopleRound(fires);
  }

  /**
   * The map's people near something burning react to it (the line `fire` → `firefight`): theirs or they're bold, they
   * fight it, fetching a bucket first if one stands near; else they keep away. When it's out, a bucket fetched for it
   * is set down where they stand (their household brings it home, as any stray).
   */
  private noticeFires(ablaze: Burnable[]): void {
    const w = this.w;
    let buckets: { tag: Tagged; x: number; z: number }[] | null = null;
    for (const c of w.cast) {
      const a = c.mind.actor;
      let near: Burnable | null = null, best = FIRE_REACTION.notice;
      for (const t of ablaze) {
        if (t.house !== a.house || t.level !== a.level) continue;
        const d = Math.hypot(t.x - a.x, t.z - a.z);
        if (d < best) { best = d; near = t; }
      }
      const bold = temperOf(PERSON_KINDS.resolve(c.who).chain) >= FIRE_REACTION.fightAt;
      // Out of sight of it: one fighting a fire keeps at it while it burns; one who hears the cry comes if they'd fight it.
      if (!near) {
        const was = c.mind.fire && ablaze.find((t) => t.id === c.mind.fire!.thing.id);
        if (was && c.mind.fire!.fight) continue;
        const cry = c.mind.senses.heard.find((h) => h.kind === FIRE_CRY);
        if (cry) {
          let d = FIRE_REACTION.cryNear;
          for (const t of ablaze) {
            const e = Math.hypot(t.x - cry.x, t.z - cry.z);
            if (t.house === cry.house && t.level === cry.level && e < d && ((!!t.house && t.house === c.mind.home) || bold)) { d = e; near = t; }
          }
        }
      }
      if (!near) {
        if (c.mind.fire) {
          delete c.mind.fire;
          const held = w.carrying.heldBy(c.who.id);
          if (held && (THINGS.get(held.kind).douses ?? 0) > 0) w.carrying.setDownBy(c.who.id);
        }
        continue;
      }
      this.blame(c, near);
      if (c.mind.fire?.thing.id === near.id) continue;
      const theirs = !!near.house && near.house === c.mind.home;
      const fight = theirs || bold;
      // Who goes to fight it raises the cry, for others to come (once, not again as it spreads to the next thing).
      if (fight && !c.mind.fire?.fight) {
        w.senses.makeNoise({ x: a.x, z: a.z, house: a.house, level: a.stair ? 0 : a.level, loud: FIRE_REACTION.cry, kind: FIRE_CRY, by: c.who.id });
        w.onSpeak?.(c.who.id, w.talking.talkPerson(c.who.id)?.name ?? c.who.id, t('fire.cry', 'Fire! Fire! Bring water!'));
      }
      // (A bucket standing free on their floor, nearest them; not one someone already took.)
      let bucket: ActTarget | undefined;
      if (fight && !w.carrying.heldBy(c.who.id)) {
        buckets ??= this.standing().filter((s) => (THINGS.get(s.tag.kind).douses ?? 0) > 0).map((s) => {
          const p = s.g.getWorldPosition(new THREE.Vector3());
          return { tag: s.tag, x: p.x, z: p.z };
        });
        let bd = FIRE_REACTION.bucket;
        for (const b of buckets) {
          if (b.tag.house !== a.house || (b.tag.level ?? 0) !== a.level) continue;
          const d = Math.hypot(b.x - a.x, b.z - a.z);
          if (d < bd) { bd = d; bucket = { id: b.tag.id, kind: b.tag.kind, x: b.x, z: b.z, level: b.tag.level ?? 0, house: b.tag.house }; }
        }
      }
      c.mind.fire = { thing: { id: near.id, kind: near.kind, x: near.x, z: near.z, level: near.level, house: near.house }, fight, ...(bucket ? { bucket } : {}) };
    }
  }

  /** How soaked each person's clothes are, in dice against fire (0..2: the rules' soaked clothes −1D6, soaked through −2D6). Saved. */
  private readonly soaked = new Map<string, number>();

  /** How soaked everyone is, for the save. */
  soakedJSON(): Record<string, number> {
    return Object.fromEntries(this.soaked);
  }

  /** Take back how soaked everyone was. */
  soakedFrom(s: Record<string, number>): void {
    this.soaked.clear();
    for (const [id, n] of Object.entries(s)) if (n > 0) this.soaked.set(id, n);
  }

  /**
   * Dice of wet on someone now: their soaked clothes, or the rain itself if they stand out in it and it's worse (a
   * downpour −4D6).
   */
  wetOf(id: string): number {
    const w = this.w;
    const a = id === 'hero' ? w.hero : w.cast.find((c) => c.who.id === id)?.mind.actor;
    const raining = w.weather.rain > 0.3;
    const now = a && !a.house && raining ? weatherWet(w.weather.rain, w.weather.sky === 'storm', 1) : 0;
    return Math.floor(Math.max(this.soaked.get(id) ?? 0, now));
  }

  /** A round of rain and drying: out in the rain clothes soak (through in about five minutes); under a roof they dry, by a lit fire fast. */
  private weatherRound(warm: { x: number; z: number; house: string | null }[]): void {
    const w = this.w, raining = w.weather.rain > 0.3, r = BURNING.round;
    const who = [{ id: 'hero', a: w.hero }, ...w.cast.map((c) => ({ id: c.who.id, a: c.mind.actor }))];
    for (const { id, a } of who) {
      let s = this.soaked.get(id) ?? 0;
      if (!a.house && raining) s = Math.min(2, s + (r / 150) * (w.weather.sky === 'storm' ? 2 : 1));
      else {
        const byFire = warm.some((f) => f.house === a.house && Math.hypot(f.x - a.x, f.z - a.z) < 2.5);
        s = Math.max(0, s - r / (byFire ? 60 : a.house ? 300 : 600));
      }
      if (s > 0) this.soaked.set(id, s);
      else this.soaked.delete(id);
    }
  }

  /**
   * Someone drinks water of a kind (plan B14): a Vitality roll if it can sicken, and failed, an infection (merged with
   * one they have). What the roll gave, for the hero's lines.
   */
  drink(id: string, water: WaterKind): { infection: boolean } {
    const w = this.w;
    const r = drinkWater(water, this.vitalityOf(id), WATER, this.rng);
    if (r.infection) {
      w.fights.setInjuries(id, infect(w.fights.injuriesOf(id) ?? unhurt(), r.infection.level, r.infection.diff));
      this.sickDay.set(id, w.worldHours + 24);
    }
    return { infection: !!r.infection };
  }

  /** Someone's Vitality, with what their special rules add to the body's rolls (plan B15). */
  private vitalityOf(id: string): BodyDice {
    const d = this.w.acting.doerOf(id);
    return { ...d.dice('attr:Livskraft'), ...(d.body ? { extra: d.body } : {}) };
  }

  /** When each sick person's next day with the infection ends, in world hours (not saved: a reload starts the day again). */
  private readonly sickDay = new Map<string, number>();

  /** A round of sickness: a day gone with an infection, a death roll against it (the rules); two advantages heal it. */
  private sicknessRound(): void {
    const w = this.w, now = w.worldHours;
    for (const [id, inj] of Object.entries(w.hurt)) {
      if (!inj.infection || inj.dead) { this.sickDay.delete(id); continue; }
      const due = this.sickDay.get(id);
      if (due === undefined) { this.sickDay.set(id, now + 24); continue; }
      if (now < due) continue;
      this.sickDay.set(id, due + 24);
      const r = infectionDay(inj, this.vitalityOf(id), this.rng);
      w.fights.setInjuries(id, r.injuries);
      if (id === 'hero') {
        if (r.notes.includes('infection healed')) w.onNote?.(t('fx.healed', 'The sickness has passed.'));
        if (r.notes.includes('died of the infection')) w.onNote?.(t('fx.sickdead', 'The sickness takes you.'));
      }
    }
  }

  /** Rounds in a row each person has stood in fire. */
  private readonly exposed = new Map<string, number>();
  /** The flames on people alight, by id. */
  private readonly people = new Map<string, Torch>();

  private peopleRound(fires: FireSource[]): void {
    const w = this.w;
    const who = [{ id: 'hero', a: w.hero }, ...w.cast.map((c) => ({ id: c.who.id, a: c.mind.actor }))];
    for (const { id, a } of who) {
      const before = w.fights.injuriesOf(id);
      const near = fires.some((f) => f.house === a.house && f.level === a.level && Math.hypot(f.x - a.x, f.z - a.z) < 2);
      if (!near && !before?.ignited) {
        this.exposed.delete(id);
        this.showOnPerson(id, false);
        continue;
      }
      const doer = w.acting.doerOf(id);
      const held = w.acting.world.holding?.(id);
      const water = held && THINGS.has(held) ? THINGS.get(held).douses ?? 0 : 0;
      const r = personFireRound({
        x: a.x, z: a.z, house: a.house, level: a.level, injuries: before ?? unhurt(), vitality: this.vitalityOf(id),
        speed: doer.dice('attr:Förflyttning'), wet: this.wetOf(id), water, exposed: this.exposed.get(id) ?? 0,
      }, fires, WOUND_TABLES, this.rng);
      if (r.exposed) this.exposed.set(id, r.exposed);
      else this.exposed.delete(id);
      if (r.hit || r.putOut || r.end) w.fights.setInjuries(id, r.injuries);
      this.showOnPerson(id, !!r.injuries.ignited && !r.injuries.dead);
      if (id === 'hero') this.tell(before, r);
    }
  }

  /** What the hero should hear of a round in fire. */
  private tell(before: Injuries | null, r: PersonFireRound): void {
    const say = (s: string): void => this.w.onNote?.(s);
    if (r.hit && r.hit.fatigue > 0) say(t('fx.burned', 'The fire burns you: {n} fatigue.', { n: r.hit.fatigue }));
    if (r.injuries.ignited && !before?.ignited) say(t('fx.alight', 'Your clothes catch fire!'));
    if (r.putOut?.success) say(t('fx.putout', 'You beat out the flames on you.'));
    for (const n of r.end?.notes ?? []) {
      if (n === 'knocked out') say(t('fx.out', 'You fall senseless.'));
      if (n === 'burned to death') say(t('fx.dead', 'You burn to death.'));
    }
  }

  /** A flame on someone alight, following them each frame; or none. */
  private showOnPerson(id: string, on: boolean): void {
    const w = this.w, have = this.people.get(id);
    if (!on) {
      if (have) {
        w.scene.remove(have.flame, have.light);
        w.lights.unlist(have);
        have.dispose?.();
        this.people.delete(id);
      }
      return;
    }
    if (!have) this.people.set(id, w.lights.placeTorch(0, 0, 0, null, { size: 0.55, power: 6, lightY: 0.9 }));
    this.follow();
  }

  /** Keep the flames on people where they are. */
  private follow(): void {
    const w = this.w;
    for (const [id, torch] of this.people) {
      const a = id === 'hero' ? w.hero : w.cast.find((c) => c.who.id === id)?.mind.actor;
      if (!a) continue;
      const y = w.footY(a);
      torch.flame.position.set(a.x, y + 0.35, a.z);
      torch.light.position.set(a.x, y + 1, a.z);
    }
  }

  /** A thing's `burning` or `burnt` changed by hand (set alight, put out): draw it now, not at the next round. */
  refresh(id: string): void {
    const s = this.standing().find((x) => x.tag.id === id);
    if (!s || !THINGS.has(s.tag.kind)) return;
    const states = this.w.states, k = THINGS.get(s.tag.kind);
    const broken = k.toughness ? states.get(id, s.tag.kind, 'broken') === true : false;
    if (broken !== !!s.g.userData.wrecked) {
      if (broken) this.wreck(s.g);
      else this.unwreck(s.g);
      // It no longer stands in the way (or, mended, does again).
      const at = s.g.getWorldPosition(new THREE.Vector3());
      this.w.carrying.feetChanged({ x: at.x, z: at.z, house: s.tag.house, level: s.tag.level });
    }
    if (!k.material) return;
    if (states.get(id, s.tag.kind, 'burnt') === true) this.char(s.g);
    const dice = Number(states.get(id, s.tag.kind, 'burning'));
    this.show(id, dice, s.g);
    if (!dice) this.spent.delete(id);
  }

  /** Is this thing burning, by its id (for tests and the debug hook)? */
  burning(id: string): boolean {
    return this.flames.has(id);
  }

  /** Put a flame and light on a burning thing (bigger with its dice), or take it away. */
  private show(id: string, dice: number, g: THREE.Object3D | null): void {
    const w = this.w, have = this.flames.get(id);
    if (have && (have.dice === dice && dice > 0)) return;
    if (have) {
      w.scene.remove(have.torch.flame, have.torch.light);
      w.lights.unlist(have.torch);
      have.torch.dispose?.();
      this.flames.delete(id);
    }
    if (!dice || !g) return;
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    const torch = w.lights.placeTorch(c.x, box.min.y, c.z, null, { size: 0.35 + dice * 0.22, power: 4 + dice * 2, lightY: 0.3 + dice * 0.15 });
    this.flames.set(id, { torch, dice });
  }

  /** What is smashed lies as wreckage: flattened to the floor, askew (once). How it stood is kept, for mending. */
  private wreck(g: THREE.Object3D): void {
    if (g.userData.wrecked) return;
    g.userData.wrecked = { sy: g.scale.y, rx: g.rotation.x, rz: g.rotation.z };
    g.scale.y *= 0.22;
    g.rotation.z += 0.12;
    g.rotation.x -= 0.08;
  }

  /** Mended: it stands as it stood. */
  private unwreck(g: THREE.Object3D): void {
    const was = g.userData.wrecked as { sy: number; rx: number; rz: number } | undefined;
    if (!was) return;
    g.scale.y = was.sy;
    g.rotation.x = was.rx;
    g.rotation.z = was.rz;
    delete g.userData.wrecked;
  }

  /** What burnt is black (every part of it; once). */
  private char(g: THREE.Object3D): void {
    if (g.userData.charred) return;
    g.userData.charred = true;
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = this.charMat;
    });
  }
}
