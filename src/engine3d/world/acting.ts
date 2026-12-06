import * as THREE from 'three';
import { THINGS } from '../../content/things';
import { t } from '../../i18n';
import { LIBRARY } from '../../content/skillweb';
import { LEADS } from '../../content/leads';
import { ACTIONS } from '../../content/actions';
import { type ActResult, type ActTarget, type ActWorld, type ActionLibrary, type Doer, type Offer, type Spot, offers, perform } from '../../core/world3d/actions';
import type { Acts } from '../../core/world3d/behave';
import { studied } from '../../core/world3d/leads';
import { type RolledSheet, sheetDice } from '../../core/npcsheet';
import { hasLeave, shiftRegard } from '../../core/world3d/standing';

/** How much better someone thinks of the hero for being helped by their magic. */
const HELPED = 1;
/** How long tending someone's wounds takes out of a fight, minutes. */
const TEND_MINUTES = 5;
import { HOLLOW_DEPTH, hollowAt, lakeDist } from '../../core/world3d/terrain';
import { type WaterKind, isWater } from '../../core/world3d/water';
import { onHero } from '../../core/world3d/carry';
import { PUDDLE_FULL, WATER, WATER_REACH } from '../../content/effects/water';
import { type Dissipation, applySpell, helps, spellsOf } from '../../core/magic';
import { MYSTERIES, SPELLS } from '../../content/magic';
import { type Tended, addFatigue, applyEffects, tendNeed, tendWounds, unhurt } from '../../core/damage';
import type { Roll } from '../../core/dice';
import type { Tagged } from './types';
import type { SpikeWorld } from './index';

/**
 * Actions (plan B3a, `core/world3d/actions.ts`): what a tap on the screen points at (a thing, a person, the hero), and
 * doing things through the frame, as the hero or as one of the map's people (their behaviours act through it too,
 * rolling with their own sheets, plan B4). The world carries out what an outcome needs (time passes, a fire is made,
 * the hero sits or picks something up) and the witnesses answer a wrong.
 */

export class Acting {
  /** The last few things done in the world, by anyone (for tests now; for witnesses later, B3c). */
  readonly recentActs: { who: string; offer: string; target: string | null; skill: string | null; success: boolean; hour: number }[] = [];

  constructor(private readonly w: SpikeWorld) {}

  /** Note something done (kept to the last 30). */
  remember(a: { who: string; offer: string; target: string | null; skill: string | null; success: boolean }): void {
    this.recentActs.push({ ...a, hour: this.w.weather.hour ?? 0 });
    if (this.recentActs.length > 30) this.recentActs.shift();
  }

