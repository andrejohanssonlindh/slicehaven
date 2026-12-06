import type { Dice } from './chargen/tables';
import { modify } from './checks';
import {
  type BodyPart, type DamageType, type FatigueWhy, type HitResult, type Injuries, type PenaltyWhy, type PhaseEnd, type RollUse, type WoundTableDef,
  type Tended, addFatigue, applyEffects, asleep, endOfPhase, tendWounds, lastingArmour, lastingBonus, tickLasting, grounded, hitPart, totalFatigue, penaltyParts, rollHit, withPenalty,
} from './damage';
import { type Roll, advantages, rollDie, rollOpen, rollTable, rollTest } from './dice';
import { type Band, type CoverWhy, type LineOf, type ShotNeed, BAND_DIFFICULTY, COVER, WIND_DIFFICULTY, bandOf, rangedType, reachOf, withinReach } from './ranged';
import type { Rng } from './rng';
import { type Dissipation, type DissipationTable, type PersonSpell, type SpellBase, type SpellEffect, type SpellNote, applySpell, caughtBy, dissipate, flowDice } from './magic';

/**
 * Combat (plan B8a): a fight in rounds, pure rules. The ruleset's melee in our words is
 * `director/design/combat-rules.md` (sections 1, 2, 4); how it maps onto the live world is `combat.md`. A fight is
 * plain JSON (`Fight`): who fights on which side, where they stand in metres, what they hold, their injuries, whether
 * a melee is open and which side attacks in it, and what lies on the ground. A round is resolved from everyone's
 * choices (`resolveRound`) and comes back as a new fight and a log of what happened, with every roll, so the page can
 * show the dice and the world can play it out (walk, swing, drop a sword on the sand).
 *
 * Moving (walk 5 m, run 10 m), picking up, opening a melee (Reaktion), attacking with a tactic, defending with a
 * tactic (parry, block or dodge, whichever is best), advantages spent on more damage (the edge to choose comes with
 * B8b), retreating, the end of the phase (bleeding, shock), dropping what is in a hit arm, the mercy stroke on someone
 * knocked out. **Several fighters (B8c):** any number on any number of sides, split into sub-fights (`Melee`), one
 * against up to four; two or more against one get +1D6 (outnumbering); a fighter coming into reach joins a sub-fight on
 * their side's role, or splits a foe off into a new one; a lone attacker strikes one of the many or all of them (the
 * group attack); one defence roll holds against every attacker. **Ranged (B8d):** a ranged phase before the melee (the
 * book's order): whoever is free with a bow, crossbow or thrown weapon ready shoots, quickest first; the difficulty is
 * the band's (from metres, `core/ranged.ts`) with cover, and the target dodges or blocks; aiming, nocking and loading
 * are side actions. Nothing here knows the 3D world; distances are metres on the ground, and what stands between two
 * people comes in as a function (`FightRules.lineOf`).
 */

// ── Distances (decided, Q45) ────────────────────────────────────────────────────────────────────────────────────

/**
 * How long a round lasts in the world, seconds (the director, 2026-12-06: "6 secs per round here is reasonable"; was 4).
 * A battle nobody steers plays a round in this many real seconds at its normal speed.
 */
export const ROUND_SECONDS = 6;

/** Melee reach: adjacent is up to 2 m. */
export const ADJACENT = 2;
/** A side action's walk, and a run (a Förflyttning roll against the ground). */
export const WALK = 5;
export const RUN = 10;
/** How far one can stoop for something lying on the ground as a side action. */
export const PICKUP_REACH = 3;

// ── What a fighter holds ────────────────────────────────────────────────────────────────────────────────────────

/** Weapon properties, by their Swedish name, with their number (1 when none): `{ Precis: 1, Snabb: 1 }`. */
export type Props = Record<string, number>;

/** "Precis 1, Snabb, Genomslag S5" → `{ Precis: 1, Snabb: 1, Genomslag: 5 }`. */
export function parseProps(props: string): Props {
  const out: Props = {};
  for (const p of props.split(/,\s*/)) {
    const name = /^[A-ZÅÄÖ][a-zåäö]+/.exec(p.trim())?.[0];
    if (!name) continue;
    const n = /(\d+)(?:–\d+)?\s*$/.exec(p)?.[1];
    out[name] = n ? Number(n) : 1;
  }
  return out;
}

/** A damage line from the equipment tables ("G+2T6+1", "G+3", "4T6+2", "–") with base damage put in; null for "–". */
export function damageDice(line: string, base: Dice): Dice | null {
  const s = line.trim();
  if (!s || s === '–' || !/^(G|\d)/.test(s)) return null;
  let n = 0, mod = 0, rest = s;
  if (rest.startsWith('G')) { n += base.n; mod += base.mod; rest = rest.slice(1); }
  for (const m of rest.matchAll(/([+-]?)(\d+)(T6)?/g)) {
    const v = Number(m[2]) * (m[1] === '-' ? -1 : 1);
    if (m[3]) n += v;
    else mod += v;
  }
  return { n, mod };
}

/** A bonus written "+2", "+1T6", "±0" (a shield's) as dice. */
export function bonusDice(s: string): Dice {
  const m = /([+-]?)(\d+)(T6)?/.exec(s);
  if (!m) return { n: 0, mod: 0 };
  const v = Number(m[2]) * (m[1] === '-' ? -1 : 1);
  return m[3] ? { n: v, mod: 0 } : { n: 0, mod: v };
}

/** The mean of an open pool, near enough to compare two pools. */
export const poolMean = (d: Dice): number => d.n * 4.2 + d.mod;

/** A weapon in hand, as the fight needs it: plain data built from its row (`weaponFromRow`) or a thing's kind. */
export interface WeaponStats {
  /** The row or kind it came from (shown, translated by the page). */
  name: string;
  /** The combat skill it is used with. */
  skill: string;
  /** Damage by type, base damage included. */
  damage: Partial<Record<DamageType, Dice>>;
  /** Held in both hands (a greatsword, a stool); otherwise in the right. */
  hands: 1 | 2;
  props: Props;
  /** Dice off attack and parry for too little Physique to wield it (0 if strong enough). */
  weak: number;
  /** The fists: no weapon at all. */
  unarmed?: boolean;
  /** A ranged weapon (B8d): how far it reaches (its band), what its shot deals, and how hard it is to load (Omladdning X). */
  ranged?: { reach: Band; type: DamageType; dice: Dice; reload?: number };
}

export interface ShieldStats {
  name: string;
  /** The melee bonus on a block. */
  melee: Dice;
  /** The bonus on a block against a shot (B8d). */
  ranged?: Dice;
  /** Added to the difficulty of any shot at whoever carries it, aware or not (B8d). */
  cover?: number;
  props: Props;
}

/** A shield's stats from its row in the shield table (its block bonus "+1T6", against shots, its cover, its properties). */
export const shieldFromRow = (row: { sv: string; melee: string; ranged?: string; cover?: string; props: string }): ShieldStats => ({
  name: row.sv, melee: bonusDice(row.melee), ...(row.ranged ? { ranged: bonusDice(row.ranged) } : {}), ...(row.cover ? { cover: bonusDice(row.cover).mod } : {}), props: parseProps(row.props),
});

/** The parts of an equipment row the fight reads (`content/chargen/equipment.ts`). */
export interface WeaponRow {
  sv: string;
  skill: string;
  h1: string;
  h2: string;
  melee?: { hugg: string; kross: string; stick: string };
  /** A ranged weapon's band, damage type word and damage line ("Long", "Stick", "4T6+2"). */
  ranged?: { range: string; type: string; dmg: string };
  props: string;
}

/** Physique needed ("2T6", "0", "–") against Physique dice: the dice short (0 if strong enough), or null if it can't be held so. */
export function physiqueShort(need: string, physique: Dice): number | null {
  if (need === '–') return null;
  const req = need === '0' ? 0 : Number(/(\d+)T6/.exec(need)?.[1] ?? 0);
  return Math.max(0, req - physique.n);
}

/**
 * A weapon row in a fighter's hands: damage with their base damage, one hand if they are strong enough for it, else
 * two (with Double grip's +2), and the dice short if they aren't strong enough even so.
 */
export function weaponFromRow(row: WeaponRow, base: Dice, physique: Dice): WeaponStats {
  const props = parseProps(row.props);
  const one = physiqueShort(row.h1, physique);
  const two = physiqueShort(row.h2, physique);
  const hands: 1 | 2 = one === 0 || two === null ? 1 : 2;
  const weak = (hands === 1 ? one : two) ?? 0;
  const damage: WeaponStats['damage'] = {};
  const lines: [DamageType, string | undefined][] = [['cut', row.melee?.hugg], ['crush', row.melee?.kross], ['thrust', row.melee?.stick]];
  for (const [type, line] of lines) {
    const d = line && damageDice(line, base);
    if (d) damage[type] = hands === 2 && props.Dubbelfattning ? { n: d.n, mod: d.mod + 2 } : d;
  }
  const rt = row.ranged ? rangedType(row.ranged.type) : null;
  const rd = row.ranged && rt ? damageDice(row.ranged.dmg, base) : null;
  const ranged: WeaponStats['ranged'] = row.ranged && rt && rd ? { reach: reachOf(row.ranged.range), type: rt, dice: rd, ...(props.Omladdning ? { reload: props.Omladdning } : {}) } : undefined;
  return { name: row.sv, skill: row.skill, damage, hands, props, weak, ...(ranged ? { ranged } : {}) };
}

/** Bare hands: brawling (`Slagsmål`), base damage as crush, the brawl wound table. */
export const fists = (base: Dice): WeaponStats => ({ name: 'fists', skill: 'Slagsmål', damage: { brawl: { ...base } }, hands: 1, props: {}, weak: 0, unarmed: true });

/** The weapon's best damage type (the highest pool), and its dice. */
export function bestDamage(w: WeaponStats): { type: DamageType; dice: Dice } {
  let best: { type: DamageType; dice: Dice } | null = null;
  for (const [type, dice] of Object.entries(w.damage) as [DamageType, Dice][]) if (!best || poolMean(dice) > poolMean(best.dice)) best = { type, dice };
  return best ?? { type: 'brawl', dice: { n: 1, mod: 0 } };
}

/**
 * A way of striking is worth offering when its damage is within this of the weapon's best (about two dice): a
 * rapier's point and edge, a sword's edge and point; not a sword's pommel.
 */
export const STRIKE_WORTH = 7;

/**
 * The ways a weapon can deal a blow that are worth choosing between (the director, 2026-11-17: "attack with the pointy
 * end as well as cut"): with the edge (`cut`), the point (`thrust`) or the head (`crush`), each with its dice, the
 * best first. Armour differs by type, so the weaker way can be the better blow.
 */
export function strikeWays(w: WeaponStats): { type: DamageType; dice: Dice }[] {
  const best = poolMean(bestDamage(w).dice);
  const ways = (Object.entries(w.damage) as [DamageType, Dice][]).map(([type, dice]) => ({ type, dice })).filter((x) => poolMean(x.dice) >= best - STRIKE_WORTH);
  return ways.sort((a, b) => poolMean(b.dice) - poolMean(a.dice));
}

/** The damage a blow deals: the way asked for, if the weapon is worth striking with that way; else its best. */
export function damageWith(w: WeaponStats, how?: DamageType): { type: DamageType; dice: Dice } {
  return (how && strikeWays(w).find((x) => x.type === how)) || bestDamage(w);
}

// ── The fight ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Something held in a fight (or lying on the ground): its id is the world's thing id, so it can be drawn. A weapon is
 * its row: what it does is worked out for whoever holds it (their base damage, whether they are strong enough).
 */
export interface FightItem {
  id: string;
  weapon?: WeaponRow;
  shield?: ShieldStats;
}

