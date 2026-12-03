import { THINGS } from '../../content/things';
import { HERO_KIT } from '../../content/things/kit';
import { type Loose, loadPoints, onHero } from '../../core/world3d/carry';
import {
  type AddonDef, type Grid, type PackItem, type PackSpot, type Side, type Turn,
  BOX, PACKABLE, SIDE, autoPack, cellsOf, findSpot, fits, freeSide, gridsOf, inBox,
} from '../../core/world3d/inventory';
import type { ActTarget } from '../../core/world3d/actions';
import { payFrom, roundSilver } from '../../core/world3d/trade';
import type { SpikeWorld } from './index';

/**
 * The hero's pockets and pack (plan B6; rules `core/world3d/inventory.ts`, design `director/design/inventory.md`). What
 * is in them is loose things in the world's `carry` with `in` (where in which grid), the pack itself one with `worn`,
 * add-ons on its sides with `fitted`: all saved with the rest of `carry`. The page's pack sheet asks this part for the
 * grids and items and tells it what to move; the rules say whether it fits.
 */

/** The ids of the hero's kit things: `hero:kit:<kind>:<n>`. */
const KIT_ID = (kind: string, n: number): string => `hero:kit:${kind}:${n}`;

export class Pack {
  constructor(private readonly w: SpikeWorld) {}

  private get carry() {
    return this.w.carry;
  }

  /** The pack the hero wears (its id and loose record), or null. */
  get worn(): { id: string; l: Loose } | null {
    for (const [id, l] of Object.entries(this.carry.loose)) if (l.worn) return { id, l };
    return null;
  }

  /** The add-on fitted on each side of the worn pack, by side: its id and kind. */
  get fitted(): Partial<Record<Side, { id: string; kind: string }>> {
    const out: Partial<Record<Side, { id: string; kind: string }>> = {};
    for (const [id, l] of Object.entries(this.carry.loose)) if (l.fitted) out[l.fitted] = { id, kind: l.kind };
    return out;
  }

  /** The hero's own grids now: pockets, the pack, add-ons fitted on its sides. */
  private get heroGrids(): Grid[] {
    const worn = this.worn, bag = worn ? THINGS.get(worn.l.kind).bag ?? null : null;
    const addons: Partial<Record<Side, AddonDef>> = {};
    for (const [side, f] of Object.entries(this.fitted) as [Side, { kind: string }][]) {
      const a = THINGS.get(f.kind).addon;
      if (a) addons[side] = a;
    }
    return gridsOf(HERO_KIT.pockets, bag, addons);
  }

  /** The grids the hero can lay things in now: their own, and the container they have open (plan B6). */
  get grids(): Grid[] {
    const own = this.heroGrids, box = this.box;
    if (!box) return own;
    const s = THINGS.get(box.kind).store!;
    return [...own, { id: BOX(box.id), w: s.w, h: s.h, takes: PACKABLE }];
  }

  /** What lies in these grids (the hero's own, and the open container's), as the rules see it (id, cells, size, where). */
  private itemsIn(grids: readonly Grid[]): PackItem[] {
    const ids = new Set(grids.map((g) => g.id)), out: PackItem[] = [];
    for (const [id, l] of Object.entries(this.carry.loose)) {
      if (!l.in || !ids.has(l.in.grid) || !THINGS.has(l.kind)) continue;
      const def = THINGS.get(l.kind), cells = cellsOf(def.shape, def.size);
      if (cells) out.push({ id, cells, size: def.size!, at: l.in });
    }
    return out;
  }

  /** What lies in the grids the hero can reach now (their own, and an open container). */
  get items(): PackItem[] {
    return this.itemsIn(this.grids);
  }

  /** The container the hero has open (plan B6), or null: a thing with a `store`. Closed when the pack sheet closes. */
  box: ActTarget | null = null;

  /**
   * Open a container: it is reachable from the pack sheet until closed. The first time anyone opens it, what it
   * starts with is put in (its `store.stock`), laid out from the top left.
   */
  openBox(t: ActTarget): boolean {
    const s = THINGS.has(t.kind) ? THINGS.get(t.kind).store : undefined;
    if (!s) return false;
    this.box = t;
    const carry = this.carry, opened = (carry.opened ??= []);
    if (opened.includes(t.id)) return true;
    opened.push(t.id);
    const grid: Grid = { id: BOX(t.id), w: s.w, h: s.h, takes: PACKABLE };
    (s.stock ?? []).forEach((kind, n) => {
      const id = `${t.id}/in/${n}`, it = this.itemOf(id, kind);
      const at = it ? findSpot([grid], this.itemsIn([grid]), it) : null;
      if (!at) return;
      const room = t.house ? this.w.owners.roomAt({ x: t.x, z: t.z, house: t.house, level: t.level })?.n ?? null : null;
      carry.loose[id] = { kind, seed: n, home: { x: t.x, z: t.z, level: t.level, house: t.house, rot: 0, room }, at: null, in: at };
    });
    return true;
  }