  /**
   * What a tap points at: a thing, the hero (`'hero'`: the spot they stand on), or nothing. What is right under the
   * finger wins, the nearer first (the hero on a stool, or the hearth behind them); then the hero within `slack`
   * (screen units, x and y) of their middle; then a thing within `slack` of its middle, so a thin torch is easy to hit
   * on a phone. Indoors only the furniture of the hero's house on the storey in view counts, outdoors what stands in
   * sight; a house nearer than the thing (its wall in front) means nothing.
   */
  tapped(ndcX: number, ndcY: number, slack: { x: number; y: number }): ActTarget | 'hero' | { person: string } | null {
    const w = this.w;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), w.camera);
    const exact = this.thingAt(ndcX, ndcY, null);
    const onHero = ray.intersectObject(w.heroFig.place, true)[0];
    // Someone of the map, drawn now (seen), right under the finger, or near it.
    let person: { id: string; d: number } | null = null;
    for (const c of w.cast) {
      if (!c.fig.place.visible) continue;
      const h = ray.intersectObject(c.fig.place, true)[0];
      if (h && (!person || h.distance < person.d)) person = { id: c.who.id, d: h.distance };
    }
    const nearest = Math.min(onHero?.distance ?? Infinity, exact?.d ?? Infinity, person?.d ?? Infinity);
    if (nearest < Infinity) {
      if (onHero && onHero.distance === nearest) return 'hero';
      if (person && person.d === nearest) return { person: person.id };
      return exact!.t;
    }
    if (this.heroTapped(ndcX, ndcY, slack)) return 'hero';
    const v = new THREE.Vector3();
    for (const c of w.cast) {
      if (!c.fig.place.visible) continue;
      c.fig.place.getWorldPosition(v);
      v.y += 0.8;
      v.project(w.camera);
      if (Math.hypot((v.x - ndcX) / slack.x, (v.y - ndcY) / slack.y) < 1) return { person: c.who.id };
    }
    return this.thingAt(ndcX, ndcY, slack)?.t ?? null;
  }

  /** The thing a tap points at: right on it (`slack` null), or else within `slack` of its middle; and how far along the ray. */
  private thingAt(ndcX: number, ndcY: number, slack: { x: number; y: number } | null): { t: ActTarget; d: number } | null {
    const w = this.w;
    const inHouse = w.standingOf(w.hero.house);
    const groups: THREE.Object3D[] = [];
    if (inHouse) groups.push(...inHouse.furniture.filter((f) => f.visible));
    else {
      for (const d of w.carrying.looseDrawn.values()) if (!d.inst) groups.push(d.g);
      for (const lc of w.chunks.values()) for (const o of lc.standing.objects) if (o.userData.thing) groups.push(o);
      groups.push(...w.lights.campObjects());
    }
    const seenAt = (o: THREE.Object3D): boolean => inHouse !== null || w.sight.seen(o.position.x, o.position.z) >= 0.25;
    const tagged = groups.filter((g) => g.visible && seenAt(g));
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), w.camera);
    let best: { g: THREE.Object3D; d: number } | null = null;
    for (const g of tagged) {
      const tag = g.userData.thing as Tagged;
      const hit = ray.intersectObject(tag.pick ?? g, true).find((h) => h.object.visible);
      if (hit && (!best || hit.distance < best.d)) best = { g, d: hit.distance };
    }
    if (best && !inHouse) {
      // A house in front hides it.
      for (const hs of w.houses) {
        const h = ray.intersectObject(hs.group, true).find((x) => x.object.visible);
        if (h && h.distance < best.d - 0.3) return null;
      }
    }
    if (!best && slack) {
      // Near misses: the closest middle on screen within the slack.
      const box = new THREE.Box3(), v = new THREE.Vector3();
      let bestE = 1;
      for (const g of tagged) {
        if ((g.userData.thing as Tagged).exact) continue;
        box.setFromObject(g).getCenter(v).project(w.camera);
        const e = Math.hypot((v.x - ndcX) / slack.x, (v.y - ndcY) / slack.y);
        if (e < bestE) {
          bestE = e;
          best = { g, d: 0 };
        }
      }
    }
    return best ? { t: this.targetOf(best.g), d: best.d } : null;
  }

  /** A tagged group as something to act on, where it stands in the world now. */
  targetOf(g: THREE.Object3D): ActTarget {
    const tag = g.userData.thing as Tagged, at = g.getWorldPosition(new THREE.Vector3());
    return { id: tag.id, kind: tag.kind, x: at.x, z: at.z, level: tag.level, house: tag.house, rot: tag.rot };
  }

  /** Does a tap point at the hero (within `slack` of their middle on screen)? */
  private heroTapped(ndcX: number, ndcY: number, slack: { x: number; y: number }): boolean {
    const v = this.w.heroFig.place.getWorldPosition(new THREE.Vector3());
    v.y += 0.8;
    v.project(this.w.camera);
    return Math.hypot((v.x - ndcX) / slack.x, (v.y - ndcY) / slack.y) < 1;
  }

  /** What actions may read and change: the things' states, the world's flags, the weather and the houses. */
  get world(): ActWorld {
    const w = this.w, weather = w.weather, idx = w.houseIndex, gear = w.gear;
    return {
      things: THINGS, states: w.states, flags: w.flags, rng: w.actRng, library: LIBRARY, leads: w.leads,
      owners: {
        culture: w.culture,
        members: (house) => w.cast.filter((c) => c.who.home === house).map((c) => c.who.id),
        welcome: (at) => w.owners.welcomeAt(at),
        leave: (doer, house) => doer === 'hero' && hasLeave(w.standing, house, w.worldHours),
        wealth: (house) => w.owners.houseWealth(house),
        mine: (doer, id) => doer === 'hero' && !!w.carry.loose[id]?.mine,
      },
      carried: (doer) => (doer === 'hero' ? w.pack.carriedKg : 0),
      packRoom: (doer, kind) => doer === 'hero' && w.pack.hasRoom(kind),
      carriedKinds: (doer) => (doer === 'hero' ? w.pack.carriedKinds : []),
      // Magic (plan B9): the flow where the doer stands, how wet they are, what they can see.
      flowFor: (doer, aspect) => {
        const at = this.spotOf(doer);
        return at ? w.field.readAt(at.x, at.z)[aspect].level : 0;
      },
      wetOf: (doer) => w.effects.wetOf(doer),
      canSee: (doer, t) => {
        const at = this.spotOf(doer);
        if (!at) return false;
        if (at.house !== t.house) return false;
        if (at.house !== null) return true;
        // (Up to just short of the thing: a trunk called alight stops the eye at itself.)
        const d = Math.hypot(t.x - at.x, t.z - at.z), k = d > 1 ? (d - 0.9) / d : 0;
        return w.sight.shotLine(at, { x: at.x + (t.x - at.x) * k, z: at.z + (t.z - at.z) * k }) !== null;
      },
      holding: (doer) => (doer === 'hero' ? w.carrying.holding : w.carrying.heldBy(doer)?.kind ?? null),
      stowed: (doer) => (doer === 'hero' ? gear.stowed.map((s) => s.kind) : []),
      handFor: (doer, kind) => (doer === 'hero' ? gear.handFor(kind) : null),
      aHandFree: (doer) => doer === 'hero' && gear.aHandFree(),
      // (Any weapon or shield can be carried on you, a taken one too: the director, 2026-11-07.)
      holdsOwn: (doer) => doer === 'hero' && !!(w.carry.held ?? w.carry.left),
      leadOf: (t) => w.journal.leadOf(t.id),
      leadStudy: (t) => {
        const id = w.journal.leadOf(t.id), def = id ? LEADS[id] : undefined, rec = id ? w.leads[id] : undefined;
        return id && def?.study && rec && !rec.studied ? { lead: id, study: def.study } : null;
      },
      view: {
        rain: weather.rain, hour: weather.hour ?? 12,
        watchers: w.cast.filter((c) => c.mind.senses.sees.includes('hero')).length,
        housesNear: (x, z, r) => idx.liteNear(x - r, z - r, x + r, z + r).filter((e) => Math.hypot(e.built.place.x - x, e.built.place.z - z) <= r).length,
        // Open water by the shore, or a puddle in a hollow after rain (plan B14); none indoors.
        waterHere: (at) => {
          if (at.house) return null;
          if (lakeDist(w.ground, at.x, at.z) < WATER_REACH) return 'open';
          return w.sky.pools > PUDDLE_FULL && hollowAt(w.ground, at.x, at.z) > HOLLOW_DEPTH * 0.5 ? 'foul' : null;
        },
      },
    };
  }

  /** What can be tried on a thing, or (null) on the spot the doer stands on. */
  offersFor(target: ActTarget | null, doer: Doer): Offer[] {
    return offers(target, target ?? this.w.heroSpot(), doer, this.world, ACTIONS);
  }

  /**
   * Do an offer through the frame, as `doer`, and carry out what needs the world: for the hero the clock moves on by
   * what it took, a campfire is built, they sit. Returns what happened, for the page to show (the roll, the lines).
   */
  act(offer: string, target: ActTarget | null, doer: Doer, at: Spot = target ?? this.w.heroSpot(), lib: ActionLibrary = ACTIONS): ActResult {
    const w = this.w;
    const hero = doer.id === 'hero';
    // Whatever the hero tries, they stand still for it (the director: a fire was made while walking on).
    if (hero) w.stopHero();
    const r = perform(offer, target, at, doer, this.world, lib);
    if (r.done) this.remember({ who: doer.id, offer, target: target?.id ?? null, skill: r.skill ?? null, success: r.success ?? true });
    for (const e of r.events) {
      if (e.kind === 'time' && hero && w.weather.hour !== null) w.weather.advance(e.minutes / 60);
      else if (e.kind === 'make' && e.thing === 'campfire') w.lights.lightFire();
      else if (e.kind === 'sit' && hero) this.sitHero(e.target);
      // (Slipped away unseen, it goes into the pack when there's room, plan B6; else it is held out of sight.)
      else if (e.kind === 'carry' && hero) (e.hidden && w.pack.stash(e.target)) || (!e.pack && w.carrying.pickUp(e.target, e.hidden));
      else if (e.kind === 'pack' && hero) w.pack.stashHeld();
      else if (e.kind === 'putdown' && hero) w.carrying.putDown();
      else if (e.kind === 'stow' && hero) w.gear.stowHeld();
      else if (e.kind === 'noise') w.senses.makeNoise({ ...e.at, loud: e.loud, kind: e.sound, by: doer.id });
      // Water (plan B14): skins filled or boiled; a drink that may sicken (lines for the hero, after the loop).
      else if (e.kind === 'fill' && hero) this.skins(() => e.water);
      else if (e.kind === 'boil' && hero) this.skins((v) => (v ? 'clean' : v));
      // Magic (plan B9): a failed cast discharges on the caster; a flow felt is shown round the hero.
      else if (e.kind === 'dissipate') this.dissipated(doer.id, e.d, e.at);
      else if (e.kind === 'sense' && hero) w.filaments.sense(e.aspect, 60 + 30 * e.advantages);
      // A spell on oneself (B9): what it does to a person happens to the doer (a ward, stanching, rest).
      else if (e.kind === 'onSelf') this.spelledSelf(e.who ?? doer.id, e.spell, e.advantages);
      // (Helped by the hero's magic, someone thinks better of them.)
      if (e.kind === 'onSelf' && hero && e.who && e.who !== 'hero') shiftRegard(w.standing, e.who, HELPED);
    }
    // A wrong by the hero is answered by whoever saw it (B3c); what the map's people do wrong waits for them to be watched too.
    if (hero && r.wrongs?.length) {
      const seen = w.owners.witness(r.wrongs);
      for (const s of seen) if (s.says) r.events.push({ kind: 'say', line: { text: `${s.name}: "${s.says}"`, tone: 'bad' } });
      if (seen.length) r.events.push({ kind: 'seen', by: seen.map(({ id, name, by }) => ({ id, name, by })) });
      // A fire set: whoever finds it later with the hero beside it may blame them (B7).
      const lit = target && r.events.some((e) => e.kind === 'state' && e.key === 'burning' && Number(e.value) > 0);
      if (lit) w.effects.firedBy(target, r.wrongs, seen.map((s) => s.id));
    }
    for (const e of [...r.events]) {
      if (e.kind === 'fill' && hero) r.events.push({ kind: 'say', line: { text: `You fill your waterskin with ${WATER[e.water].name}.` } });
      if (e.kind !== 'drink') continue;
      // (The roll is hidden: you find out by how it sits.)
      const got = w.effects.drink(doer.id, e.water);
      if (hero) r.events.push({ kind: 'say', line: got.infection ? { text: 'It tastes of mud. Before long your belly cramps: the water was bad.', tone: 'bad' } : { text: e.water === 'clean' ? 'The water is cold and clean.' : 'You drink. It tastes of the lake, but it sits well enough.' } });
    }
    // A lead given is the hero's (someone else learning something waits for what people know).
    if (hero) {
      for (const e of [...r.events]) {
        if (e.kind === 'learn') {
          // What the study taught goes into the lead, true or not: you can't tell which.
          const got = studied(w.leads, LEADS, e.lead, e.truth, w.worldHours);
          for (const text of got?.lines ?? []) r.events.push({ kind: 'say', line: { text } });
          if (got?.next) r.events.push({ kind: 'lead', lead: got.next }, { kind: 'say', line: { text: `Lead added: ${LEADS[got.next].title}.`, tone: 'good' } });
        }
        // (A read thing with no words of its own: what the lead knows is what it says.)
        if (e.kind === 'lead' && e.say && LEADS[e.lead]) r.events.push({ kind: 'say', line: { text: LEADS[e.lead].know } });
        const title = e.kind === 'lead' ? w.journal.giveLead(e.lead) : null;
        if (title) r.events.push({ kind: 'say', line: { text: `Lead added: ${title}.`, tone: 'good' } });
      }
    }
    return r;
  }

  /** Where someone stands now (the hero or one of the map's people), or null. */
  spotOf(id: string): Spot | null {
    const w = this.w;
    if (id === 'hero') return w.heroSpot();
    const a = w.cast.find((c) => c.who.id === id)?.mind.actor;
    return a ? { x: a.x, z: a.z, house: a.house, level: a.level } : null;
  }

  /** A failed cast on someone (plan B9): what the table's row does to their body, and a blaze round them. */
  private dissipated(id: string, d: Dissipation, at: Spot): void {
    const w = this.w, row = d.row;
    if (!row) return;
    const i = structuredClone(w.fights.injuriesOf(id) ?? unhurt());
    if (row.fatigue) addFatigue(i, row.fatigue, 'magic');
    w.fights.setInjuries(id, row.effects?.length ? applyEffects(i, row.effects, w.actRng).injuries : i);
    if (row.blaze) w.effects.blazeAt(this.spotOf(id) ?? at, row.blaze);
  }

  /** Can `doer` tend `who` now (they know Healing, and there is a bleed to stop, or someone senseless to wake)? */
  canTend(doer: Doer, who: string): boolean {
    const i = this.w.fights.injuriesOf(who);
    return !!i && doer.dice('Läkekonst').n > 0 && !!tendNeed(i);
  }

  /**
   * Tend someone's wounds out of a fight (the rules' aid, Healing): a few minutes kneeling by them; against the bleed (a
   * dying person saved), or with none, waking someone senseless. Done for them by the hero, they think better of them.
   */
  tend(who: string, doer: Doer): { roll: Roll | null; did: Tended } {
    const w = this.w, before = w.fights.injuriesOf(who) ?? unhurt();
    const r = tendWounds(before, doer.dice('Läkekonst'), w.actRng);
    if (r.did === 'nothing') return r;
    w.fights.setInjuries(who, r.after);
    if (r.did === 'woke') w.figures.motions.delete(who);
    if (doer.id === 'hero') {
      w.stopHero();
      if (w.weather.hour !== null) w.weather.advance(TEND_MINUTES / 60);
      if (r.did !== 'failed' && who !== 'hero') shiftRegard(w.standing, who, HELPED);
    }
    return r;
  }

  /** The spells `doer` knows that would help `who` now, cast on them out of a fight (B9: a friend's spell; the talk offers them). */
  helpingSpells(doer: Doer, who: string): string[] {
    const i = this.w.fights.injuriesOf(who) ?? unhurt();
    return (doer.spells ?? []).filter((id) => { const f = SPELLS[id]?.fight; return !!f && f.on === 'friend' && helps(f, i); });
  }

  /**
   * Cast a friend's spell on someone out of a fight (B9), through the action frame like any spell: the aspect's skill
   * and the flow, a failure dissipating on the caster; done, it happens to them (`onSelf` with `who`).
   */
  castOn(spell: string, who: string, doer: Doer): ActResult {
    const sp = SPELLS[spell];
    const name = this.w.talking.talkPerson(who)?.name ?? who;
    const lib: ActionLibrary = { ...ACTIONS, spells: { ...ACTIONS.spells, [spell]: { ...sp, on: 'here', reach: undefined, gates: [{ gate: 'reshaped' }], takes: 1, success: [{ onSelf: spell, who }, { say: t('spell.castonthem', 'The spell takes: {spell} on {who}.', { spell: t(`spell.${spell}.name`, sp.name), who: name }), tone: 'good' }] } } };
    return this.act(`spell:${spell}`, null, doer, this.w.heroSpot(), lib);
  }

  /** A spell cast on oneself out of a fight (B9): its effects on a person, more for advantages (harm and pushes aside). */
  private spelledSelf(id: string, spell: string, adv: number): void {
    const w = this.w, s = SPELLS[spell];
    if (!s?.fight) return;
    const i = w.fights.injuriesOf(id) ?? unhurt();
    w.fights.setInjuries(id, applySpell(i, s.fight.does.filter((e) => e.k !== 'harm' && e.k !== 'push'), adv, w.actRng).after);
  }

  /** Set the hero down on a seat: on its top, facing the way it faces, until they walk. */
  private sitHero(t: ActTarget): void {
    const w = this.w;
    const seat = THINGS.get(t.kind).seat;
    if (seat === undefined) return;
    const b = t.house ? w.moves.byId(t.house) : null;
    const floor = b ? w.houseBaseY(b) + b.model.levels[t.level].floorY : w.store.heightAt(t.x, t.z);
    w.seated = { x: t.x, z: t.z, y: floor + seat, floor, yaw: t.rot ?? 0, from: { x: w.hero.x, z: w.hero.z } };
  }

  /** Someone's own character sheet (plan B4), their gear in it; null for no one of that name. */
  /** Change the water in every skin the hero carries (a fill, a boil): `to` gets what is in it and gives what will be. */
  private skins(to: (v: WaterKind | null) => WaterKind | null): void {
    const w = this.w;
    for (const [id, l] of Object.entries(w.carry.loose)) {
      if (!onHero(l) || !THINGS.has(l.kind) || !THINGS.get(l.kind).liquid) continue;
      const v = w.states.get(id, l.kind, 'water');
      const next = to(isWater(v) ? v : null);
      if (next) w.states.set(id, l.kind, 'water', next);
    }
  }

  /** The hero as the page knows them (their sheet from the creator, or the shepherd's): what the world rolls for them. */
  heroDoer: Doer | null = null;

  sheetOf(id: string): RolledSheet | null {
    return this.w.cast.find((c) => c.who.id === id)?.who.sheet ?? null;
  }

  /** Someone in the map as a doer: they roll what their sheet says (nothing, for someone with no sheet). */
  doerOf(id: string): Doer {
    if (id === 'hero' && this.heroDoer) return this.heroDoer;
    const sheet = this.sheetOf(id);
    return { id, dice: (skill) => (sheet ? sheetDice(sheet, skill) : { n: 0, mod: 0 }), load: sheet?.load ?? 0, spells: spellsOf(sheet?.mysteries ?? [], MYSTERIES) };
  }

  /** What the map's people may do to things: their behaviours act through the same frame as the hero, rolling with their own sheets (plan B4). */
  readonly acts: Acts = {
    fireOf: (house) => this.w.housing.fireOf(house),
    lit: (t) => this.w.lights.fireLit(t),
    ablaze: (t) => this.w.states.has(t.kind, 'burning') && Number(this.w.states.get(t.id, t.kind, 'burning')) > 0,
    act: (mind, offer, t) => this.act(offer, t, this.doerOf(mind.id)),
    // Bringing found things home (the behaviour `tidy`, plan B3b).
    thingAt: (id) => this.w.carrying.whereLoose(id),
    thingHome: (id) => {
      const h = this.w.carry.loose[id]?.home;
      return h ? { x: h.x, z: h.z, house: h.house, level: h.level } : null;
    },
    lift: (mind, id) => this.w.carrying.lift(mind.id, id),
    putHome: (mind, id) => {
      if (this.w.carry.loose[id]?.by === mind.id) this.w.carrying.sendHome(id);
    },
    // A bucket fetched against a fire (B7).
    fetch: (mind, t) => this.w.carrying.liftFor(mind.id, t),
    holds: (mind) => this.w.carrying.heldBy(mind.id)?.kind ?? null,
  };
}
