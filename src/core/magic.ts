import type { Dice } from './chargen/tables';
import { type Roll, rollTest } from './dice';
import type { Rng } from './rng';
import type { AspectId } from './filaments';
import { type BurnKind, type DamageType, type Effect, type Injuries, type Lasting, addLasting, applyEffects, recoverFatigue } from './damage';

/**
 * Magic (plan B9; design `director/design/magic.md`): the parts of the rules about casting, with no world in them.
 * A spell is data (`content/magic/spells/`, one file each) and is cast as an action (`core/world3d/actions.ts` turns it
 * into a verb): the aspect's skill, plus the flow where the caster stands, against the spell's difficulty. A failed
 * cast discharges (a dissipation): its strength starts from the flow, Harmonizing takes some off, and what is left is
 * read off a table (`content/magic/dissipation.ts`).
 */

/** The dice the flow of an aspect gives a cast, by its level (−3 magic-dead .. +3 extreme); null: no cast can be made. */
export function flowDice(level: number): number | null {
  if (level <= -3) return null;
  return Math.max(-2, Math.min(3, Math.round(level)));
}

/** How strong a dissipation is before Harmonizing, by the flow's level (very weak 10 … extreme 35; normal 20). */
export function dissipationBase(level: number): number {
  const l = Math.max(-2, Math.min(3, Math.round(level)));
  return 20 + l * 5;
}

/** The bands a dissipation falls in, by what is left of it. */
export type DissipationBand = 'none' | 'mild' | 'troublesome' | 'dangerous' | 'crippling';

export const dissipationBand = (left: number): DissipationBand =>
  left < 1 ? 'none' : left < 10 ? 'mild' : left < 20 ? 'troublesome' : left < 30 ? 'dangerous' : 'crippling';

/**
 * One row of a dissipation table: what the caster suffers. `effects` are after-effects as the body knows them
 * (dazed, pain, catching fire); `fatigue` is added; `blaze` sets what stands round the caster burning (metres).
 */
export interface DissipationRow {
  say: string;
  fatigue?: number;
  effects?: Effect[];
  blaze?: number;
}

/** A table: rows per band, one picked at random (`none` is only a show and needs no rows). */
export type DissipationTable = Record<Exclude<DissipationBand, 'none'>, DissipationRow[]> & { none: string };

/** What a dissipation came to. */
export interface Dissipation {
  base: number;
  /** The Harmonizing roll (at least 1D6, as the rules give anyone). */
  harmony: Roll;
  left: number;
  band: DissipationBand;
  row: DissipationRow | null;
}

/** Roll a dissipation: the base from the flow, minus a Harmonizing roll (at least 1D6), read off the table. */
export function dissipate(level: number, harmonizing: Dice, table: DissipationTable, rng: Rng): Dissipation {
  const base = dissipationBase(level);
  const pool = harmonizing.n >= 1 ? harmonizing : { n: 1, mod: 0 };
  const harmony = rollTest(pool, 0, rng);
  const left = Math.max(0, base - harmony.total);
  const band = dissipationBand(left);
  const rows = band === 'none' ? [] : table[band];
  const row = rows.length ? rows[rng.int(rows.length)] : null;
  return { base, harmony, left, band, row };
}

/** A spell (`content/magic/spells/`): which aspect, how hard, what it is cast on and what it does. Made into a verb by the action frame. */
export interface SpellBase {
  id: string;
  /** Its name ("Kindle"). */
  name: string;
  /** What the offer says (may use {name}). */
  label: string;
  /** What it is, in a line (the You sheet). */
  about: string;
  aspect: AspectId;
  /** The aspect's skill rolled (`Pyrotropi`). */
  skill: string;
  difficulty: number;
  /** How it is cast on a person (in a fight, in the mystic phase): who, how far, how they may resist, what it does. */
  fight?: PersonSpell;
}

/**
 * A spell cast on a person (B9): `on` a foe, a friend (anyone on the caster's side, themselves too) or only themselves;
 * within `reach` metres (0: a touch) and in sight; a foe may resist, by dodging (`'dodge'`) or with a roll of their own
 * (a skill or attribute id) against the cast's result; then each of `does` happens.
 */
export interface PersonSpell {
  on: 'foe' | 'friend' | 'self';
  reach: number;
  resist?: 'dodge' | string;
  /**
   * An area, metres round the one it is cast at: everyone of the kind it is for (foes, or friends) within it is caught,
   * each resisting for themselves, from the one cast roll. Left out, only the one.
   */
  area?: number;
  does: SpellEffect[];
}

/** Who a spell cast at `t` catches: `t`, and with an area everyone else of the kind it is for within it (the nearest first). */
export function caughtBy<F extends { id: string; side: number; x: number; z: number; gone?: boolean; injuries: { dead: boolean } }>(spell: PersonSpell, caster: F, t: F, all: readonly F[]): F[] {
  if (!spell.area || spell.on === 'self') return [t];
  const d = (a: F) => Math.hypot(a.x - t.x, a.z - t.z);
  const others = all.filter((o) => o.id !== t.id && !o.gone && !o.injuries.dead && (spell.on === 'foe' ? o.side !== caster.side : o.side === caster.side) && d(o) <= spell.area!);
  return [t, ...others.sort((a, b) => d(a) - d(b))];
}