  /** Close the open container. */
  closeBox(): void {
    this.box = null;
  }

  /** Take a thing out of the open container into the hero's pockets or pack, where it first fits. */
  fromBox(id: string): boolean {
    const l = this.carry.loose[id];
    if (!l || !inBox(l.in)) return false;
    const at = this.spotFor(l.kind, id);
    if (!at) return false;
    l.in = at;
    return true;
  }

  /** Put one of the hero's packed things into the open container, where it first fits. */
  toBox(id: string): boolean {
    const l = this.carry.loose[id], box = this.box, it = l ? this.itemOf(id, l.kind) : null;
    if (!l?.in || inBox(l.in) || !box || !it) return false;
    const grid = this.grids.find((g) => g.id === BOX(box.id))!;
    const at = findSpot([grid], this.itemsIn([grid]), it);
    if (!at) return false;
    l.in = at;
    return true;
  }

  /** An item as the rules see it, by kind (for one not in the pack yet). */
  private itemOf(id: string, kind: string): PackItem | null {
    const def = THINGS.has(kind) ? THINGS.get(kind) : null;
    const cells = def ? cellsOf(def.shape, def.size) : null;
    return def && cells ? { id, cells, size: def.size! } : null;
  }

  /** Where a thing of this kind would go now, or null (no room, or too big). */
  spotFor(kind: string, id = '?'): PackSpot | null {
    const it = this.itemOf(id, kind);
    // (Into the hero's own grids: a thing packed never goes into an open chest by itself.)
    const own = this.heroGrids;
    return it ? findSpot(own, this.itemsIn(own), it) : null;
  }

  /** Is there room for a thing of this kind in the hero's pockets or pack now? */
  hasRoom(kind: string): boolean {
    return this.spotFor(kind) !== null;
  }

  /** Everything the hero carries, in kg: held, stowed, packed, the pack and its add-ons. */
  get carriedKg(): number {
    let kg = 0;
    for (const l of Object.values(this.carry.loose)) if (onHero(l) && THINGS.has(l.kind)) kg += THINGS.get(l.kind).weight ?? 0;
    return Math.round(kg * 100) / 100;
  }

  /** The hero's load points from carrying: a point for every kilogram over what they can carry (B6). */
  get loadPoints(): number {
    return loadPoints(this.carriedKg, this.w.heroCapacity);
  }

  /** The kinds of everything the hero carries (held, stowed, packed): tools among them help rolls (B6, `core/world3d/tools.ts`). */
  get carriedKinds(): string[] {
    return Object.values(this.carry.loose).filter((l) => onHero(l)).map((l) => l.kind);
  }

  /**
   * The hero's kit (`content/things/kit.ts`): the pack on their back and what is in it, given with their gear
   * (`Gear.outfit`). What was the last hero's kit goes; things they put in the pack from the world stay, where they lie.
   */
  kitUp(silver = 0, bundles: readonly string[] = []): void {
    const carry = this.carry;
    for (const id of Object.keys(carry.loose)) if (id.startsWith('hero:kit:') && onHero(carry.loose[id])) delete carry.loose[id];
    if (carry.held && !carry.loose[carry.held]) carry.held = null;
    if (carry.left && !carry.loose[carry.left]) carry.left = null;
    if (!THINGS.has(HERO_KIT.pack)) return;
    const home = { x: this.w.hero.x, z: this.w.hero.z, level: 0, house: null, rot: 0, room: null };
    carry.loose[KIT_ID(HERO_KIT.pack, 0)] = { kind: HERO_KIT.pack, seed: 1, home, at: null, mine: true, worn: true };
    // The purse first, so it gets a pocket.
    const purseId = KIT_ID(HERO_KIT.purse, 0), purseAt = this.spotFor(HERO_KIT.purse, purseId);
    if (purseAt) carry.loose[purseId] = { kind: HERO_KIT.purse, seed: 1, home, at: null, mine: true, in: purseAt, coins: roundSilver(silver) };
    // Their packages' bundles, biggest first (so they fit), then what everyone has. If not all of it fits, the side
    // pouch is fitted and the rest tried again; what still finds no room is put down at their feet.
    const size = (k: string): number => (THINGS.has(k) ? cellsOf(THINGS.get(k).shape, THINGS.get(k).size)?.length ?? 0 : 0);
    const kinds = [...[...bundles].sort((a, b) => size(b) - size(a)), ...HERO_KIT.items].filter((k) => THINGS.has(k));
    const left: string[] = [];
    kinds.forEach((kind, n) => {
      const id = KIT_ID(kind, n), at = this.spotFor(kind, id);
      carry.loose[id] = { kind, seed: n + 1, home, at: null, mine: true, ...(at ? { in: at } : {}) };
      if (!at) left.push(id);
    });
    const addon = Object.keys(carry.loose).find((id) => id.startsWith('hero:kit:') && carry.loose[id].in && THINGS.get(carry.loose[id].kind).addon);
    if (left.length && addon) this.fit(addon);
    for (const id of left) {
      const at = this.spotFor(carry.loose[id].kind, id);
      if (at) carry.loose[id].in = at;
      else this.w.carrying.layDown(id);
    }
    // (Anything from the world left in a pocket or side that is gone now is laid in again where it fits.)
    const own = new Set(this.heroGrids.map((g) => g.id));
    for (const [id, l] of Object.entries(carry.loose)) if (l.in && !inBox(l.in) && !own.has(l.in.grid)) this.relay(id);
  }