export interface Fighter {
  id: string;
  /** Which side they fight on (0 the hero's). */
  side: number;
  x: number;
  z: number;
  /** The pools they roll: combat skills, `Undvika`, `Sköld`, and `attr:Reaktion`, `attr:Livskraft`, `attr:Förflyttning`. */
  pools: Record<string, Dice>;
  /** Physique, for the weapons they can wield (and how). */
  physique: Dice;
  baseDamage: Dice;
  baseArmour: number;
  /** Worn armour against each type (one suit for the whole body until armour pieces come). */
  armour: { cut: number; crush: number; thrust: number };
  /** Dice off dodging (and running) for the load of what they wear. */
  loadDice: number;
  /** In the right hand (or both, for a two-handed one); null: bare hands. */
  weapon: FightItem | null;
  /** In the left hand. */
  shield: FightItem | null;
  /** Carried on them, not in hand (at the belt, on the back): drawn as the side action. */
  belt?: FightItem[];
  injuries: Injuries;
  /** Picked something up this round: −1D6 on their next attack or defence unless it is quick to draw. */
  drew: boolean;
  /** Left the fight (fled far enough). */
  gone?: boolean;
  /** Gave up and was let be (their plea granted, or made to yield): out of the fight, weapons laid down. */
  yielded?: boolean;
  /** An arrow nocked or a bolt loaded in the ranged weapon they hold (B8d); taking another weapon unloads. */
  loaded?: boolean;
  /** Aimed this round (the side action): +2 on the shot, +1D6 with an Easy-aim weapon. */
  aim?: boolean;
  /** Ran this round (harder to hit with a shot). */
  ran?: boolean;
  /** Harder or easier to hit with a shot for their size: a dwarf +4, a horse −4 (the book; 0 a human). */
  size?: number;
  /** The spells they know that can be cast in a fight (plan B9; their pools carry the aspect's skill and Harmonizing). */
  spells?: string[];
}

/**
 * A sub-fight (B8c, the rules p. 90): the fighters in one melee, one side against one to four of another, and the side
 * attacking in it this round. Everyone on one side of it shares the role.
 */
export interface Melee {
  ids: string[];
  /** The side attacking in it this round. */
  attacker: number;
  /** The round it opened (no retreat in that round). */
  opened: number;
}

/** How many may stand against a lone fighter in one sub-fight (the rules: one against one to four). */
export const MAX_AGAINST = 4;

export interface Fight {
  round: number;
  fighters: Fighter[];
  /** The sub-fights open now (B8c): who is in each, which side attacks in it. Someone is in one at most. */
  melees: Melee[];
  /** What lies on the ground (dropped weapons), where. */
  ground: (FightItem & { x: number; z: number })[];
  /** The side that won, once only one side can still fight (null: none yet). */
  winner: number | null;
  /** Who yielded and was spared (their plea granted): no killing stroke for them. */
  spared?: string;
  /** The round stopped when blades crossed, for the roles' choices; the next `resolveRound` finishes it. */
  midRound?: boolean;
  /** Someone has offered to yield (a beaten fighter nobody steers): the other side may accept or fight on. */
  offer?: string;
  /** Offers to yield already refused, by who offered (they don't ask again until worse off). */
  refused?: Record<string, number>;
  /**
   * The side with the upper hand this round (`seizeInitiative`): the others declare what they mean to do first, and
   * this side chooses knowing it (the director: "if I get the upper hand I should know what the ones below me will
   * attempt"). In a melee it is the attacking side (of the sub-fight the first fighter, the hero, is in). Their side
   * actions go first. Unset: both choose blind.
   */
  upper?: number;
}

/** `group`: a lone attacker against two or more, one roll against them all (−1D6, +1 fatigue). */
export type AttackTactic = 'standard' | 'quick' | 'powerful' | 'group';
export type DefenceTactic = 'standard' | 'defensive' | 'counter';

/** What one fighter does this round. Anything left out is the default (stand, standard tactics). */
export interface Choice {
  /** The side action: walk or run towards a spot, or pick something up. */
  move?: { x: number; z: number; run?: boolean };
  pickUp?: string;
  /** Draw something they carry (`Fighter.belt`), as the side action: −1D6 on the next attack or defence, as picking up. */
  draw?: string;
  /** Put away what is in a hand (the weapon, or the shield), on them, as the side action: to free it for drawing. */
  stow?: 'weapon' | 'shield';
  /** The main action, as the attacker in a melee: attack with a tactic, retreat, or (on someone knocked out) the mercy stroke. */
  attack?: AttackTactic;
  /**
   * How the blow is dealt, with a weapon that can deal it more than one way (`strikeWays`): the edge (`cut`), the
   * point (`thrust`) or the head (`crush`). Left out, or not a way this weapon is worth striking with, its best.
   */
  strikeWith?: DamageType;
  retreat?: boolean;
  /** Which of the many a lone attacker strikes (B8c); left out, the nearest. Ignored with the group attack. */
  target?: string;
  /** As the defender. */
  defend?: DefenceTactic;
  /**
   * How to defend (plan B8g): parry, block (with a shield) or dodge (never a counter). Left out, or not possible, the
   * best of them is used (anyone nobody steers defends that way).
   */
  defendWith?: Exclude<Defence, 'none'>;
  /** Strike someone knocked out (no defence; armour doesn't help against cut and thrust). */
  mercy?: string;
  /**
   * Shoot or throw at someone (B8d), as the main action in the ranged phase: only free, with a ranged weapon ready
   * (loaded; thrown; or a bow whose arrow can be nocked as part of the shot, for 1 fatigue with Bågpil, free with
   * Snabbskjuten), at someone in its reach and in the open (`FightRules.lineOf`).
   */
  shoot?: string;
  /** Aim, as the side action: +2 on this round's shot (+1D6 with an Easy-aim weapon). */
  aim?: boolean;
  /** Nock an arrow or load a bolt, as the side action: a bow no roll; a crossbow a roll against its Omladdning (under 3 advantages it takes the main action too). */
  load?: boolean;
  /**
   * Beg to yield, as the round's main action (a defender still defends): a roll with the pool given (the best of
   * `PLEA_SKILLS`) against the foe's `pleaDifficulty`. Granted, the fight ends and the foe has won, sparing them.
   */
  plead?: { dice: Dice; difficulty: number };
  /**
   * Make the foe yield, as the main action (the director: a way to win without killing): a threatening roll with the
   * pool given against their `demandDifficulty`. It works: they lay down their weapons and the fight is won.
   * A defender still defends.
   */
  demand?: { dice: Dice; difficulty: number };
  /**
   * Cast a spell at someone (plan B9), as the main action in the mystic phase, after the melee: one they know that can
   * be cast in a fight (`SpellBase.fight`), at someone in its reach and in sight.
   */
  cast?: { spell: string; target: string };
  /**
   * Tend someone's wounds (the rules' end-phase aid), as the main action, at the end of the round: within reach of them
   * after the moves, Healing against their bleed (a dying person saved), or with no bleed, waking someone knocked out.
   */
  tend?: string;
}

/** The rules a fight is played by that come from content: the wound tables, the ground's difficulty to run on. */
export interface FightRules {
  tables: Record<DamageType, WoundTableDef>;
  /** Förflyttning difficulty for running (road 6, grass 10, bog 14; +2 at night without dark-sight). */
  ground: number;
  /** What stands between two people, for a shot (B8d): a number on its difficulty, or null when nothing gets through. Left out: open ground. */
  lineOf?: LineOf;
  /** The wind's strength (0 calm .. 4 storm), on shots at medium range and beyond. */
  wind?: number;
  /** The spells there are (plan B9), the table a failed cast is read on, and the flow of an aspect where someone stands (−3..3). */
  spells?: Record<string, SpellBase>;
  dissipation?: DissipationTable;
  flowFor?: (id: string, aspect: SpellBase['aspect']) => number;
}

/** One line of what happened, with its rolls. Plain words for the page to put in its own (`t()`). */
export type LogLine =
  /** A walk or run, and how far it got (0: they were already in reach, or blocked). */
  | { k: 'move'; who: string; to: { x: number; z: number }; metres: number; ran?: boolean; roll?: Roll }
  | { k: 'pickUp'; who: string; item: string }
  | { k: 'draw'; who: string; item: string }
  | { k: 'stow'; who: string; item: string }
  /** A sub-fight opens between two (`ids`); Reaktion said which side attacks. */
  | { k: 'open'; attacker: number; rolls: Roll[]; ids?: string[] }
  /** Someone came into reach of a sub-fight and joined it on their side (no roll: they take their side's role). */
  | { k: 'join'; who: string; foe: string }
  /** Someone came into reach of a foe outnumbering one of their own and drew that foe off into a sub-fight of their own. */
  | { k: 'split'; who: string; foe: string; attacker: number; rolls: Roll[] }
  /** Two reached for the same thing: Reaktion said who gets there first (`ids[0]` won). */
  | { k: 'race'; item: string; ids: string[]; rolls: Roll[] }
  | {
    k: 'attack'; who: string; target: string; tactic: AttackTactic; defence: DefenceTactic; how: Defence;
    attack: Roll; attackWhy: PoolWhy; defend: Roll | null; defendWhy?: PoolWhy; hit: boolean; advantages: number;
    /** On a hit: the D10 for where, the part, the type, the damage pool's parts (weapon, tactic dice, extra, armour), and the result. */
    whereRoll?: Roll; part?: BodyPart; result?: HitResult; type?: DamageType;
    /** How the blow was dealt, hit or miss: with the edge, the point, the head, a fist (the motion shown follows it). */
    with: DamageType;
    damage?: { weapon: Dice; tactic: number; extra: Dice; armour: number };
  }
  | {
    /** A shot or a throw (B8d): the roll against the higher of the difficulty (`need`) and the target's dodge or block. */
    k: 'shot'; who: string; target: string; item: string; attack: Roll; attackWhy: PoolWhy; need: ShotNeed; how: Defence;
    defend: Roll | null; defendWhy?: PoolWhy; hit: boolean; advantages: number; with: DamageType;
    /** Where the arrow or the thrown weapon ends up; `thrown`: the weapon itself flew (it lies there now). */
    lands: { x: number; z: number }; thrown?: boolean;
    /** The arrow was nocked as part of the shot: for 1 fatigue (`quick`, Bågpil) or free (Snabbskjuten). */
    nock?: 'quick' | 'free';
    whereRoll?: Roll; part?: BodyPart; result?: HitResult; type?: DamageType;
    damage?: { weapon: Dice; tactic: number; extra: Dice; armour: number };
  }
  | {
    /**
     * A spell cast in the mystic phase (plan B9): the roll against its difficulty; failed, it dissipates on the caster
     * (`dissipation`). Done, the target may dodge (against the cast's result); a hit lands as a blow does.
     */
    k: 'cast'; who: string; target: string; spell: string; roll: Roll; rollWhy: PoolWhy; difficulty: number; ok: boolean;
    dissipation?: Dissipation; how: Defence; defend: Roll | null; defendWhy?: PoolWhy; hit: boolean; advantages: number;
    /** Resisted with this pool (a skill or attribute), not dodged. */
    resist?: string;
    whereRoll?: Roll; part?: BodyPart; result?: HitResult; type?: DamageType;
    /** Thrown back to here. */
    pushed?: { x: number; z: number };
    /** What its other effects did (stanched, rested, a lasting condition…). */
    notes?: SpellNote[];
    /** Caught in the area of a cast told just before (the same roll; no second throw to show). */
    also?: true;
    damage?: { weapon: Dice; tactic: number; extra: Dice; armour: number };
  }
  | { k: 'aim'; who: string }
  /** Nocked or loaded: `roll` for a crossbow (against its Omladdning), `slow` when it took the main action too. */
  | { k: 'load'; who: string; item: string; ok: boolean; roll?: Roll; slow?: boolean }
  | { k: 'drop'; who: string; item: string; at: { x: number; z: number } }
  | { k: 'retreat'; who: string; to: { x: number; z: number } }
  /**
   * Roles swap in a sub-fight (`ids`): a counter, a plain defence that held, a careful one that held by 10 or more (2
   * advantages), or a lone attacker who struck one of the many (`turn`: the many strike back next).
   */
  | { k: 'roles'; attacker: number; why?: 'counter' | 'held' | 'careful' | 'turn'; ids?: string[] }
  /** A careful defence held, but not by 10 (2 advantages): they keep defending. `by`: how much it held by. */
  | { k: 'kept'; who: string; by: number }
  /** Knocked down earlier, they are back on their feet (the end of their next active phase). */
  | { k: 'rise'; who: string }
  | { k: 'end'; who: string; end: PhaseEnd }
  | { k: 'mercy'; who: string; target: string }
  /** Tending someone's wounds (end of the round): the Healing roll against what it was against, and what it did. */
  | { k: 'tend'; who: string; target: string; roll: Roll | null; rollWhy?: PoolWhy; did: Tended }
  | { k: 'plead'; who: string; roll: Roll; granted: boolean }
  | { k: 'demand'; who: string; target: string; roll: Roll; granted: boolean }
  | { k: 'over'; winner: number };