/**
 * What a spell does to a person (B9), each part plain data; advantages make most of them more:
 * - `harm`: `dice` D6 of a type (+1D6 an advantage), through the wound tables (`burn`: which burn table);
 * - `stanch`: bleeding stops; `cure`: an infection eases by `n` levels (+1 an advantage); `rest`: `n` fatigue comes back
 *   (+1 an advantage); `douse`: fire on them goes out;
 * - `after`: after-effects as the wound tables know them (dazed, knocked down, pain…);
 * - `lasting`: a condition for `seconds` (+`perAdv` an advantage), with its own mechanics (`Lasting`);
 * - `push`: thrown `m` metres back from the caster (+1 an advantage).
 */
export type SpellEffect =
  | { k: 'harm'; dice: number; type: DamageType; burn?: BurnKind }
  | { k: 'stanch' }
  | { k: 'cure'; n: number }
  | { k: 'rest'; n: number }
  | { k: 'douse' }
  | { k: 'after'; effects: Effect[] }
  | { k: 'lasting'; lasting: Omit<Lasting, 'left'>; seconds: number; perAdv?: number }
  | { k: 'push'; m: number };

/** What a spell's effects did, for the log (plain words; the page translates): `rested 3`, `asleep`… */
export type SpellNote = { k: 'stanched' | 'cured' | 'healed' | 'doused' | 'nothing' } | { k: 'rested'; n: number } | { k: 'lasting'; id: string; label: string; seconds: number } | { k: 'after'; effects: Effect[] };

/**
 * The effects of a spell on someone that need no aim, armour or ground (all but `harm` and `push`, which the fight
 * works out): the injuries after, and what happened.
 */
export function applySpell(before: Injuries, does: readonly SpellEffect[], adv: number, rng: Rng): { after: Injuries; notes: SpellNote[] } {
  let i = before;
  const notes: SpellNote[] = [];
  for (const e of does) {
    switch (e.k) {
      case 'stanch':
        if (i.bleed) { i = { ...i, bleed: null, dying: false }; delete i.dyingLeft; delete i.tendTried; notes.push({ k: 'stanched' }); }
        break;
      case 'cure': {
        if (!i.infection) break;
        const level = i.infection.level - e.n - adv;
        i = { ...i, infection: level > 0 ? { ...i.infection, level } : null };
        notes.push({ k: level > 0 ? 'cured' : 'healed' });
        break;
      }
      case 'rest': {
        const n = Math.min(i.fatigue, e.n + adv);
        if (n > 0) { i = recoverFatigue({ ...i, rested: 0 }, n, 1); notes.push({ k: 'rested', n }); }
        break;
      }
      case 'douse':
        if (i.ignited) { i = { ...i, ignited: null }; notes.push({ k: 'doused' }); }
        break;
      case 'after':
        i = applyEffects(i, e.effects, rng).injuries;
        notes.push({ k: 'after', effects: e.effects });
        break;
      case 'lasting': {
        const seconds = e.seconds + adv * (e.perAdv ?? 0);
        i = addLasting(i, { ...e.lasting, left: seconds });
        notes.push({ k: 'lasting', id: e.lasting.id, label: e.lasting.label, seconds });
        break;
      }
      default: break;
    }
  }
  if (!notes.length && !does.some((e) => e.k === 'harm' || e.k === 'push')) notes.push({ k: 'nothing' });
  return { after: i, notes };
}

/** Would this spell do anything for this friend now (bleeding to stanch, fatigue to take, a ward they lack…)? */
export function helps(spell: PersonSpell, i: Injuries): boolean {
  return spell.does.some((e) =>
    (e.k === 'stanch' && !!i.bleed) || (e.k === 'cure' && !!i.infection) || (e.k === 'rest' && i.fatigue >= Math.max(2, e.n)) || (e.k === 'douse' && !!i.ignited)
    || (e.k === 'lasting' && !(i.under ?? []).some((l) => l.id === e.lasting.id) && !e.lasting.asleep && !e.lasting.minus));
}

/** A mystery (`content/magic/mysteries/`): three related spells, learned together. */
export interface MysteryDef {
  id: string;
  name: string;
  about: string;
  aspect: AspectId;
  spells: string[];
}

/** The spells a caster knows from their mysteries (named by id, or by name as the creator writes them, any case). */
export function spellsOf(mysteries: readonly string[], all: Record<string, MysteryDef>): string[] {
  const out = new Set<string>();
  const key = (s: string) => s.trim().toLowerCase();
  for (const m of mysteries) {
    const k = key(m);
    const def = all[m] ?? Object.values(all).find((d) => key(d.id) === k || key(d.name) === k);
    for (const s of def?.spells ?? []) out.add(s);
  }
  return [...out];
}

/** Is someone reshaped, able to feel the flow and learn magic at all? (A base value in Sensing.) */
export const reshaped = (sensing: Dice): boolean => sensing.n > 0;
