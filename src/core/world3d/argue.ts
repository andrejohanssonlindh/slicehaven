import { type Dice, modify } from '../checks';
import type { Rng } from '../rng';
import {
  type Approach, type Conflict, type Outcome, type Round, type Side,
  ROUNDS, allowed, attrUseIn, conflictOver, hasOtherChoice, leadOf, naturalAttrs, newConflict, outcome, playRound, pooled, theirMove,
} from '../social';

/**
 * A social conflict in a talk (plan B3d): three rounds of opposed rolls against what the other person really has (their
 * own sheet, B4), counted in Control, with the rules of `core/social.ts` unchanged (the lead goes you, them, you; a
 * skill used again costs −2D6; the locked roll must be made once; the winner of a round gets 1 Control, +1 per 5 won
 * by). At the end they spend their Control lowering yours, and what is left must reach the goal's cost.
 *
 * Which conflicts there are is data (`content/talk/argue/`, one file each): the approach (which skills fit, which they
 * answer with, the locked roll), the lines said, and what it takes to win. The talk rules start one and settle it
 * (`core/world3d/talk.ts`); the world holds the one under way (it isn't saved: walk off and it is lost).
 */

export interface ArgueDef extends Approach {
  /** The talk offer it settles (`talk:claim`, `talk:demand`). */
  offer: string;
  /** What the hero says to open with: `{name}` the person, `{thing}` what it's about. */
  pitch: string;
  /** Their line after each round, one per round. */
  retorts: readonly string[];
  /** Their last word: won, or lost. */
  won: string;
  lost: string;
  /** The Control it takes to win over something ordinary (2: making someone do something); dearer things cost more. */
  cost: number;
  /** Their liking counts (mood, how their people see yours, what they lean to): an argument. A threat goes by nerve instead. */
  liking: boolean;
  /** What it does to their mood, won and lost (a threat that works still costs their liking). */
  mood: { won: number; lost: number };
  /** Lost, they answer it as the culture says, from where their view of you now stands (a failed threat). */
  answered?: boolean;
}

/** A conflict under way with someone. Plain data. */
export interface Argument {
  /** The `ArgueDef.offer` it is. */
  offer: string;
  person: string;
  /** What it is about, for the lines ("stool"). */
  thing: string;
  conflict: Conflict;
  /** The Control the hero needs left at the end. */
  cost: number;
  /** Their skill when they lead this round, picked as the round opens (so the hero sees it and answers). */
  theirs?: string;
}

/** Start one: who, about what, its cost, and what the footing adds (Control from liking, nerve and kept advantages). */
export function openArgument(def: ArgueDef, person: string, thing: string, cost: number, bonus: { control: number; notes: string[] }): Argument {
  const conflict = newConflict(def.id);
  if (bonus.control || bonus.notes.length) conflict.bonus = bonus;
  return { offer: def.offer, person, thing, conflict, cost };
}

/** Is it over (all three rounds played)? */
export const argueOver = (a: Argument): boolean => conflictOver(a.conflict);

/** Which round is next (1–3), and who leads it. */
export function argueRoundOf(a: Argument): { n: number; lead: 'me' | 'them' } {
  return { n: a.conflict.rounds.length + 1, lead: leadOf(a.conflict.rounds.length) };
}

/** What the hero may roll this round: the skills that fit and that they have, Presence (and Physique in a show of force), and the locked roll; with the pool after repeats. */
export function argueChoices(a: Argument, def: ArgueDef, mine: (id: string) => Dice, attrBudget = 1): { skill: string; dice: Dice }[] {
  if (argueOver(a)) return [];
  const c = a.conflict, hasOther = hasOtherChoice(def, mine);
  const ids = [...new Set([...def.skills, ...naturalAttrs(def), def.locked])];
  const out: { skill: string; dice: Dice }[] = [];
  for (const skill of ids) {
    if (!allowed(c, def, skill, { budget: attrBudget, hasOther })) continue;
    const base = mine(skill);
    // (Lacking the locked roll entirely, it is still made: with nothing.)
    if (base.n <= 0 && skill !== def.locked) continue;
    const dice = modify(pooled(c, skill, base), skill.startsWith('attr:') ? -attrUseIn(c, def, skill, hasOther, attrBudget).penalty : 0);
    out.push({ skill, dice });
  }
  return out.sort((x, y) => y.dice.n - x.dice.n || y.dice.mod - x.dice.mod);
}

/** When they lead the round, pick what they lead with (once, as the round opens). */
export function theirLead(a: Argument, def: ArgueDef, their: Side, rng: Rng): string | null {
  if (argueOver(a) || leadOf(a.conflict.rounds.length) !== 'them') return null;
  a.theirs ??= theirMove(a.conflict, def, their, rng);
  return a.theirs;
}

/** Play the round with the hero's skill (against what they lead with, or answered by them). */
export function argueRound(a: Argument, def: ArgueDef, skill: string, mine: (id: string) => Dice, their: Side, rng: Rng, attrBudget = 1): Round {
  const theirSkill = leadOf(a.conflict.rounds.length) === 'them' ? theirLead(a, def, their, rng) ?? undefined : undefined;
  const r = playRound(a.conflict, def, skill, mine, their, rng, { attrBudget, ...(theirSkill ? { theirSkill } : {}) });
  delete a.theirs;
  return r;
}

/** How it ended: the Control each won, the footing, what was left, and whether it buys the goal. */
export const argueOutcome = (a: Argument, def: ArgueDef): Outcome => outcome(a.conflict, def, a.cost);

/** The rounds there are. */
export const ARGUE_ROUNDS = ROUNDS;