export type Defence = 'parry' | 'block' | 'dodge' | 'none';

export interface RoundResult {
  fight: Fight;
  log: LogLine[];
}

/** Start a fight; nobody is in a melee yet (it opens when two foes stand within reach). */
/**
 * The fight with side `a` and side 0 trading numbers (B8e: a player joining a battle fights as side 0, as in a duel);
 * done again, it gives the old numbering back. Pending offers and the round's upper hand are cleared.
 */
export function swapSides(fight: Fight, a: number): Fight {
  const sw = (n: number) => (n === a ? 0 : n === 0 ? a : n);
  return {
    ...fight,
    fighters: fight.fighters.map((f) => ({ ...f, side: sw(f.side) })),
    melees: fight.melees.map((m) => ({ ...m, attacker: sw(m.attacker) })),
    winner: fight.winner === null ? null : sw(fight.winner),
    offer: undefined, midRound: undefined, upper: undefined,
  };
}

/** The fight without this fighter (they got away): out of their sub-fight, which closes if no foes are left in it. */
export function withoutFighter(fight: Fight, id: string): Fight {
  const fighters = fight.fighters.filter((f) => f.id !== id);
  const sideOf = (x: string) => fighters.find((f) => f.id === x)?.side;
  const melees = fight.melees.map((m) => ({ ...m, ids: m.ids.filter((x) => x !== id) })).filter((m) => new Set(m.ids.map(sideOf)).size > 1);
  return { ...fight, fighters, melees, offer: fight.offer === id ? undefined : fight.offer };
}

