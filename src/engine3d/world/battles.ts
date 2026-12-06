import type { SpikeWorld } from './index';

/**
 * Battles between bands (plan B8c; the rules are `core/combat.ts`, the page plays the rounds: `src/spike3d/battle/`).
 * A map says which bands are at odds (`MapSpec.bands`) and who belongs to which (`band` on a person). Everyone in a band
 * looks for its foes as they look for the hero (`Senses.perceive`); when one sees one, a battle starts: everyone of
 * those bands near enough is drawn in, side by side, and the hero needn't be part of it. The world then waits (the
 * clock, everyone else) while the rounds are played; the hero may walk about and watch.
 */

/** How far from where the battle starts its bands are drawn in, metres. */
export const BATTLE_REACH = 45;

/** One side of a battle: a band and who of it fights. */
export interface BattleSide {
  band: string;
  name: string;
  ids: string[];
}

export class Battles {
  /** A battle starts (the page takes it from here). */
  onBattle: ((sides: BattleSide[]) => void) | null = null;
  /** Who gave up in a battle: out of their band's quarrel from then on (saved). */
  yielded = new Set<string>();

  constructor(private readonly w: SpikeWorld) {}

  /** The band someone is in, or null. */
  bandOf(id: string): string | null {
    if (this.yielded.has(id)) return null;
    return this.w.cast.find((c) => c.who.id === id)?.who.band ?? null;
  }

  /** Are these two people's bands at odds? */
  atOdds(a: string, b: string): boolean {
    const ba = this.bandOf(a), bb = this.bandOf(b);
    return !!ba && !!bb && ba !== bb && (this.w.bands[ba]?.foes.includes(bb) ?? false);
  }

  /** The people someone of a band would fight on sight (everyone in a band at odds with theirs), ids. */
  foesOf(id: string): string[] {
    const band = this.bandOf(id);
    if (!band) return [];
    const foes = this.w.bands[band]?.foes ?? [];
    return this.w.cast.filter((c) => c.who.band && foes.includes(c.who.band) && !this.yielded.has(c.who.id)).map((c) => c.who.id);
  }

  /**
   * A few times a second (with everyone's look): someone of a band who sees one of its foes starts a battle, unless a
   * fight is on already.
   */
  check(): void {
    const w = this.w;
    if (w.fights.inFight || !this.onBattle) return;
    for (const c of w.cast) {
      if (!this.bandOf(c.who.id) || !w.fights.canStand(c.who.id) || w.hurt[c.who.id]?.dead) continue;
      const seen = c.mind.senses.sees.find((id) => id !== 'hero' && this.atOdds(c.who.id, id) && w.fights.canStand(id));
      if (!seen) continue;
      this.onBattle(this.gather(c.who.id, seen));
      return;
    }
  }

  /**
   * Everyone drawn into a battle that starts where these two meet: of their bands and every band at odds with either,
   * those still standing within `BATTLE_REACH` of either, side by side (the first seer's band first).
   */
  /**
   * Those of a battle's bands who have come within `BATTLE_REACH` of anyone in it since it began (still marching up when it
   * started, or answering the horn late), not in it yet, by side.
   */
  latecomers(sides: readonly BattleSide[], inIt: ReadonlySet<string>): { id: string; side: number }[] {
    const w = this.w;
    const there = [...inIt].map((id) => w.fights.fighterAt(id)).filter((p): p is { x: number; z: number } => !!p);
    if (!there.length) return [];
    return sides.flatMap((s, side) => w.cast
      .filter((c) => c.who.band === s.band && !inIt.has(c.who.id) && !this.yielded.has(c.who.id) && w.fights.canStand(c.who.id) && !w.hurt[c.who.id]?.dead)
      .filter((c) => there.some((p) => Math.hypot(c.mind.actor.x - p.x, c.mind.actor.z - p.z) <= BATTLE_REACH))
      .map((c) => ({ id: c.who.id, side })));
  }

  gather(a: string, b: string): BattleSide[] {
    const w = this.w;
    const pa = w.fights.fighterAt(a), pb = w.fights.fighterAt(b);
    const ba = this.bandOf(a)!, bb = this.bandOf(b)!;
    const bands = [ba, bb, ...new Set([...(w.bands[ba]?.foes ?? []), ...(w.bands[bb]?.foes ?? [])])].filter((x, i, all) => all.indexOf(x) === i);
    const near = (id: string) => {
      const p = w.fights.fighterAt(id);
      return !!p && [pa, pb].some((q) => q && Math.hypot(p.x - q.x, p.z - q.z) <= BATTLE_REACH);
    };
    return bands.map((band) => ({
      band,
      name: w.bands[band]?.name ?? band,
      ids: w.cast.filter((c) => c.who.band === band && !this.yielded.has(c.who.id) && w.fights.canStand(c.who.id) && !w.hurt[c.who.id]?.dead && near(c.who.id)).map((c) => c.who.id),
    })).filter((s) => s.ids.length);
  }
}