  /** The purses on the hero (in a pocket, the pack, or a hand), in the order they are paid from: id and coins. */
  get purses(): { id: string; coins: number }[] {
    return Object.entries(this.carry.loose)
      .filter(([, l]) => onHero(l) && THINGS.has(l.kind) && THINGS.get(l.kind).purse)
      .map(([id, l]) => ({ id, coins: l.coins ?? 0 }));
  }

  /** The hero's silver: what their purses hold. */
  get money(): number {
    return roundSilver(this.purses.reduce((n, p) => n + p.coins, 0));
  }

  /** Pay out of the hero's purses. False (and nothing paid) if they don't hold enough. */
  pay(price: number): boolean {
    const left = payFrom(this.purses, price);
    if (!left) return false;
    for (const [id, coins] of Object.entries(left)) this.carry.loose[id].coins = coins;
    return true;
  }

  /** Silver into the hero's first purse; with none on them, a new purse in the pack (or at their feet). */
  receive(silver: number): void {
    const first = this.purses[0];
    if (first) {
      this.carry.loose[first.id].coins = roundSilver(first.coins + silver);
      return;
    }
    const id = this.newId(HERO_KIT.purse);
    this.give(id, HERO_KIT.purse);
    this.carry.loose[id].coins = roundSilver(silver);
  }

  /** A fresh id for a thing the hero gets (bought, or a purse): `got:<kind>:<n>`. */
  private newId(kind: string): string {
    let n = 1;
    while (this.carry.loose[`got:${kind}:${n}`]) n++;
    return `got:${kind}:${n}`;
  }

  /**
   * Can the hero take a thing of this kind now: room in the pack, or carried on them (a weapon or shield), or a free
   * hand for it?
   */
  canTake(kind: string): boolean {
    const def = THINGS.has(kind) ? THINGS.get(kind) : null;
    return !!def && (this.hasRoom(kind) || !!def.weapon || !!def.shield || this.w.gear.handFor(kind) !== null);
  }

  /** A new thing of a kind for the hero, theirs (bought): into the pack, else on them (a weapon), else into a hand. */
  give(id: string, kind: string): boolean {
    const def = THINGS.get(kind), hero = this.w.hero;
    const home = { x: hero.x, z: hero.z, level: 0, house: null, rot: 0, room: null };
    const l: Loose = { kind, seed: Object.keys(this.carry.loose).length + 1, home, at: null, mine: true };
    const at = this.spotFor(kind, id), gear = this.w.gear;
    this.carry.loose[id] = l;
    if (at) l.in = at;
    else if (def.weapon || def.shield) l.stowed = true;
    else {
      const hand = gear.handFor(kind);
      if (!hand) {
        delete this.carry.loose[id];
        return false;
      }
      gear.intoHand(id, hand);
      this.w.carrying.nowHolding();
      gear.showHeld();
    }
    return true;
  }

  /** Buy a thing: paid for, then given. False (nothing paid) if it can't be paid or taken. */
  buy(kind: string, price: number): string | null {
    if (!this.canTake(kind) || !this.pay(price)) return null;
    const id = this.newId(kind);
    return this.give(id, kind) ? id : null;
  }

  /** Sell one of the hero's things: it leaves them, and the silver comes into their purse. */
  sell(id: string, price: number): boolean {
    const carry = this.carry, l = carry.loose[id];
    if (!l || !onHero(l) || l.worn || THINGS.get(l.kind).purse) return false;
    if (carry.held === id) {
      carry.held = null;
      carry.hidden = false;
    }
    if (carry.left === id) carry.left = null;
    delete carry.loose[id];
    this.w.gear.showHeld();
    this.receive(price);
    return true;
  }