export function startFight(fighters: Fighter[]): Fight {
  return { round: 1, fighters: structuredClone(fighters), melees: [], ground: [], winner: null };
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Still able to act: not knocked out, dying, dead, gone or yielded. */
export const canAct = (f: Fighter): boolean => !f.injuries.out && !f.injuries.dead && !f.injuries.dying && !f.gone && !f.yielded && !asleep(f.injuries);

/** Their foes still in the fight (the dead, the gone and those who yielded left out). */
export const foesOf = (fight: Fight, f: Fighter) => fight.fighters.filter((o) => o.side !== f.side && !o.gone && !o.injuries.dead && !o.yielded);

/** The sub-fight someone is in, or null (free). */
export const meleeOf = (fight: Fight, id: string): Melee | null => fight.melees.find((m) => m.ids.includes(id)) ?? null;

/** Their foes in the sub-fight they are in who can still act, nearest first (none: free). */
export function meleeFoes(fight: Fight, f: Fighter): Fighter[] {
  const m = meleeOf(fight, f.id);
  if (!m) return [];
  return m.ids.map((id) => fight.fighters.find((o) => o.id === id)!).filter((o) => o && o.side !== f.side && canAct(o)).sort((a, b) => dist(f, a) - dist(f, b));
}

/** Their friends in the same sub-fight (themselves included) who can still act. */
const meleeSide = (fight: Fight, m: Melee, side: number): Fighter[] => m.ids.map((id) => fight.fighters.find((o) => o.id === id)!).filter((o) => o && o.side === side && canAct(o));

/** Two or more of this side against one in this sub-fight: +1D6 on all Reaktion and skill rolls (the rules, p. 90). */
export function outnumbers(fight: Fight, m: Melee, side: number): boolean {
  const mine = meleeSide(fight, m, side).length;
  const theirs = m.ids.filter((id) => { const o = fight.fighters.find((x) => x.id === id); return o && o.side !== side && canAct(o); }).length;
  return mine >= 2 && theirs === 1;
}

/** The nearest foe who can still act (the one a lone fighter faces). */
export function nearestFoe(fight: Fight, f: Fighter): Fighter | null {
  let best: Fighter | null = null;
  for (const o of foesOf(fight, f)) if (canAct(o) && (!best || dist(f, o) < dist(f, best))) best = o;
  return best;
}

/** What a fighter attacks or parries with: the weapon in hand, or fists. */
export const weaponOf = (f: Fighter): WeaponStats => (f.weapon?.weapon ? weaponFromRow(f.weapon.weapon, f.baseDamage, f.physique) : fists(f.baseDamage));

/** A skill nobody has trained: every combat skill starts at 2D6 (Q48, the director). */
export const UNTRAINED: Dice = { n: 2, mod: 0 };

/** A pool from a fighter's sheet; with no value at all, the untrained 2D6. */
function pool(f: Fighter, id: string): Dice {
  const d = f.pools[id];
  return d && (d.n > 0 || d.mod > 0) ? d : UNTRAINED;
}

/** Would this weapon take both of their hands (too heavy for one, or made for two)? Then no shield beside it. */
const twoHanded = (f: Fighter, row: WeaponRow): boolean => weaponFromRow(row, f.baseDamage, f.physique).hands === 2;

/** Which arm(s) a weapon is in, for the wounds that weigh on it. */
const armsOf = (w: WeaponStats): ('left' | 'right')[] => (w.hands === 2 ? ['left', 'right'] : ['right']);

/** Change a pool by whole dice (may go below 1D6 to nothing only if it had none). */
const plus = (d: Dice, n: number): Dice => (n === 0 ? d : modify(d, n));

/** Why a change of dice: a tactic, the weapon, picking up, armour's load, or an injury (`PenaltyWhy`). */
export type ModWhy = 'flow' | 'hands' | 'blessed' | 'aim' | 'quick' | 'powerful' | 'group' | 'careful' | 'counter' | 'weak' | 'drew' | 'flexible' | 'fists' | 'weakWeapon' | 'load' | 'shield' | 'outnumber' | PenaltyWhy;

/** A pool and where it came from: the skill (and its dice, or untrained), then every change in whole dice. */
export interface PoolWhy {
  skill: string;
  base: Dice;
  untrained: boolean;
  /** Dice added (+) or taken (−), for a reason each; a shield's bonus as `shield` with its dice. */
  mods: { why: ModWhy; n: number; dice?: Dice }[];
  dice: Dice;
}

export function poolWhy(f: Fighter, skill: string, mods: PoolWhy['mods'], use: RollUse, add: Dice | null = null): PoolWhy {
  const own = f.pools[skill];
  const untrained = !(own && (own.n > 0 || own.mod > 0));
  const base = pool(f, skill);
  // A mod with `dice` adds them as they are (a shield's +2, aiming's +2); the rest are whole dice on the pool.
  const all = mods.filter((m) => m.n || (m.dice && (m.dice.n || m.dice.mod)));
  if (add) all.unshift({ why: 'shield', n: add.n, dice: add });
  for (const p of penaltyParts(f.injuries, use)) all.push({ why: p.why, n: -p.n });
  const blessed = lastingBonus(f.injuries, use);
  if (blessed) all.push({ why: 'blessed', n: blessed });
  const start = all.filter((m) => m.dice).reduce((d, m) => ({ n: d.n + m.dice!.n, mod: d.mod + m.dice!.mod }), base);
  const change = all.filter((m) => !m.dice).reduce((s, m) => s + m.n, 0);
  return { skill, base, untrained, mods: all, dice: plus(start, change) };
}

/**
 * The attack pool and why: the weapon's skill, the tactic (a group attack −1D6, none with an Outmanoeuvring weapon),
 * too little Physique, picking up this round, injuries; `outnumber`: two or more against one, +1D6.
 */
export function attackWhy(f: Fighter, tactic: AttackTactic, outnumber = false): PoolWhy {
  const w = weaponOf(f);
  const tac: PoolWhy['mods'][number] = tactic === 'group'
    ? { why: 'group', n: w.props.Utmanövrerande ? 0 : -1 }
    : { why: tactic === 'powerful' ? 'powerful' : 'quick', n: tactic === 'quick' ? 1 : tactic === 'powerful' ? -1 : 0 };
  return poolWhy(f, w.skill, [
    tac,
    { why: 'weak', n: -w.weak },
    { why: 'drew', n: f.drew && !w.props.Snabbdragen ? -1 : 0 },
    { why: 'outnumber', n: outnumber ? 1 : 0 },
  ], { kind: 'combat', arms: armsOf(w) });
}

export const attackPool = (f: Fighter, tactic: AttackTactic, outnumber = false): Dice => attackWhy(f, tactic, outnumber).dice;

/**
 * Every way someone can defend against this attacker with this tactic, and its pool: parry with the weapon (fists at
 * −2D6 against a weapon; a Weak weapon −1D6), block with a shield (its melee bonus), or dodge (Undvika, less the load
 * of what they wear; never a counter). A Flexible weapon takes 1D6 off a parry or a block.
 */
export function defenceOptions(f: Fighter, against: WeaponStats, tactic: DefenceTactic, outnumber = false): { how: Exclude<Defence, 'none'>; dice: Dice; why: PoolWhy }[] {
  const tac = { why: (tactic === 'counter' ? 'counter' : 'careful') as ModWhy, n: tactic === 'defensive' ? 1 : tactic === 'counter' ? -1 : 0 };
  const flexible = { why: 'flexible' as ModWhy, n: against.props.Böjlig ? -1 : 0 };
  const drew = { why: 'drew' as ModWhy, n: f.drew ? -1 : 0 };
  const many = { why: 'outnumber' as ModWhy, n: outnumber ? 1 : 0 };
  const w = weaponOf(f);
  const options: { how: Exclude<Defence, 'none'>; why: PoolWhy }[] = [];
  options.push({ how: 'parry', why: poolWhy(f, w.skill, [tac, { why: 'weak', n: -w.weak }, flexible, drew,
    { why: 'fists', n: w.unarmed && !against.unarmed ? -2 : 0 }, { why: 'weakWeapon', n: w.props.Svag && !against.unarmed ? -1 : 0 }, many], { kind: 'combat', arms: armsOf(w) }) });
  if (f.shield?.shield) options.push({ how: 'block', why: poolWhy(f, 'Sköld', [tac, flexible, drew, many], { kind: 'combat', arms: ['left'] }, f.shield.shield.melee) });
  if (tactic !== 'counter') options.push({ how: 'dodge', why: poolWhy(f, 'Undvika', [tac, { why: 'load', n: -f.loadDice }, drew, many], { kind: 'movement' }) });
  return options.map((o) => ({ how: o.how, dice: o.why.dice, why: o.why }));
}

/** How someone defends against this attacker: the way they chose, if they can, else the best (by its average). */
export function defencePool(f: Fighter, against: WeaponStats, tactic: DefenceTactic, chosen?: Defence, outnumber = false): { how: Defence; dice: Dice; why: PoolWhy } {
  const options = defenceOptions(f, against, tactic, outnumber);
  return options.find((o) => o.how === chosen) ?? options.reduce((a, b) => (poolMean(b.dice) > poolMean(a.dice) ? b : a));
}

/** Tactic fatigue (never a shock roll): quick +1 (none with a Quick weapon), powerful +2, group +1; defensive or counter +1. */
export function tacticFatigue(attack: AttackTactic | null, defence: DefenceTactic | null, w: WeaponStats): number {
  let n = 0;
  if (attack === 'quick' && !w.props.Snabb) n += 1;
  if (attack === 'powerful') n += 2;
  if (attack === 'group') n += 1;
  if (defence === 'defensive' || defence === 'counter') n += 1;
  return n;
}

/**
 * The tactics a fighter may take with what they hold (an Unwieldy weapon can't strike quick); the group attack only
 * against two or more (`foes`: how many they face in their sub-fight).
 */
export function attackTactics(f: Fighter, foes = 1): AttackTactic[] {
  const out: AttackTactic[] = weaponOf(f).props.Otymplig ? ['standard', 'powerful'] : ['standard', 'quick', 'powerful'];
  return foes >= 2 ? [...out, 'group'] : out;
}

/** Worn armour on a part against a type, unless torn off there; base armour always. Brawl counts as crush. */
function armourAgainst(f: Fighter, part: BodyPart, type: DamageType, piercing: number): number {
  const worn = f.injuries.armourOff.includes(part) ? 0 : type === 'cut' ? f.armour.cut : type === 'thrust' ? f.armour.thrust : type === 'crush' || type === 'brawl' ? f.armour.crush : 0;
  return Math.max(0, f.baseArmour + worn + lastingArmour(f.injuries, type) - piercing);
}

/** Does the damage come in the weapon's type? Piercing X only against its own type ("Genomslag S5" pierces thrust). */
function piercingOf(w: WeaponStats, type: DamageType, target: Fighter): number {
  let p = 0;
  if (w.props.Genomslag && type === 'thrust') p += w.props.Genomslag;
  const unarmoured = target.armour.cut + target.armour.crush + target.armour.thrust === 0;
  if (w.props.Skärande && unarmoured && (type === 'cut' || type === 'thrust')) p += w.props.Skärande;
  return p;
}

/** Where dropped things land: 1–3 m off, in a direction the dice say. */
function dropSpot(f: Fighter, rng: Rng): { x: number; z: number } {
  const a = (rollDie(12, rng) / 12) * Math.PI * 2;
  const r = 1 + (rollDie(6, rng) - 1) * 0.4;
  return { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r };
}

/**
 * After a hit with *drops*: what is in the hit arm falls (the weapon from the right, the shield from the left); a
 * head or torso hit drops everything. A two-handed grip and a Secure item stay (Q47: a dropped weapon really lies on
 * the ground until someone picks it up).
 */
export function dropFrom(fight: Fight, f: Fighter, parts: (BodyPart | undefined)[], rng: Rng, log: LogLine[]): void {
  const all = parts.some((p) => p === undefined || p === 'head' || p === 'torso');
  const slots: ('weapon' | 'shield')[] = [];
  if (all || parts.includes('rightArm')) slots.push('weapon');
  if (all || parts.includes('leftArm')) slots.push('shield');
  for (const slot of slots) {
    const item = f[slot];
    if (!item) continue;
    const w = item.weapon ? weaponFromRow(item.weapon, f.baseDamage, f.physique) : null;
    const props = w?.props ?? item.shield?.props ?? {};
    if (props.Säker || w?.hands === 2) continue;
    const at = dropSpot(f, rng);
    fight.ground.push({ ...item, ...at });
    f[slot] = null;
    log.push({ k: 'drop', who: f.id, item: item.id, at });
  }
}

/** How close a move brings you to a foe at most (inside reach, not on top of them). */
const STOP = ADJACENT * 0.75;

/** How far along a step (0..1) someone gets before coming within arm's reach of a foe who can fight (1: the whole step). */
function stepClear(fight: Fight, f: Fighter, dx: number, dz: number): number {
  let s = 1;
  const len2 = dx * dx + dz * dz;
  if (len2 <= 1e-9) return 1;
  for (const o of fight.fighters) {
    if (o.side === f.side || !canAct(o)) continue;
    const ox = f.x - o.x, oz = f.z - o.z;
    // Already within reach: no step nearer them (stepping away is fine).
    if (dist(f, o) <= STOP) {
      if (ox * dx + oz * dz < 0) s = 0;
      continue;
    }
    // |f + s·(dx,dz) − o|² = STOP²: the first s it is met.
    const b = 2 * (ox * dx + oz * dz), c = ox * ox + oz * oz - STOP * STOP;
    const disc = b * b - 4 * len2 * c;
    if (disc < 0) continue;
    const hit = (-b - Math.sqrt(disc)) / (2 * len2);
    if (hit >= 0 && hit < s) s = hit;
  }
  return s;
}

/** Steps a round's moves are played in, everyone a step at a time. */
const MOVE_STEPS = 24;

/**
 * Everyone's walk or run this round, at the same time (the director: both ran in, but only one did; they should meet
 * in the middle). A run is a Förflyttning roll (a failed one is a walk). Then everyone moves a step at a time
 * together, and nobody walks through a foe: a move stops where it first comes within arm's reach of anyone on the
 * other side who can still fight.
 */
function moveAll(fight: Fight, wants: { f: Fighter; to: { x: number; z: number }; run: boolean }[], rules: FightRules, rng: Rng, log: LogLine[]): void {
  const movers = wants.flatMap(({ f, to, run }) => {
    if (f.injuries.short.includes('fall') || grounded(f.injuries)) return []; // down: can't move until up; a broken leg: not at all
    if (dist(f, to) < 0.05) return []; // (staying put on purpose: no walk to tell)
    let roll: Roll | undefined;
    let reach = WALK;
    if (run) {
      const d = withPenalty(plus(pool(f, 'attr:Förflyttning'), -f.loadDice), f.injuries, { kind: 'attr', attr: 'Förflyttning' });
      roll = rollTest(d, rules.ground, rng, 'Run');
      if (roll.success) reach = RUN;
    }
    const d = dist(f, to);
    const k = d <= reach ? 1 : reach / d;
    return [{ f, run, roll, from: { x: f.x, z: f.z }, dx: ((to.x - f.x) * k) / MOVE_STEPS, dz: ((to.z - f.z) * k) / MOVE_STEPS, done: false }];
  });
  for (let step = 0; step < MOVE_STEPS; step++) {
    for (const m of movers) {
      if (m.done) continue;
      const s = stepClear(fight, m.f, m.dx, m.dz);
      m.f.x += m.dx * s;
      m.f.z += m.dz * s;
      if (s < 1) m.done = true;
    }
  }
  for (const m of movers) {
    const metres = dist(m.f, m.from);
    if (m.run && m.roll?.success && metres > WALK) m.f.ran = true;
    log.push({ k: 'move', who: m.f.id, to: { x: m.f.x, z: m.f.z }, metres, ...(m.run ? { ran: !!m.roll?.success } : {}), ...(m.roll ? { roll: m.roll } : {}) });
  }
}

/** A Reaktion roll to open a melee (Reach X: +X D6). */
function reactionRoll(f: Fighter, rng: Rng): Roll {
  const reach = weaponOf(f).props.Räckvidd ?? 0;
  const d = withPenalty(plus(pool(f, 'attr:Reaktion'), reach), f.injuries, { kind: 'attr', attr: 'Reaktion' });
  return rollOpen(d, rng, 'Reaktion');
}

/** Which of two Reaktion rolls is higher (1: the first, −1: the second); a tie goes to the better Reaktion, then a coin (p. 83). */
function higher(a: Fighter, b: Fighter, ra: Roll, rb: Roll, rng: Rng): number {
  const d = ra.total === rb.total ? poolMean(pool(a, 'attr:Reaktion')) - poolMean(pool(b, 'attr:Reaktion')) : ra.total - rb.total;
  return d !== 0 ? Math.sign(d) : rollDie(2, rng) === 1 ? 1 : -1;
}

/**
 * Who has the upper hand this round, before anyone chooses (the director: choices are declared in reverse order, so
 * whoever is ahead knows what those behind mean to do). Only in a melee: the attacking side has it (they have the
 * fight in hand). Free, nobody does: both choose blind, and Reaktion is rolled when it matters, as blades cross (who
 * attacks) or two reach for the same thing (the director, 2026-11-06: the roll belongs to the meeting, not to the
 * run towards it). Sets `Fight.upper`.
 */
export function seizeInitiative(before: Fight, focus?: string): RoundResult {
  const fight: Fight = structuredClone(before);
  const m = meleeOf(fight, focus ?? fight.fighters[0]?.id ?? '');
  if (fight.winner === null && fight.upper === undefined && m) fight.upper = m.attacker;
  return { fight, log: [] };
}

/** Could they take this item into its hand now (the hand free; no shield beside a two-handed weapon)? */
export function canHold(f: Fighter, item: FightItem): boolean {
  const slot = item.shield ? 'shield' : 'weapon';
  if (f[slot]) return false;
  if (slot === 'shield') return weaponOf(f).hands !== 2;
  return !(f.shield && item.weapon && twoHanded(f, item.weapon));
}

/** The fighter with this item in its hand, having just taken it (−1D6 on the next roll unless quick to draw). */
export function holding(f: Fighter, item: FightItem): Fighter {
  const slot = item.shield ? 'shield' : 'weapon';
  const out: Fighter = { ...f, [slot]: { id: item.id, ...(item.weapon ? { weapon: item.weapon } : {}), ...(item.shield ? { shield: item.shield } : {}) }, drew: true };
  if (slot === 'weapon') delete out.loaded;
  return out;
}

/** More damage for advantages: +2 each (each +4 a die), or +1D6 each with a Dangerous weapon. */
export function moreDamage(adv: number, dangerous: boolean): Dice {
  if (dangerous) return { n: adv, mod: 0 };
  return { n: Math.floor((2 * adv) / 4), mod: (2 * adv) % 4 };
}

/** A defence already rolled, held against several blows in one phase (the rules: one defence roll counts for the whole phase). */
interface Rolled { roll: Roll | null; how: Defence; why?: PoolWhy }

/**
 * One blow, attack against defence, and the damage if it lands. `atkUp`/`defUp`: that side outnumbers in the sub-fight
 * (+1D6). `def`: a defence already rolled this phase, held against this blow too; `atk`: an attack already rolled (a
 * group attack, one roll against them all). Returns whether it hit, by how much, and the defence (to hold again).
 */
function strike(
  fight: Fight, a: Fighter, d: Fighter, tactic: AttackTactic, defence: DefenceTactic, rules: FightRules, rng: Rng, log: LogLine[],
  o: { defendWith?: Defence; strikeWith?: DamageType; atkUp?: boolean; defUp?: boolean; def?: Rolled; atk?: { roll: Roll; why: PoolWhy } } = {},
): { hit: boolean; margin: number; def: Rolled; atk: { roll: Roll; why: PoolWhy } } {
  const w = weaponOf(a);
  const { type, dice } = damageWith(w, o.strikeWith);
  const atkWhy = o.atk?.why ?? attackWhy(a, tactic, o.atkUp);
  const atk = o.atk?.roll ?? rollOpen(atkWhy.dice, rng, 'Attack');
  const whereRoll = rollTable(10, rng, 'Where');
  let rolled = o.def;
  if (!rolled) {
    const dp = defencePool(d, w, defence, o.defendWith, o.defUp);
    rolled = canAct(d) ? { roll: rollOpen(dp.dice, rng, 'Defence'), how: dp.how, why: dp.why } : { roll: null, how: 'none' };
  }
  const def = rolled.roll;
  const defTotal = def?.total ?? 0;
  const hit = atk.total >= defTotal; // a tie goes to the attacker
  const margin = atk.total - defTotal;
  const adv = hit ? advantages(margin) : 0;
  const line: Extract<LogLine, { k: 'attack' }> = {
    k: 'attack', who: a.id, target: d.id, tactic, defence, how: def ? rolled.how : 'none', attack: atk, attackWhy: atkWhy, defend: def,
    ...(def && rolled.why ? { defendWhy: rolled.why } : {}), hit, advantages: adv, with: type,
  };
  if (hit) {
    const tacticDice = tactic === 'quick' ? -1 : tactic === 'powerful' ? 2 + (w.props.Kraftfull ? 1 : 0) : 0;
    applyHit(fight, d, w, type, dice, tacticDice, adv, whereRoll, rules, rng, line, log);
  } else log.push(line);
  return { hit, margin, def: rolled, atk: { roll: atk, why: atkWhy } };
}

/**
 * A blow or a shot that landed: where (the D10), the damage (the weapon's, a tactic's dice, advantages as more damage,
 * less armour), the wound, and what the victim drops. Fills in `line` and logs it.
 */
function applyHit(
  fight: Fight, d: Fighter, w: WeaponStats, type: DamageType, dice: Dice, tacticDice: number, adv: number, whereRoll: Roll, rules: FightRules, rng: Rng,
  line: Extract<LogLine, { k: 'attack' | 'shot' }>, log: LogLine[],
): void {
  // Every advantage buys more damage for now: +2 each, +1D6 each with a Dangerous weapon (choosing edges is B8b).
  // Every +4 is a die (the director: 2 advantages are +1D6, 5 are +2D6+2), as pools are always written.
  const extra = moreDamage(adv, !!w.props.Vådlig);
  const damage = { n: Math.max(0, dice.n + tacticDice), mod: dice.mod };
  const part = hitPart(whereRoll.total);
  const armour = armourAgainst(d, part, type, piercingOf(w, type, d));
  const result = rollHit({
    type: w.unarmed ? 'brawl' : type, damage, extra, part, armour,
    wounding: w.props.Sargande, brutal: w.props.Brutal, shallow: !!w.props.Ytlig, vitality: pool(d, 'attr:Livskraft'), victim: d.injuries,
  }, rules.tables, rng);
  d.injuries = result.after;
  Object.assign(line, { part, result, type, whereRoll, damage: { weapon: dice, tactic: tacticDice, extra, armour } });
  log.push(line);
  // Someone killed lets go of everything; a wound that says *drops* lets go of what is in the arm hit.
  if (result.after.dead) dropFrom(fight, d, [undefined], rng, log);
  else {
    const drops = (result.serious?.effects ?? []).filter((e) => e.k === 'drop');
    if (drops.length) dropFrom(fight, d, drops.map((e) => ('part' in e ? e.part : undefined)), rng, log);
    // A broken arm is useless: what it held falls.
    const arms = result.risks.flatMap((r) => (r.happened && r.effect.k === 'break' && (r.effect.area === 'leftArm' || r.effect.area === 'rightArm') ? [r.effect.area] : []));
    if (arms.length) dropFrom(fight, d, arms, rng, log);
  }
}

/** Add fatigue for a reason (a tactic, nocking in a hurry, defending outside one's phase). */
function tire(f: Fighter, n: number, why: FatigueWhy): void {
  if (!n) return;
  f.injuries = structuredClone(f.injuries);
  addFatigue(f.injuries, n, why);
}

// ── Ranged (B8d) ────────────────────────────────────────────────────────────────────────────────────────────────

/** A thrown weapon: the weapon itself flies (and lies where it lands). */
export const isThrown = (w: WeaponStats): boolean => w.skill === 'Kastvapen';

/** The ranged weapon in their hand, as the fight needs it, or null. */
export const rangedOf = (f: Fighter): WeaponStats | null => {
  const w = weaponOf(f);
  return w.ranged ? w : null;
};

/** Does the ranged weapon they hold want an arrow or a bolt before it can shoot? */
export const needsLoading = (f: Fighter): boolean => {
  const w = rangedOf(f);
  return !!w && !isThrown(w) && !f.loaded;
};

/** Could they shoot this round: a ranged weapon loaded, thrown, or a bow whose arrow can be nocked with the shot (Bågpil, Snabbskjuten)? */
export function readyToShoot(f: Fighter): boolean {
  const w = rangedOf(f);
  return !!w && (!needsLoading(f) || !!w.props.Bågpil || !!w.props.Snabbskjuten);
}

/**
 * How hard a shot from one to the other is (the book p. 87, in metres): the band's difficulty, +4 if the target is in
 * a melee, +4 if they ran this round, what stands between (`FightRules.lineOf`), their shield's cover, the wind past
 * short range, their size. Null when it can't be made: out of the weapon's reach, adjacent, or nothing gets through.
 */
export function shotNeed(fight: Fight, s: Fighter, t: Fighter, rules: Pick<FightRules, 'lineOf' | 'wind'>): ShotNeed | null {
  const w = rangedOf(s);
  const metres = dist(s, t);
  const band = bandOf(metres);
  if (!w?.ranged || !band || !withinReach(w.ranged.reach, metres)) return null;
  const line = rules.lineOf ? rules.lineOf(s, t) : 0;
  if (line === null) return null;
  const mods: { why: CoverWhy; n: number }[] = [];
  if (meleeOf(fight, t.id)) mods.push({ why: 'melee', n: COVER.melee });
  if (t.ran) mods.push({ why: 'running', n: COVER.running });
  if (line) mods.push({ why: 'cover', n: line });
  const shield = t.shield?.shield?.cover ?? 0;
  if (shield) mods.push({ why: 'shield', n: shield });
  if (rules.wind && band !== 'short') mods.push({ why: 'wind', n: WIND_DIFFICULTY[Math.min(4, rules.wind)] });
  if (t.size) mods.push({ why: 'size', n: t.size });
  const base = BAND_DIFFICULTY[band];
  const total = base + mods.reduce((n, m) => n + m.n, 0);
  return Number.isFinite(total) ? { band, metres, base, mods, total } : null;
}

/** The pool for a shot and why: the weapon's skill, aiming (+2, or +1D6 with Easy aim), too little Physique, drawing this round, injuries. */
export function shotWhy(f: Fighter): PoolWhy {
  const w = weaponOf(f);
  const aim: PoolWhy['mods'][number] = !f.aim ? { why: 'aim', n: 0 } : w.props.Lättsiktad ? { why: 'aim', n: 1 } : { why: 'aim', n: 0, dice: { n: 0, mod: 2 } };
  return poolWhy(f, w.skill, [aim, { why: 'weak', n: -w.weak }, { why: 'drew', n: f.drew && !w.props.Snabbdragen ? -1 : 0 }], { kind: 'combat', arms: armsOf(w) });
}

/** How someone defends against a shot (only a dodge, or a block with the shield's bonus against shots): the way chosen, else the best; null if they can't. */
export function shotDefence(f: Fighter, chosen?: Defence): { how: Exclude<Defence, 'none'>; dice: Dice; why: PoolWhy } | null {
  if (!canAct(f)) return null;
  const drew = { why: 'drew' as ModWhy, n: f.drew ? -1 : 0 };
  const options: { how: Exclude<Defence, 'none'>; why: PoolWhy }[] = [{ how: 'dodge', why: poolWhy(f, 'Undvika', [{ why: 'load', n: -f.loadDice }, drew], { kind: 'movement' }) }];
  const sh = f.shield?.shield;
  if (sh) options.push({ how: 'block', why: poolWhy(f, 'Sköld', [drew], { kind: 'combat', arms: ['left'] }, sh.ranged ?? { n: 0, mod: 0 }) });
  const all = options.map((o) => ({ how: o.how, dice: o.why.dice, why: o.why }));
  return all.find((o) => o.how === chosen) ?? all.reduce((a, b) => (poolMean(b.dice) > poolMean(a.dice) ? b : a));
}

/**
 * One shot or throw: the roll against the higher of the difficulty and the target's defence (a bad defence can't make
 * them easier to hit); a tie hits. The target defends if they can, +1 fatigue when they are busy in a melee (defending
 * outside their own phase). The arrow is spent, a thrown weapon lies where it lands.
 */
function shootAt(fight: Fight, s: Fighter, t: Fighter, need: ShotNeed, rules: FightRules, rng: Rng, log: LogLine[], defendWith?: Defence): void {
  const w = weaponOf(s);
  const r = w.ranged!;
  let nock: 'quick' | 'free' | undefined;
  if (needsLoading(s)) {
    nock = w.props.Snabbskjuten ? 'free' : 'quick';
    if (nock === 'quick') tire(s, 1, 'nock');
  }
  const atkWhy = shotWhy(s);
  const atk = rollOpen(atkWhy.dice, rng, 'Shot');
  const whereRoll = rollTable(10, rng, 'Where');
  const dp = shotDefence(t, defendWith);
  const def = dp ? rollOpen(dp.dice, rng, 'Defence') : null;
  if (def && meleeOf(fight, t.id)) tire(t, 1, 'outside');
  const needTotal = Math.max(need.total, def?.total ?? 0);
  const hit = atk.total >= needTotal;
  const adv = hit ? advantages(atk.total - needTotal) : 0;
  // Where it ends up: at the target's feet on a hit; on a miss a few metres past them, along the line.
  const d = dist(s, t) || 1, ux = (t.x - s.x) / d, uz = (t.z - s.z) / d;
  const past = hit ? 0.3 : 2 + rollDie(6, rng);
  const lands = { x: t.x + ux * past, z: t.z + uz * past };
  const item = s.weapon!;
  const thrown = isThrown(w);
  const line: Extract<LogLine, { k: 'shot' }> = {
    k: 'shot', who: s.id, target: t.id, item: item.id, attack: atk, attackWhy: atkWhy, need, how: def ? dp!.how : 'none', defend: def,
    ...(def ? { defendWhy: dp!.why } : {}), hit, advantages: adv, with: r.type, lands, ...(thrown ? { thrown } : {}), ...(nock ? { nock } : {}),
  };
  if (thrown) {
    s.weapon = null;
    fight.ground.push({ ...item, ...lands });
  }
  s.loaded = false;
  if (hit) applyHit(fight, t, { ...w, damage: { [r.type]: r.dice } }, r.type, r.dice, 0, adv, whereRoll, rules, rng, line, log);
  else log.push(line);
}

/**
 * The ranged phase (the book's first phase): everyone who chose to shoot, is free (in no melee) and has their weapon
 * ready, shoots, quickest first (Reaktion, rolled only when two or more shoot); a hit counts at once, so it can stop
 * the victim's own shot. Returns who shot (their main action is spent).
 */
function rangedPhase(fight: Fight, choices: Record<string, Choice>, spent: Set<string>, rules: FightRules, rng: Rng, log: LogLine[]): Set<string> {
  const shot = new Set<string>();
  const shooters = fight.fighters.filter((f) => canAct(f) && choices[f.id]?.shoot && !spent.has(f.id) && !meleeOf(fight, f.id) && readyToShoot(f));
  const quick = new Map(shooters.length > 1 ? shooters.map((f) => [f.id, reactionRoll(f, rng).total]) : []);
  shooters.sort((a, b) => (quick.get(b.id) ?? 0) - (quick.get(a.id) ?? 0));
  for (const s of shooters) {
    if (!canAct(s) || !readyToShoot(s)) continue;
    const t = byId(fight, choices[s.id].shoot!);
    if (!t || !canAct(t) || t.side === s.side) continue;
    const need = shotNeed(fight, s, t, rules);
    if (!need) continue;
    const dw = choices[t.id]?.defendWith;
    shootAt(fight, s, t, need, rules, rng, log, dw === 'dodge' || dw === 'block' ? dw : undefined);
    shot.add(s.id);
  }
  return shot;
}

/** Nock an arrow (no roll) or load a bolt (a roll against Omladdning: under 3 advantages it takes the main action too, `spent`). */
function load(f: Fighter, spent: Set<string>, rng: Rng, log: LogLine[]): void {
  const w = rangedOf(f);
  if (!w || !needsLoading(f) || !f.weapon) return;
  const x = w.ranged?.reload;
  if (!x) {
    f.loaded = true;
    log.push({ k: 'load', who: f.id, item: f.weapon.id, ok: true });
    return;
  }
  const roll = rollTest(poolWhy(f, w.skill, [{ why: 'weak', n: -w.weak }], { kind: 'combat', arms: armsOf(w) }).dice, x, rng, 'Reload');
  const fast = !!roll.success && (roll.advantages ?? 0) >= 3;
  f.loaded = !!roll.success;
  if (!fast) spent.add(f.id);
  log.push({ k: 'load', who: f.id, item: f.weapon.id, ok: !!roll.success, roll, ...(fast ? {} : { slow: true }) });
}

// ── Magic (B9) ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A spell that can be cast in a fight, if they know it, or null. */
function fightSpell(f: Fighter, id: string, rules: Pick<FightRules, 'spells'>): (SpellBase & { fight: NonNullable<SpellBase['fight']> }) | null {
  const s = rules.spells?.[id];
  return s?.fight && f.spells?.includes(id) && (f.pools[s.skill]?.n ?? 0) > 0 ? (s as SpellBase & { fight: NonNullable<SpellBase['fight']> }) : null;
}

/**
 * The spells they could cast on someone now: known, the right one for it (a foe, a friend, themselves), in reach (a
 * touch: within reach of a blade) and in sight.
 */
export function castable(f: Fighter, t: Fighter, rules: Pick<FightRules, 'spells' | 'lineOf'>): string[] {
  return (f.spells ?? []).filter((id) => {
    const s = fightSpell(f, id, rules);
    if (!s) return false;
    const on = s.fight.on;
    if (on === 'self' ? t.id !== f.id : on === 'foe' ? t.side === f.side : t.side !== f.side) return false;
    if (t.id === f.id) return true;
    return dist(f, t) <= Math.max(ADJACENT, s.fight.reach) && (!rules.lineOf || rules.lineOf(f, t) !== null);
  });
}

/**
 * The pool for a cast and why: the aspect's skill, the flow where they stand (very weak −2D6 … extreme +3D6), −1D6 with
 * anything in their hands (the rules want both free, save a focus), pain and wounds as on any mystic roll. Null where
 * the flow is dead.
 */
export function castWhy(f: Fighter, spell: SpellBase, rules: Pick<FightRules, 'flowFor'>): PoolWhy | null {
  const flow = flowDice(rules.flowFor?.(f.id, spell.aspect) ?? 0);
  if (flow === null) return null;
  return poolWhy(f, spell.skill, [{ why: 'flow', n: flow }, { why: 'hands', n: f.weapon || f.shield ? -1 : 0 }], { kind: 'mystic' });
}

/**
 * One cast: the roll; failed, a dissipation on the caster; done, a foe may resist (a dodge, or a roll of their own,
 * against the cast's result), and then the spell does what it does: harm through the wound tables, a push, and the rest
 * (`applySpell`: stanching, rest, after-effects, a lasting condition).
 */
function castAt(fight: Fight, f: Fighter, t: Fighter, spell: SpellBase & { fight: PersonSpell }, rules: FightRules, rng: Rng, log: LogLine[]): void {
  const why = castWhy(f, spell, rules);
  if (!why) return;
  const roll = rollOpen(why.dice, rng, 'Cast');
  const ok = roll.total >= spell.difficulty;
  const base = { k: 'cast' as const, who: f.id, target: t.id, spell: spell.id, roll, rollWhy: why, difficulty: spell.difficulty, ok };
  if (!ok) {
    const level = rules.flowFor?.(f.id, spell.aspect) ?? 0;
    const d = rules.dissipation ? dissipate(level, pool(f, 'Harmonisera'), rules.dissipation, rng) : undefined;
    if (d?.row) {
      if (d.row.fatigue) tire(f, d.row.fatigue, 'magic');
      if (d.row.effects?.length) f.injuries = applyEffects(f.injuries, d.row.effects, rng).injuries;
    }
    log.push({ ...base, ...(d ? { dissipation: d } : {}), how: 'none', defend: null, hit: false, advantages: 0 });
    return;
  }
  // Everyone it catches: the one it was cast at, and with an area the others of its kind round them.
  for (const [i, c] of caughtBy(spell.fight, f, t, fight.fighters).entries()) castOn(fight, f, c, spell, roll, rules, rng, log, { ...base, target: c.id, ...(i ? { also: true as const } : {}) });
}

/** What a done cast does to one it catches: their resisting, then harm, a push, and the rest. */
function castOn(fight: Fight, f: Fighter, t: Fighter, spell: SpellBase & { fight: PersonSpell }, roll: Roll, rules: FightRules, rng: Rng, log: LogLine[], base: Pick<Extract<LogLine, { k: 'cast' }>, 'k' | 'who' | 'target' | 'spell' | 'roll' | 'rollWhy' | 'difficulty' | 'ok' | 'also'>): void {
  // A foe's only defence is what the spell allows: a dodge (outside their phase, +1 fatigue), or resisting it.
  const resist = spell.fight.on === 'foe' && canAct(t) ? spell.fight.resist : undefined;
  const dodge = resist === 'dodge' ? shotDefence({ ...t, shield: null }, 'dodge') : null;
  const dp = dodge ? { why: dodge.why, dice: dodge.dice } : resist ? (() => { const w = poolWhy(t, resist, [], resist.startsWith('attr:') ? { kind: 'attr', attr: resist.slice(5) } : { kind: 'other' }); return { why: w, dice: w.dice }; })() : null;
  const def = dp ? rollOpen(dp.dice, rng, dodge ? 'Defence' : 'Resist') : null;
  if (def && resist === 'dodge') tire(t, 1, 'outside');
  const hit = !def || roll.total >= def.total;
  const adv = hit ? advantages(roll.total - Math.max(spell.difficulty, def?.total ?? 0)) : 0;
  const line: Extract<LogLine, { k: 'cast' }> = { ...base, how: resist === 'dodge' && def ? 'dodge' : 'none', defend: def, ...(dp ? { defendWhy: dp.why } : {}), ...(resist && resist !== 'dodge' ? { resist } : {}), hit, advantages: adv };
  if (!hit) {
    log.push(line);
    return;
  }
  // Harm: the spell's dice, +1D6 for each advantage; worn armour as the type allows.
  const harm = spell.fight.does.find((e): e is Extract<SpellEffect, { k: 'harm' }> => e.k === 'harm');
  if (harm) {
    const dice = { n: harm.dice, mod: 0 }, extra = { n: adv, mod: 0 };
    const whereRoll = rollTable(10, rng, 'Where');
    const part = hitPart(whereRoll.total);
    const armour = armourAgainst(t, part, harm.type, 0);
    const result = rollHit({ type: harm.type, damage: dice, extra, part, armour, ...(harm.burn ? { burn: harm.burn } : {}), vitality: pool(t, 'attr:Livskraft'), victim: t.injuries }, rules.tables, rng);
    t.injuries = result.after;
    Object.assign(line, { part, result, type: harm.type, whereRoll, damage: { weapon: dice, tactic: 0, extra, armour } });
  }
  // A push: straight back from the caster (out of any sub-fight they were in).
  const push = spell.fight.does.find((e): e is Extract<SpellEffect, { k: 'push' }> => e.k === 'push');
  if (push && t.id !== f.id && !t.injuries.dead) {
    const d = Math.max(0.1, dist(f, t)), m = push.m + adv;
    t.x += ((t.x - f.x) / d) * m;
    t.z += ((t.z - f.z) / d) * m;
    for (const mel of fight.melees) mel.ids = mel.ids.filter((id) => id !== t.id);
    fight.melees = fight.melees.filter((mel) => new Set(mel.ids.map((id) => byId(fight, id)?.side)).size >= 2);
    line.pushed = { x: t.x, z: t.z };
  }
  const rest = spell.fight.does.filter((e) => e.k !== 'harm' && e.k !== 'push');
  if (rest.length && !t.injuries.dead) {
    const r = applySpell(t.injuries, rest, adv, rng);
    t.injuries = r.after;
    line.notes = r.notes;
  }
  log.push(line);
  if (t.injuries.dead) dropFrom(fight, t, [undefined], rng, log);
}

/** The mystic phase (the book's third, after the melee): everyone who chose to cast and can, quickest first. Returns who cast. */
function mysticPhase(fight: Fight, choices: Record<string, Choice>, busy: Set<string>, rules: FightRules, rng: Rng, log: LogLine[]): void {
  const casters = fight.fighters.filter((f) => canAct(f) && choices[f.id]?.cast && !busy.has(f.id));
  const quick = new Map(casters.length > 1 ? casters.map((f) => [f.id, reactionRoll(f, rng).total]) : []);
  casters.sort((a, b) => (quick.get(b.id) ?? 0) - (quick.get(a.id) ?? 0));
  for (const f of casters) {
    if (!canAct(f) || fight.winner !== null) continue;
    const c = choices[f.id].cast!;
    const t = byId(fight, c.target);
    const s = fightSpell(f, c.spell, rules);
    // (A friend may be down: stanching a dying friend is what it is for. A foe must still be up.)
    if (!t || !s || t.injuries.dead || t.gone || (t.side !== f.side && !canAct(t)) || !castable(f, t, rules).includes(c.spell)) continue;
    castAt(fight, f, t, s, rules, rng, log);
  }
}

/** Who attacks next round, after the defender's tactic and the result (p. 89). */
function swaps(defence: DefenceTactic, hit: boolean, margin: number): boolean {
  if (defence === 'counter') return true;
  if (defence === 'defensive') return !hit && -margin >= 10;
  return !hit;
}

/** The side that has won: the only one with anyone left who can act. */
function winnerOf(fight: Fight): number | null {
  const sides = new Set(fight.fighters.filter(canAct).map((f) => f.side));
  return sides.size === 1 ? [...sides][0] : sides.size === 0 ? -1 : null;
}

const byId = (fight: Fight, id: string): Fighter | undefined => fight.fighters.find((f) => f.id === id);

/**
 * Open a sub-fight between two who came into reach: both roll Reaktion (Reach X: +X D6), the higher's side attacks.
 */
function openMelee(fight: Fight, a: Fighter, b: Fighter, rng: Rng, focus?: string): { melee: Melee; rolls: Roll[] } {
  // Whoever won this round's upper hand already (the focus's, `seizeInitiative`) has it as blades cross: no roll.
  const won = (a.id === focus || b.id === focus) && a.side !== b.side ? [a, b].find((f) => f.side === fight.upper) : undefined;
  const rolls = won ? [] : [reactionRoll(a, rng), reactionRoll(b, rng)];
  const first = won ? (won === a ? 1 : -1) : higher(a, b, rolls[0], rolls[1], rng);
  const melee: Melee = { ids: [a.id, b.id], attacker: (first > 0 ? a : b).side, opened: fight.round };
  fight.melees.push(melee);
  return { melee, rolls };
}

/**
 * Who comes into reach of whom, after the moves (B8c, the rules pp. 90–91), in the order given (the side with the
 * upper hand first). A free fighter in reach of a foe already in a sub-fight joins it on their side's role, no roll,
 * if their side is the many there (or it is one against one) and fewer than four; if their side is the lone one there,
 * they draw that foe off into a new sub-fight of their own (Reaktion). In reach only of free foes, they open a new one
 * with the nearest (Reaktion). Returns the sub-fights opened or joined.
 */
function meetAll(fight: Fight, order: Fighter[], rng: Rng, log: LogLine[], focus?: string): Melee[] {
  const touched: Melee[] = [];
  for (const f of order) {
    if (!canAct(f) || meleeOf(fight, f.id)) continue;
    const near = fight.fighters.filter((o) => o.side !== f.side && canAct(o) && dist(f, o) <= ADJACENT).sort((a, b) => dist(f, a) - dist(f, b));
    if (!near.length) continue;
    let done = false;
    for (const o of near) {
      const m = meleeOf(fight, o.id);
      if (!m) continue;
      const mine = meleeSide(fight, m, f.side).length;
      const theirs = meleeSide(fight, m, o.side).length;
      if (theirs === 1 && mine < MAX_AGAINST) {
        m.ids.push(f.id);
        log.push({ k: 'join', who: f.id, foe: o.id });
        touched.push(m);
        done = true;
        break;
      }
      if (theirs >= 2) {
        m.ids = m.ids.filter((id) => id !== o.id);
        const { melee, rolls } = openMelee(fight, f, o, rng, focus);
        log.push({ k: 'split', who: f.id, foe: o.id, attacker: melee.attacker, rolls });
        touched.push(melee);
        done = true;
        break;
      }
    }
    if (done) continue;
    const o = near.find((x) => !meleeOf(fight, x.id));
    if (!o) continue;
    const { melee, rolls } = openMelee(fight, f, o, rng, focus);
    log.push({ k: 'open', attacker: melee.attacker, rolls, ids: [f.id, o.id] });
    touched.push(melee);
  }
  return touched;
}

/**
 * Play one round from everyone's choices (by fighter id). Side actions first (moving, picking up), then sub-fights open
 * or are joined where foes stand within reach, then the attackers' main actions in each (an attack against the
 * defenders' tactic, or a retreat), then the end of the phase for everyone (bleeding, the shock roll), and short effects
 * from before this phase wear off. Returns the new fight and the log. `pauseOnOpen`: stop the round when a sub-fight
 * opens or is joined with `focus` (default the first fighter, the hero) in it, so they can choose in their role.
 */
export function resolveRound(before: Fight, choices: Record<string, Choice>, rules: FightRules, rng: Rng, opts: { pauseOnOpen?: boolean; focus?: string } = {}): RoundResult {
  const fight: Fight = structuredClone(before);
  const log: LogLine[] = [];
  const shortBefore = new Map(fight.fighters.map((f) => [f.id, f.injuries.short.length]));
  // The second half of a round that paused when blades crossed: side actions and the opening are done.
  const resumed = !!fight.midRound;
  delete fight.midRound;
  if (!resumed) for (const f of fight.fighters) {
    f.drew = false;
    delete f.aim;
    delete f.ran;
  }
  // Who has used their main action on a side action already (a slow reload).
  const spent = new Set<string>();

  // Side actions (one each): pick up (also in a melee), draw, move (only when free). The side with the upper hand goes
  // first; free, two reaching for the same thing roll Reaktion for it (the book's order, rolled only when it matters).
  const order = fight.upper === undefined ? [...fight.fighters] : [...fight.fighters].sort((a, b) => Number(b.side === fight.upper) - Number(a.side === fight.upper));
  if (!resumed && fight.upper === undefined) {
    const reach = order.filter((f) => canAct(f) && choices[f.id]?.pickUp);
    for (const a of reach) for (const b of reach) {
      if (a.side >= b.side || choices[a.id].pickUp !== choices[b.id].pickUp) continue;
      const rolls = [reactionRoll(a, rng), reactionRoll(b, rng)];
      const [first, second] = higher(a, b, rolls[0], rolls[1], rng) > 0 ? [a, b] : [b, a];
      log.push({ k: 'race', item: choices[a.id].pickUp!, ids: [first.id, second.id], rolls: first === a ? rolls : [rolls[1], rolls[0]] });
      order.splice(order.indexOf(first), 1);
      order.splice(order.indexOf(second), 0, first);
    }
  }
  const moving: { f: Fighter; to: { x: number; z: number }; run: boolean }[] = [];
  for (const f of resumed ? [] : order) {
    if (!canAct(f)) continue;
    const c = choices[f.id] ?? {};
    if (c.pickUp) {
      const i = fight.ground.findIndex((g) => g.id === c.pickUp && dist(g, f) <= PICKUP_REACH);
      const item = fight.ground[i];
      if (item && canHold(f, item)) {
        fight.ground.splice(i, 1);
        Object.assign(f, holding(f, item));
        log.push({ k: 'pickUp', who: f.id, item: item.id });
      }
    } else if (c.draw) {
      const i = (f.belt ?? []).findIndex((b) => b.id === c.draw);
      const item = f.belt?.[i];
      // A bow or crossbow in hand is let fall to draw a weapon for close work (B8d: the archer's sidearm).
      if (item?.weapon && f.weapon && rangedOf(f) && !isThrown(weaponOf(f))) {
        const at = { x: f.x + 0.4, z: f.z + 0.2 };
        fight.ground.push({ ...f.weapon, ...at });
        log.push({ k: 'drop', who: f.id, item: f.weapon.id, at });
        f.weapon = null;
        f.loaded = false;
      }
      if (item && canHold(f, item)) {
        f.belt!.splice(i, 1);
        Object.assign(f, holding(f, item));
        log.push({ k: 'draw', who: f.id, item: item.id });
      }
    } else if (c.stow) {
      // Put away what is in a hand, on the belt or back (the director: hands full, nothing else could be drawn).
      const item = f[c.stow];
      if (item) {
        f[c.stow] = null;
        f.belt = [...(f.belt ?? []), item];
        log.push({ k: 'stow', who: f.id, item: item.id });
      }
    } else if (c.load) load(f, spent, rng, log);
    else if (c.aim && rangedOf(f) && !meleeOf(fight, f.id)) {
      f.aim = true;
      log.push({ k: 'aim', who: f.id });
    } else if (c.move && !meleeOf(fight, f.id)) moving.push({ f, to: c.move, run: !!c.move.run });
  }
  // The ranged phase (B8d), the book's first: those who shoot make their side action (a step) and shoot; then everyone
  // else moves, in the melee phase, so someone charging an archer is shot at on the way in.
  const shooting = moving.filter((m) => choices[m.f.id]?.shoot);
  if (shooting.length) moveAll(fight, shooting, rules, rng, log);
  const shot = resumed ? new Set<string>() : rangedPhase(fight, choices, spent, rules, rng, log);
  const walking = moving.filter((m) => !choices[m.f.id]?.shoot && canAct(m.f));
  if (walking.length) moveAll(fight, walking, rules, rng, log);

  // Sub-fights open, or are joined, where foes stand within reach.
  if (!resumed) {
    const focus = opts.focus ?? fight.fighters[0]?.id;
    const touched = meetAll(fight, order, rng, log, focus);
    const mine = touched.find((m) => m.ids.includes(focus));
    if (mine) fight.upper = mine.attacker;
    // Now each side knows its role: the page may stop here to let the player choose a tactic (the director: "my
    // first move, I cannot choose what type of strike"); the round goes on from here when called again.
    if (opts.pauseOnOpen && mine) {
      fight.midRound = true;
      return { fight, log };
    }
  }

  // A plea to yield (the director: a way to give up): the pleader's main action. Granted, they are out of the fight,
  // their weapons laid down, and no blow falls on them; refused, a defender still defends, an attacker has lost their blow.
  for (const f of fight.fighters) {
    const p = choices[f.id]?.plead;
    if (!p || !canAct(f) || fight.winner !== null) continue;
    const roll = rollTest(p.dice, p.difficulty, rng, 'Plea');
    log.push({ k: 'plead', who: f.id, roll, granted: !!roll.success });
    const foe = meleeFoes(fight, f)[0] ?? nearestFoe(fight, f);
    if (roll.success && foe) yieldTo(fight, f, foe.side, rng, log);
  }
  // Making the foe yield: the same, the other way round.
  for (const f of fight.fighters) {
    const p = choices[f.id]?.demand;
    if (!p || !canAct(f) || fight.winner !== null) continue;
    const roll = rollTest(p.dice, p.difficulty, rng, 'Demand');
    const foe = meleeFoes(fight, f)[0] ?? nearestFoe(fight, f);
    log.push({ k: 'demand', who: f.id, target: foe?.id ?? '', roll, granted: !!roll.success });
    if (roll.success && foe) yieldTo(fight, foe, f.side, rng, log);
  }

  // The mercy stroke (p. 101): someone knocked out can't defend, and it is given to kill (reading: it does).
  const busy = new Set<string>();
  for (const a of fight.fighters) {
    const c = choices[a.id] ?? {};
    if (!canAct(a) || !c.mercy) continue;
    busy.add(a.id);
    const v = byId(fight, c.mercy);
    if (v && !v.injuries.dead && (v.injuries.out || v.injuries.dying) && dist(a, v) <= ADJACENT + 0.5) {
      v.injuries = { ...v.injuries, dead: true };
      log.push({ k: 'mercy', who: a.id, target: v.id });
    }
  }

  // The main action in each sub-fight: its attackers strike (or retreat).
  const next = new Map<Melee, { side: number; why?: 'counter' | 'held' | 'careful' | 'turn' }>();
  for (const m of [...fight.melees]) {
    if (fight.winner !== null && fight.spared) break;
    const attackers = meleeSide(fight, m, m.attacker).filter((a) => !busy.has(a.id) && !shot.has(a.id) && !spent.has(a.id) && !choices[a.id]?.plead && !choices[a.id]?.demand && !choices[a.id]?.cast && !choices[a.id]?.tend);
    const defenders = m.ids.map((id) => byId(fight, id)!).filter((d) => d && d.side !== m.attacker && canAct(d));
    if (!attackers.length || !defenders.length) continue;
    // Breaking off (not in the round it opened, not while down): step back out of the sub-fight.
    const striking: Fighter[] = [];
    for (const a of attackers) {
      const c = choices[a.id] ?? {};
      if (c.retreat && m.opened !== fight.round && !a.injuries.short.includes('fall') && !grounded(a.injuries)) {
        const d = defenders.slice().sort((x, y) => dist(a, x) - dist(a, y))[0];
        const away = dist(a, d) || 1;
        a.x += ((a.x - d.x) / away) * WALK;
        a.z += ((a.z - d.z) / away) * WALK;
        m.ids = m.ids.filter((id) => id !== a.id);
        log.push({ k: 'retreat', who: a.id, to: { x: a.x, z: a.z } });
      } else striking.push(a);
    }
    if (!striking.length) continue;
    const atkUp = outnumbers(fight, m, m.attacker);
    const defUp = outnumbers(fight, m, defenders[0].side);
    const tacticOf = (a: Fighter, foes: number): AttackTactic => {
      const t = choices[a.id]?.attack;
      return t && attackTactics(a, foes).includes(t) ? t : 'standard';
    };
    const defTactic = (d: Fighter): DefenceTactic => choices[d.id]?.defend ?? 'standard';
    const defFatigue = (d: Fighter) => {
      const t = defTactic(d);
      if (t !== 'standard' && canAct(d)) tire(d, tacticFatigue(null, t, weaponOf(d)), t === 'defensive' ? 'careful' : 'counter');
    };
    const swapWhy = (t: DefenceTactic) => (t === 'counter' ? 'counter' : t === 'defensive' ? 'careful' : 'held');

    if (striking.length === 1 && defenders.length >= 2) {
      // Alone against several: strike one of them (the others don't roll; the many strike back next round), or all of
      // them with the group attack (one roll against each defence; any that holds turns the roles).
      const a = striking[0], c = choices[a.id] ?? {};
      const tactic = tacticOf(a, defenders.length);
      if (tactic === 'group') {
        let atk: { roll: Roll; why: PoolWhy } | undefined;
        let turned: DefenceTactic | null = null;
        for (const d of defenders) {
          const r = strike(fight, a, d, tactic, defTactic(d), rules, rng, log, { defendWith: choices[d.id]?.defendWith, strikeWith: c.strikeWith, atk, defUp });
          atk = r.atk;
          defFatigue(d);
          if (swaps(defTactic(d), r.hit, r.margin)) turned ??= defTactic(d);
        }
        if (turned) next.set(m, { side: defenders[0].side, why: swapWhy(turned) });
      } else {
        const d = defenders.find((x) => x.id === c.target) ?? defenders.slice().sort((x, y) => dist(a, x) - dist(a, y))[0];
        strike(fight, a, d, tactic, defTactic(d), rules, rng, log, { defendWith: choices[d.id]?.defendWith, strikeWith: c.strikeWith, defUp });
        defFatigue(d);
        next.set(m, { side: d.side, why: 'turn' });
      }
      if (tactic !== 'standard') tire(a, tacticFatigue(tactic, null, weaponOf(a)), tactic);
    } else {
      // One against one, or several against one: one defence roll holds against every blow; the highest attack
      // decides whether the roles turn.
      const d = defenders[0];
      const dT: DefenceTactic = canAct(d) ? defTactic(d) : 'standard';
      let def: Rolled | undefined;
      let best: { hit: boolean; margin: number } | null = null;
      for (const a of striking) {
        if (!canAct(d)) break;
        const c = choices[a.id] ?? {};
        const tactic = tacticOf(a, 1);
        const r = strike(fight, a, d, tactic, dT, rules, rng, log, { defendWith: choices[d.id]?.defendWith, strikeWith: c.strikeWith, atkUp, def });
        def = r.def;
        if (!best || r.margin > best.margin) best = { hit: r.hit, margin: r.margin };
        if (tactic !== 'standard') tire(a, tacticFatigue(tactic, null, weaponOf(a)), tactic);
      }
      if (canAct(d) && best) {
        defFatigue(d);
        if (swaps(dT, best.hit, best.margin)) next.set(m, { side: d.side, why: swapWhy(dT) });
        else if (dT === 'defensive' && !best.hit) log.push({ k: 'kept', who: d.id, by: -best.margin });
      }
    }
  }

  // The mystic phase (plan B9): spells cast as the main action, after the blows.
  if (fight.winner === null) mysticPhase(fight, choices, new Set([...busy, ...shot, ...spent, ...fight.fighters.filter((f) => choices[f.id]?.plead || choices[f.id]?.demand).map((f) => f.id)]), rules, rng, log);

  // Tending the hurt (the end phase's aid): those who chose it and are beside whom they tend.
  for (const f of fight.fighters) {
    const id = choices[f.id]?.tend;
    if (!id || !canAct(f) || busy.has(f.id) || shot.has(f.id) || spent.has(f.id) || meleeOf(fight, f.id)) continue;
    const v = byId(fight, id);
    if (!v || v.gone || dist(f, v) > ADJACENT + 0.5) continue;
    const why = poolWhy(f, 'Läkekonst', [], { kind: 'other' });
    const r = tendWounds(v.injuries, why.dice, rng);
    v.injuries = r.after;
    log.push({ k: 'tend', who: f.id, target: v.id, roll: r.roll, rollWhy: why, did: r.did });
  }

  // The end of the phase: fire and bleeding, the shock roll; short effects from before this phase wear off.
  for (const f of fight.fighters) {
    if (f.injuries.dead || f.gone) continue;
    const end = endOfPhase(f.injuries, pool(f, 'attr:Livskraft'), rng);
    const short = end.injuries.short.slice(shortBefore.get(f.id) ?? 0);
    // (Lasting conditions run down by a round's seconds.)
    f.injuries = tickLasting({ ...end.injuries, short, blinded: false }, ROUND_SECONDS);
    if (end.rolls.length || end.notes.length) log.push({ k: 'end', who: f.id, end });
    // Knocked down (p. 112): down, −1D6 and no moving until the end of their next active phase; then they are up.
    if (end.injuries.short.includes('fall') && !short.includes('fall') && canAct(f)) log.push({ k: 'rise', who: f.id });
  }

  // The sub-fights go on (with those still able and in reach of a foe in them), or end; roles for the next round.
  for (const m of [...fight.melees]) {
    let ids = m.ids.filter((id) => { const f = byId(fight, id); return !!f && canAct(f); });
    ids = ids.filter((id) => { const f = byId(fight, id)!; return ids.some((o) => { const g = byId(fight, o)!; return g.side !== f.side && dist(f, g) <= ADJACENT + 0.5; }); });
    m.ids = ids;
    if (new Set(ids.map((id) => byId(fight, id)!.side)).size < 2) {
      fight.melees.splice(fight.melees.indexOf(m), 1);
      continue;
    }
    const n = next.get(m);
    if (n && n.side !== m.attacker) {
      m.attacker = n.side;
      log.push({ k: 'roles', attacker: n.side, ...(n.why ? { why: n.why } : {}), ids: [...m.ids] });
    }
  }
  delete fight.upper;
  const w = winnerOf(fight);
  if (w !== null && fight.winner === null) {
    fight.winner = w;
    log.push({ k: 'over', winner: w });
  }
  fight.round += 1;
  return { fight, log };
}

/** Is the fight still to be fought (two sides that can act)? Mercy strokes may still follow once it is won. */
export const fightOn = (f: Fight): boolean => f.winner === null;

/** Who the fighter would be fighting in melee this round, and in which role. */
export function roleOf(fight: Fight, id: string): 'attacker' | 'defender' | 'free' {
  const f = fight.fighters.find((x) => x.id === id);
  const m = meleeOf(fight, id);
  if (!f || !m || !canAct(f)) return 'free';
  return m.attacker === f.side ? 'attacker' : 'defender';
}

/** Metres between two fighters. */
export const between = (fight: Fight, a: string, b: string): number => {
  const fa = fight.fighters.find((f) => f.id === a), fb = fight.fighters.find((f) => f.id === b);
  return fa && fb ? dist(fa, fb) : Infinity;
};

// ── Yielding (how someone nobody steers chooses is `core/fightmind.ts`) ─────────────────────────────────────────

/** The skills a plea to yield is rolled with: the best of them. */
export const PLEA_SKILLS = ['Argumentera', 'Charm'];

/**
 * How much worse off the foe is than you, in difficulty: 4 for each point they are more `beaten` (fatigue against
 * their shock roll, wounds, broken bones, on the ground, empty-handed), never below 0. A winded, hurt foe is glad to
 * stop (the director: asking to yield should feel their injuries).
 */
function worseOff(me: Fighter, foe: Fighter): number {
  return Math.max(0, Math.round(4 * (beaten(foe) - beaten(me))));
}

/**
 * How hard a foe is to talk into letting you yield (the director: "an alternative to try to give up"): their style's
 * `spare`, easier the worse off they are than you (`worseOff`), never under 6; and 6 harder for each time you have
 * yielded to them before (the director: pick up another weapon after yielding, and they won't forgive you so easily).
 */
export function pleaDifficulty(fight: Fight, pleader: string, style: { spare: number }, yieldedBefore = 0): number {
  const me = fight.fighters.find((f) => f.id === pleader);
  const foe = me ? nearestFoe(fight, me) : null;
  if (!me || !foe) return style.spare + 6 * yieldedBefore;
  return Math.max(6, style.spare - worseOff(me, foe)) + 6 * yieldedBefore;
}

/** How much harder making someone yield is than letting yourself yield: they must give up, not just let you go. */
export const DEMAND_EXTRA = 4;

/**
 * How hard a foe is to force into yielding (the director: so you can win without killing): their style's `spare` and
 * `DEMAND_EXTRA`, easier the worse off they are than you, never under 6.
 */
export function demandDifficulty(fight: Fight, demander: string, style: { spare: number }): number {
  const me = fight.fighters.find((f) => f.id === demander);
  const foe = me ? nearestFoe(fight, me) : null;
  if (!me || !foe) return style.spare + DEMAND_EXTRA;
  return Math.max(6, style.spare + DEMAND_EXTRA - worseOff(me, foe));
}

/**
 * Yielding: the one who yielded is out of the fight and lays down what they hold (the director: giving up is no cheap
 * way out of a bad spot); it lies on the ground for the winner. With nobody else left on their side the fight is over
 * and `winner` has won (in a battle the others fight on, B8c).
 */
function yieldTo(fight: Fight, f: Fighter, winner: number, rng: Rng, log: LogLine[]): void {
  f.yielded = true;
  fight.spared = f.id;
  for (const m of fight.melees) m.ids = m.ids.filter((id) => id !== f.id);
  fight.melees = fight.melees.filter((m) => new Set(m.ids.map((id) => byId(fight, id)?.side)).size >= 2);
  delete fight.offer;
  for (const slot of ['weapon', 'shield'] as const) {
    const item = f[slot];
    if (!item) continue;
    const at = dropSpot(f, rng);
    fight.ground.push({ ...item, ...at });
    f[slot] = null;
    log.push({ k: 'drop', who: f.id, item: item.id, at });
  }
  const w = winnerOf(fight) ?? null;
  if (w !== null && fight.winner === null) {
    fight.winner = w === -1 ? winner : w;
    log.push({ k: 'over', winner: fight.winner });
  }
}

/**
 * How badly off someone is, about 0 (fresh) to 3 (wrecked): their fatigue against the shock roll, a quarter for each
 * wound, a half for each broken bone and for being on the ground, a quarter for empty hands.
 */
export function beaten(f: Fighter): number {
  const i = f.injuries;
  const wounds = Object.values(i.wounds).reduce((s, n) => s + (n ?? 0), 0);
  return totalFatigue(i) / Math.max(1, poolMean(pool(f, 'attr:Livskraft'))) + 0.25 * wounds + 0.5 * i.broken.length + (grounded(i) ? 0.5 : 0) + (f.weapon ? 0 : 0.25);
}

/** Accept an offer to yield: the one who offered lays down their weapon, and the fight is over. */
export function acceptYield(before: Fight, id: string, rng: Rng): RoundResult {
  const fight = structuredClone(before);
  const log: LogLine[] = [];
  const f = fight.fighters.find((x) => x.id === id);
  const other = f ? nearestFoe(fight, f) : null;
  if (f && other) yieldTo(fight, f, other.side, rng, log);
  return { fight, log };
}

/** Refuse it: the fight goes on, and they don't ask again until worse off. */
export function refuseYield(before: Fight, id: string): Fight {
  const fight = structuredClone(before);
  const f = fight.fighters.find((x) => x.id === id);
  delete fight.offer;
  if (f) fight.refused = { ...fight.refused, [id]: beaten(f) };
  return fight;
}

// ── Building a fighter ──────────────────────────────────────────────────────────────────────────────────────────

/** Dice off dodging for the load of armour worn (the load scale: 17–24 −1D6, 25+ −2D6, 49+ −3D6). */
export const loadDiceOf = (load: number): number => (load >= 49 ? 3 : load >= 25 ? 2 : load >= 17 ? 1 : 0);