  /** The hero's things a seller of these kinds would buy: in the pack or on them, not worn, not a purse, not theirs. */
  sellable(kinds: readonly string[], sellerHouse: string | null): { id: string; kind: string }[] {
    return Object.entries(this.carry.loose)
      .filter(([, l]) => onHero(l) && !l.worn && !l.fitted && kinds.includes(l.kind) && !(sellerHouse && l.home.house === sellerHouse && !l.mine))
      .map(([id, l]) => ({ id, kind: l.kind }));
  }

  /** Lay a packed thing again where it first fits; if nowhere, it is put down. */
  private relay(id: string): void {
    const l = this.carry.loose[id];
    if (!l) return;
    delete l.in;
    const at = this.spotFor(l.kind, id);
    if (at) l.in = at;
    else this.w.carrying.layDown(id);
  }

  /** Put a thing from the world straight into the pack (the verb `pack`). */
  stash(t: ActTarget): boolean {
    const at = this.spotFor(t.kind, t.id);
    if (!at) return false;
    const l = this.w.carrying.takeFromWorld(t);
    if (!l) return false;
    l.in = at;
    return true;
  }

  /** Put what the hero holds (the right hand first) into the pack, where it first fits. */
  stashHeld(id = this.carry.held ?? this.carry.left ?? ''): boolean {
    const carry = this.carry, l = carry.loose[id];
    const at = l ? this.spotFor(l.kind, id) : null;
    if (!l || !at) return false;
    l.in = at;
    if (carry.held === id) {
      carry.held = null;
      carry.hidden = false;
    } else if (carry.left === id) carry.left = null;
    this.w.carrying.nowHolding();
    this.w.gear.showHeld();
    return true;
  }

  /** Move a packed thing to a spot (any grid, any turn) if it fits there. */
  move(id: string, at: PackSpot): boolean {
    const l = this.carry.loose[id], it = l?.in ? this.itemOf(id, l.kind) : null;
    if (!l || !it || !fits(this.grids, this.items, it, at)) return false;
    l.in = at;
    return true;
  }

  /** Turn a packed thing a quarter clockwise where it lies (or further, the first turn that fits). */
  turn(id: string): boolean {
    const l = this.carry.loose[id];
    if (!l?.in) return false;
    for (let k = 1; k < 4; k++) if (this.move(id, { ...l.in, turn: ((l.in.turn + k) % 4) as Turn })) return true;
    return false;
  }

  /** Lay everything in the pockets and pack again, biggest first (the auto-pack button). False if it can't all fit. */
  autoPack(): boolean {
    const own = this.heroGrids;
    const spots = autoPack(own, this.itemsIn(own));
    if (!spots) return false;
    for (const [id, at] of Object.entries(spots)) this.carry.loose[id].in = at;
    return true;
  }

  /** Take a packed thing out into the hero's hand (one must be free for it). */
  takeOut(id: string): boolean {
    const l = this.carry.loose[id], gear = this.w.gear;
    const hand = l?.in ? gear.handFor(l.kind) : null;
    if (!l || !hand) return false;
    delete l.in;
    gear.intoHand(id, hand);
    this.w.carrying.nowHolding();
    gear.showHeld();
    return true;
  }

  /** Put a packed thing down on the ground in front of the hero. */
  drop(id: string): boolean {
    return !!this.carry.loose[id]?.in && this.w.carrying.layDown(id);
  }

  /** Fit a packed add-on on a free side of the pack (the given one, or the first free). */
  fit(id: string, side?: Side): boolean {
    const l = this.carry.loose[id], worn = this.worn;
    if (!l?.in || !THINGS.get(l.kind).addon || !worn) return false;
    const bag = THINGS.get(worn.l.kind).bag ?? null, fitted = this.fitted;
    const s = side ?? freeSide(bag, fitted);
    if (!s || fitted[s] || !bag || !(['left', 'right'] as const).slice(0, bag.sides).includes(s)) return false;
    delete l.in;
    l.fitted = s;
    return true;
  }

  /** Take an add-on off its side (it must be empty) and put it in the pack where it fits. */
  unfit(side: Side): boolean {
    const f = this.fitted[side];
    if (!f || this.items.some((it) => it.at?.grid === SIDE(side))) return false;
    const l = this.carry.loose[f.id];
    delete l.fitted;
    const at = this.spotFor(l.kind, f.id);
    if (at) l.in = at;
    else this.w.carrying.layDown(f.id);
    return true;
  }
}
