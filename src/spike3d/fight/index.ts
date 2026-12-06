import { FIGHT_MINDS, FIGHT_ORDERS, styleFor } from '../../content/combat';
import { magicRules } from './magic';
import { THINGS } from '../../content/things';
import { WOUND_TABLES } from '../../content/wounds';
import type { Dice } from '../../core/chargen/tables';
import {
  type Choice, type Fight, type Fighter, type FightRules, PICKUP_REACH, acceptYield, between, canAct, meleeFoes, nearestFoe, refuseYield, resolveRound, roleOf, seizeInitiative, startFight, swapSides, withoutFighter,
} from '../../core/combat';
import type { BattleHandover } from '../battle';
import { windStrength } from '../../core/ranged';
import type { Roll } from '../../core/dice';
import { LOOK_BONUS } from '../../core/world3d/perceive';
import type { Injuries } from '../../core/damage';
import { DIFFICULTY_RULES } from '../../core/difficulty';
import { chooseFor, wantsToYield, withOrder, type Style } from '../../core/fightmind';
import type { Hero } from '../../core/hero';
import { Rng } from '../../core/rng';
import { thingName } from '../../core/world3d/actions';
import type { SpikeWorld } from '../../engine3d/world';
import { t } from '../../i18n';
import { loadSettings } from '../../ui/settings';
import type { ConditionSheet } from '../condition';
import { card, moves } from './columns';
import { type FightCtx, type FightEls, type FightState, foeOf, meOf, within } from './ctx';
import { groundNear, heroFighter, personFighter } from './fighters';
import { foeStyle } from './others';
import { aimView, intentBubble, layout, makeTabs, makeTimer, trackBubble } from './picking';
import { makePlayback } from './show';

/**
 * A fight on the page (plan B8a): the hero against someone of the map, played in rounds by the rules
 * (`core/combat.ts`). The world stops; each round the hero makes their choice, the other side chooses by their
 * fighting style (`content/combat/styles/`), the round is resolved and shown (`./show.ts`), and the world plays it
 * out. To the death (Q46). When one side is left, OK ends the fight; fatigue then comes back with time (Q49).
 *
 * The parts (design `director/design/fight-feel.md`): `columns.ts` the cards and the moves, `others.ts` the moves
 * besides a blow or a defence, `picking.ts` the layout, the foe's bubble and the pick timer, `show.ts` a round played
 * out, `fighters.ts` the fighters built from the world, `words.ts` the words, `ctx.ts` what they share. This file
 * runs the rounds.
 */

/** Packed earth: the ground's difficulty to run on (a map's ground per spot comes later). */
const GROUND = 6;

export interface FightUI {
  /** Start a fight with someone of the map. */
  start(foe: string): void;
  readonly on: boolean;
  /** At load: if the hero died, say so. */
  check(): void;
  /** A tap on the world during the fight: a thing (its id) and/or the ground there. Plans the round's move. */
  tap(thing: string | null, ground: { x: number; z: number } | null): void;
  /** The hero noticed something lying about during the fight (`SpikeWorld.onNotice`): the log says it. */
  noticed(id: string, roll: Roll | null): void;
  /** The hero joins a battle on this side (B8e; from the battle panel): the fight page plays it from now on. */
  join(h: BattleHandover, side: number): void;
  /** In a battle: face this foe (a tap on them). */
  focus(id: string): void;
  /** Where a battle goes when the hero gets away from it and it goes on (set by the page). */
  onLeave: (h: BattleHandover) => void;
}

/** How the page frames a fight (`main.ts`): its zoom. */
export interface FightView {
  /** A fight starts (true) or ends (false): the old zoom is kept, and given back after. */
  on(on: boolean): void;
  /**
   * Zoom to keep both fighters in the part of the screen the panel leaves free (the director: close in, but always
   * both in view): `span` metres side to side must fit `width` × `height` CSS pixels.
   */
  fit(span: number, width: number, height: number): void;
}

export function makeFight(world: () => SpikeWorld, hero: Hero, notify: (text: string) => void, save: () => void, newGame: () => void, condition: ConditionSheet, view: FightView = { on: () => {}, fit: () => {} }): FightUI {
  const onView = view.on;
  const root = document.getElementById('fight')!;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const el: FightEls = {
    root, head: q('.head'), usCol: q('.us'), themCol: q('.them'), usCard: q('.us .card'), themCard: q('.them .card'),
    usMoves: q('.us .moves'), themMoves: q('.them .moves'), mid: q('.mid'), tabs: q('.tabs'), pane: q('.pane'), log: q('.log'),
    intent: q<HTMLButtonElement>('.intent-icon'), back: document.getElementById('fight-back') as HTMLButtonElement,
  };
  el.usMoves.classList.add('mine');
  // A tap on the foe's bubble unfolds their whole column under their card (a phone); again folds it.
  el.intent.addEventListener('click', () => root.classList.toggle('show-foe'));
  el.themMoves.addEventListener('click', () => root.classList.remove('show-foe'));
  el.back.addEventListener('click', () => world().fights.faceFight());

  /** The round line's words (⚔ Back to fight sits beside them on a phone). */
  const headText = document.createElement('span');
  headText.className = 'txt';
  el.head.appendChild(headText);
  const s: FightState = { fight: null, foeId: '', busy: false, pending: null, plan: null, roleWhy: 'quicker', seen: {}, armed: null, avail: new Map(), lastMove: null, timer: null, side: null, strike: null, open: null, battle: null, actor: 'hero' };
  const names = new Map<string, string>();
  const nameOf = (id: string) => names.get(id) ?? id;
  /** `?taps=2` or `?taps=1` forces two taps to act, or one (for testing on a computer). */
  const taps = new URLSearchParams(location.search).get('taps');
  const ctx: FightCtx = {
    s, el, world, hero, condition,
    rng: Rng.fromSeed(`fight:${Date.now()}`),
    level: () => DIFFICULTY_RULES[loadSettings().difficulty],
    fast: () => loadSettings().fight === 'fast',
    twoTaps: () => (taps ? taps === '2' : matchMedia('(pointer: coarse)').matches),
    nameOf,
    Name: (id) => { const n = nameOf(id); return n.charAt(0).toUpperCase() + n.slice(1); },
    kindName: (id) => {
      const k = world().gear.thingKind(id);
      return k && THINGS.has(k) ? thingName(THINGS.get(k)) : t('fight.aweapon', 'weapon');
    },
    vitalityOf: (f: Fighter): Dice => f.pools['attr:Livskraft'] ?? { n: 2, mod: 0 },
    // What stands between two people for a shot comes from the world (B8d): trunks and walls stop it, low things cover.
    rules: { tables: WOUND_TABLES, ground: GROUND, lineOf: (a, b) => world().sight.shotLine(a, b), ...magicRules(world) },
    log: (text, kind) => playback.log(text, kind),
    refresh: () => refresh(),
    play: (mine) => play(mine),
    fitView: (span, w, h) => view.fit(span, w, h),
  };
  const rules: FightRules = ctx.rules;
  const playback = makePlayback(ctx);
  const tabs = makeTabs(ctx);
  const timer = makeTimer(ctx);

  window.addEventListener('resize', () => { layout(ctx); aimView(ctx); });
  el.usCard.addEventListener('click', () => { if (s.fight) condition.open(meOf(ctx).injuries, ctx.vitalityOf(meOf(ctx)), s.actor === 'hero' ? undefined : nameOf(s.actor), s.seen[s.actor]); });
  el.themCard.addEventListener('click', () => {
    // Down or dead once it's over: look them over (a Medicine roll where the difficulty hides it; exact if it goes well).
    const foe = s.fight ? foeOf(ctx) : undefined;
    if (foe && s.fight!.winner !== null && (foe.injuries.dead || foe.injuries.out)) return void condition.examine(s.foeId, s.seen[s.foeId]);
    // (On normal and hard in words, as the card: what holds them back and why, without the numbers.)
    if (s.fight && foeOf(ctx)) condition.open(foeOf(ctx).injuries, ctx.vitalityOf(foeOf(ctx)), nameOf(s.foeId), s.seen[s.foeId]);
  });

  /** A tap on the world: plan to go there (free), or to the weapon tapped; in reach of a foe, only breaking off moves you. */
  function tap(thing: string | null, ground: { x: number; z: number } | null): void {
    const fight = s.fight;
    if (!fight || s.busy || fight.winner !== null) return;
    world().recentre();
    const item = thing ? fight.ground.find((g) => g.id === thing) : undefined;
    if (roleOf(fight, s.actor) !== 'free' && !(item && within(ctx, item, PICKUP_REACH))) {
      ctx.log(t('fight.noroam', 'In reach of {who} you can’t walk off: break off (retreat) first.', { who: nameOf(s.foeId) }), 'info');
      return;
    }
    // (A weapon tapped is one you have found yourself: noticed from now on. In reach, its list opens; else the moves.)
    if (item) world().senses.notice(item.id);
    const inReach = !!item && within(ctx, item, PICKUP_REACH);
    s.plan = inReach ? null : item ? { x: item.x, z: item.z, item: item.id } : ground ? { ...ground } : null;
    s.open = inReach ? 'pickUp' : s.plan ? 'move' : s.open;
    if (s.open) tabs.show('side');
    world().markSpot(s.plan);
    refresh();
  }

  function refresh(): void {
    const fight = s.fight;
    if (!fight) return;
    s.avail = new Map();
    const me = meOf(ctx), foe = foeOf(ctx);
    const role = roleOf(fight, s.actor);
    const d = foe ? between(fight, s.actor, s.foeId) : 0;
    const head = t('fight.head', 'Round {r} · {d} m · {role}', {
      r: fight.round, d: d.toFixed(1),
      role: fight.winner !== null ? t('fight.over', 'over') : role === 'attacker' ? t('fight.attacking', 'you attack') : role === 'defender' ? t('fight.defending', 'you defend') : t('fight.free', 'not in reach'),
    });
    // (Steering an ally: their name leads the line, and the panel is marked.)
    headText.textContent = s.actor === 'hero' ? head : `${ctx.Name(s.actor)}: ${head}`;
    root.classList.toggle('steering', s.actor !== 'hero');
    layout(ctx);
    card(ctx, el.usCard, me, s.actor === 'hero' ? t('fight.You', 'You') : ctx.Name(s.actor), true);
    card(ctx, el.themCard, foe, ctx.Name(s.foeId), false);
    moves(ctx, el.usMoves, me, foe, true, { newGame, end, accept });
    moves(ctx, el.themMoves, foe, me, false);
    tabs.draw();
    intentBubble(ctx);
    // What you have noticed lying about, ringed in red (the director: weapons on the ground are hard to see).
    world().senses.markSpotted(fight.ground.filter((g) => world().senses.hasNoticed(g.id)));
    el.log.scrollTop = el.log.scrollHeight;
    timer.draw();
    aimView(ctx);
  }

  /**
   * The start of a round (or of its second half, once blades crossed): who has the upper hand (the attacker in a
   * melee; free, nobody: both choose blind). With it, the hero sees what the foe means to do before choosing; without
   * it, the foe will choose knowing the hero's choice (the director: declared in reverse order).
   */
  async function beginRound(): Promise<void> {
    if (!s.fight) return;
    s.pending = null;
    if (s.fight.winner === null && canAct(s.fight.fighters[0])) {
      s.busy = true;
      const r = seizeInitiative(s.fight);
      s.fight = r.fight;
      await playback.show(r.log, world());
      if (s.fight.upper === 0) s.pending = chooseFor(s.fight, s.foeId, foeStyle(ctx), FIGHT_MINDS, ctx.rng, undefined, rules);
      s.busy = false;
    }
    refresh();
  }

  /** The picks made this round (the hero's, then each ally steered, B8f), and the last round's (for its second half). */
  let picks: Record<string, Choice> = {};
  let lastPicks: Record<string, Choice> = {};
  /** The hero's own focus and look-round while the panel steers an ally. */
  let heroFocus = '';
  let heroLook = false;
  /** Each steered ally's foe in focus, kept from round to round. */
  const focusOf = new Map<string, string>();

  /** The next ally you steer who has yet to pick this round (in the second half, only those whose blades crossed). */
  function nextToSteer(): string | null {
    const fight = s.fight;
    if (!fight || !s.battle || fight.winner !== null) return null;
    for (const f of fight.fighters) {
      if (f.id === 'hero' || f.side !== 0 || picks[f.id] || !canAct(f) || s.battle.command.get(f.id)?.mode !== 'steer') continue;
      if (fight.midRound && roleOf(fight, f.id) === 'free') continue;
      return f.id;
    }
    return null;
  }

  /** The panel acts for this ally now: their cards, their moves, their foe. */
  function steer(id: string): void {
    const fight = s.fight!;
    const f = fight.fighters.find((x) => x.id === id)!;
    const kept = fight.fighters.find((x) => x.id === focusOf.get(id));
    const foe = meleeFoes(fight, f)[0] ?? (kept && canAct(kept) ? kept : nearestFoe(fight, f));
    s.actor = id;
    s.foeId = foe?.id ?? '';
    s.pending = null;
    s.lastMove = null;
    tabs.reset();
    refresh();
  }

  /**
   * A pick for whoever the panel acts for. The hero picks first, then each ally you steer; once everyone has, the round
   * is played.
   */
  async function play(mine: Choice): Promise<void> {
    if (!s.fight || s.busy) return;
    if (s.actor === 'hero') { heroLook = !!s.side?.look; heroFocus = s.foeId; }
    else focusOf.set(s.actor, s.foeId);
    picks[s.actor] = mine;
    s.side = null;
    s.open = null;
    s.plan = null;
    s.armed = null;
    world().markSpot(null);
    const next = nextToSteer();
    if (next) return steer(next);
    if (s.actor !== 'hero') { s.actor = 'hero'; s.foeId = heroFocus; }
    await runRound();
  }

  /** What an ally does who isn't steered: their own style, or a standing order on top of it (B8f). */
  function allyChoice(f: Fighter, style: Style): Choice {
    const fight = s.fight!;
    const cmd = s.battle?.command.get(f.id);
    if (f.side !== 0 || !cmd || cmd.mode !== 'orders') return chooseFor(fight, f.id, style, FIGHT_MINDS, ctx.rng, undefined, rules);
    const me = fight.fighters[0];
    const leader = canAct(me) ? { x: me.x, z: me.z } : undefined;
    return chooseFor(fight, f.id, withOrder(style, FIGHT_ORDERS[cmd.order]), FIGHT_MINDS, ctx.rng, undefined, rules, { target: heroFocus || s.foeId, ...(leader ? { leader } : {}) });
  }

  /** Play one round: everyone's picks, the others' by their style; then show it and let the world play it out. */
  async function runRound(): Promise<void> {
    if (!s.fight || s.busy) return;
    const mine = picks.hero ?? {};
    s.busy = true;
    s.roleWhy = 'kept';
    s.armed = null;
    root.classList.remove('show-foe');
    refresh();
    const w = world();
    // Where they stand now (the world walked them), as the rules start the round from.
    for (const f of s.fight.fighters) {
      const at = w.fights.fighterAt(f.id);
      if (at) { f.x = at.x; f.z = at.z; }
    }
    // The side action was looking round: an Alertness roll with 1D6 more for what lies about, before anything moves.
    if (heroLook) await lookAbout(LOOK_BONUS);
    heroLook = false;
    const style = foeStyle(ctx);
    // Choosing anything but accepting their offer to yield refuses it: they fight on.
    if (s.fight.offer) s.fight = refuseYield(s.fight, s.fight.offer);
    // With the upper hand they declared already (`pending`); without it, they choose knowing yours.
    const theirs = s.pending ?? chooseFor(s.fight, s.foeId, style, FIGHT_MINDS, ctx.rng, s.fight.upper !== undefined && s.fight.upper !== 0 ? mine : undefined, rules);
    s.pending = null;
    w.recentre();
    // In a battle, everyone else chooses by their own style (B8e), or by your orders, or as you steered them (B8f).
    const choices: Record<string, Choice> = { hero: mine, [s.foeId]: theirs };
    if (s.battle) {
      rules.wind = windStrength(w.weather.windForce);
      for (const f of s.fight.fighters) {
        if (f.id === 'hero' || f.id === s.foeId || !canAct(f)) continue;
        if (picks[f.id]) { choices[f.id] = picks[f.id]; continue; }
        if (s.fight.midRound && lastPicks[f.id]) { choices[f.id] = lastPicks[f.id]; continue; }
        const st = s.battle.styles.get(f.id);
        if (st) choices[f.id] = allyChoice(f, st);
      }
    }
    lastPicks = picks;
    picks = {};
    // (The round stops when blades cross, so both choose a tactic in their roles: `midRound`.)
    const r = resolveRound(s.fight, choices, rules, ctx.rng, { pauseOnOpen: true });
    s.fight = r.fight;
    await playback.show(r.log, w);
    for (const f of s.fight.fighters) w.fights.setInjuries(f.id, f.injuries);
    save();
    s.busy = false;
    if (s.fight.midRound) {
      ctx.log(roleOf(s.fight, 'hero') === 'attacker'
        ? t('fight.choose.attack', 'You are the attacker: choose how to strike.')
        : t('fight.choose.defend', 'You are the defender: choose how to defend.'), 'info');
    }
    // Beaten badly enough, they offer to yield (the director: "some type of plead cutoff").
    if (s.battle) battleYields(); else offerYield(style);
    if (s.battle && !s.fight.midRound) { refocus(); joinLate(); }
    const me = s.fight.fighters[0];
    if (s.fight.winner !== null && s.fight.winner !== 0 && me.injuries.out && !me.injuries.dead) {
      // They won and you are down: they finish it if their style does, else they leave you be.
      const next = chooseFor(s.fight, s.foeId, style, FIGHT_MINDS, ctx.rng, undefined, rules);
      if (next.mercy || next.move) { picks = { hero: {} }; return runRound(); }
      ctx.log(t('fight.spared', '{name} leaves you lying there.', { name: ctx.Name(s.foeId) }), 'bad');
    }
    if (me.injuries.dead) ctx.log(t('fight.youdie', 'You are dead.'), 'bad');
    await beginRound();
  }

  /**
   * In a battle (B8e): anyone beaten enough asks to yield. If it's you they face, you may accept it (the Other group);
   * else the one they face answers by their style, as in a battle you watch.
   */
  function battleYields(): void {
    const fight = s.fight;
    if (!fight || !s.battle || fight.winner !== null) return;
    for (const f of fight.fighters) {
      const st = f.id === s.foeId ? foeStyle(ctx) : s.battle.styles.get(f.id);
      if (f.id === 'hero' || !st || !canAct(f) || s.fight!.winner !== null || !wantsToYield(s.fight!, f.id, st, FIGHT_MINDS, ctx.rng)) continue;
      const foe = meleeFoes(s.fight!, f)[0] ?? nearestFoe(s.fight!, f);
      if (!foe) continue;
      if (foe.id === 'hero') {
        if (s.fight!.offer) continue;
        s.fight = { ...s.fight!, offer: f.id };
        ctx.log(t('fight.offers', '{who} lowers their weapon and asks to yield.', { who: ctx.Name(f.id) }), 'good');
      } else if (s.battle.styles.get(foe.id)?.spares ?? true) {
        const r = acceptYield(s.fight!, f.id, ctx.rng);
        s.fight = r.fight;
        for (const l of r.log) if (l.k === 'drop') world().gear.dropAt(l.who, l.item, l.at.x, l.at.z);
        ctx.log(t('battle.yields', '{who} throws down their weapon and yields; {foe} lets them.', { who: ctx.Name(f.id), foe: ctx.Name(foe.id) }), 'info');
        for (const l of r.log) if (l.k === 'over') ctx.log(l.winner === 0 ? t('fight.won', 'You have won.') : t('fight.lost', 'You are beaten.'), l.winner === 0 ? 'good' : 'bad');
      } else {
        s.fight = refuseYield({ ...s.fight!, offer: f.id }, f.id);
        ctx.log(t('battle.refused', '{who} asks to yield; {foe} fights on.', { who: ctx.Name(f.id), foe: ctx.Name(foe.id) }), 'info');
      }
    }
  }

  /**
   * In a battle: the foe in focus is the one you are fighting; free, the one you picked while they still stand, else
   * the nearest. (They declare what they mean to do when you have the upper hand.)
   */
  function refocus(): void {
    const fight = s.fight;
    if (!fight || !s.battle) return;
    const me = fight.fighters[0];
    const now = fight.fighters.find((f) => f.id === s.foeId);
    const inMine = meleeFoes(fight, me);
    const next = inMine.length ? (inMine.some((f) => f.id === s.foeId) ? now : inMine[0]) : now && canAct(now) ? now : nearestFoe(fight, me);
    if (next && next.id !== s.foeId) setFocus(next.id);
  }

  function setFocus(id: string): void {
    s.foeId = id;
    s.armed = null;
    if (s.fight && s.fight.upper === 0 && !s.busy) s.pending = chooseFor(s.fight, id, foeStyle(ctx), FIGHT_MINDS, ctx.rng, undefined, rules);
    else s.pending = null;
    ctx.log(t('fight.facing', 'You face {who}.', { who: ctx.Name(id) }), 'info');
  }

  /** In a battle: those of its bands who came up since join it on their side (as when you watch). */
  function joinLate(): void {
    const w = world(), fight = s.fight;
    if (!fight || !s.battle) return;
    for (const { id, side } of w.battles.latecomers(s.battle.sides, new Set(fight.fighters.map((f) => f.id)))) {
      const at = w.fights.fighterAt(id), p = w.talking.talkPerson(id);
      if (!at || !p) continue;
      w.fights.joinBattle(id, side);
      names.set(id, p.name);
      s.battle.styles.set(id, styleFor(p.tags, p.fights));
      fight.fighters.push({ ...personFighter(w, id, w.acting.sheetOf(id), at), side });
      s.battle.sides[side] = { ...s.battle.sides[side], ids: [...s.battle.sides[side].ids, id] };
      ctx.log(t('battle.arrives', '{who} comes up and joins {band}.', { who: p.name, band: s.battle.sides[side].name }), 'info');
    }
  }

  /** If the foe is beaten enough, they offer to yield: the choices then lead with accepting it. */
  function offerYield(style: Style): void {
    if (!s.fight || !wantsToYield(s.fight, s.foeId, style, FIGHT_MINDS, ctx.rng)) return;
    s.fight = { ...s.fight, offer: s.foeId };
    ctx.log(t('fight.offers', '{who} lowers their weapon and asks to yield.', { who: ctx.Name(s.foeId) }), 'good');
  }

  /** Accept their surrender: they lay down their weapon; the fight is won. */
  async function accept(): Promise<void> {
    if (!s.fight || s.busy) return;
    s.busy = true;
    const who = s.fight.offer ?? s.foeId;
    const r = acceptYield(s.fight, who, ctx.rng);
    s.fight = r.fight;
    await playback.show(r.log, world());
    ctx.log(t('fight.accepted', 'You let {who} yield.', { who: ctx.Name(who) }), 'info');
    if (s.battle) refocus();
    save();
    s.busy = false;
    refresh();
  }

  /** While looking round on purpose: what is noticed is said once, by `lookAbout`, not line by line. */
  let looking = false;

  /**
   * Look round on purpose (the side action, plan B8): an Alertness roll with `bonus` dice more against everything in
   * view not noticed yet (`SpikeWorld.noticeLying`; noticing itself happens as things come into view, fight or not).
   */
  async function lookAbout(bonus: number): Promise<void> {
    if (!s.fight) return;
    looking = true;
    const { found, roll } = world().senses.noticeLying(bonus);
    looking = false;
    if (roll) await playback.rolls([{ ...roll, label: t('fight.lookroll', 'You: Alertness') }], [true]);
    const what = found.map((id) => t('fight.thething', 'the {name}', { name: ctx.kindName(id) })).join(', ');
    const nums = roll ? playback.said(roll, 'hero', 'Alertness') : '';
    ctx.log(found.length
      ? t('fight.noticed', 'You notice {what} on the ground{roll}.', { what, roll: nums })
      : t('fight.noticednone', 'You look about: nothing more catches your eye{roll}.', { roll: nums }), found.length ? 'good' : 'info');
    refresh();
  }

  /** Noticed something lying about during the fight (it came into view): say so, ring it. */
  function noticed(id: string, roll: Roll | null): void {
    if (!s.fight || looking) return;
    const nums = roll ? playback.said(roll, 'hero', 'Alertness') : '';
    ctx.log(t('fight.noticed', 'You notice {what} on the ground{roll}.', { what: t('fight.thething', 'the {name}', { name: ctx.kindName(id) }), roll: nums }), 'good');
    if (!s.busy) refresh();
  }

  /** The fight is over (OK, or got away): the world goes on. Fatigue comes back with time; the knocked out lie there till then. */
  function end(): void {
    const w = world();
    const battle = s.battle;
    s.battle = null;
    s.actor = 'hero';
    root.classList.remove('steering');
    // Got away from a battle still going: it goes on without you (the battle panel takes it back).
    if (battle && s.fight && s.fight.winner === null) {
      w.fights.setInjuries('hero', { ...s.fight.fighters[0].injuries, short: [], shockDue: false, blinded: false });
      w.figures.motions.delete('hero');
      const h = handBack(s.fight, battle);
      s.fight = null;
      close();
      api.onLeave(h);
      return;
    }
    if (s.fight) for (const f of s.fight.fighters) {
      w.fights.setInjuries(f.id, { ...f.injuries, short: [], shockDue: false, blinded: false });
      if (battle && f.yielded && f.id !== 'hero') w.battles.yielded.add(f.id);
    }
    w.fights.endFight();
    s.fight = null;
    close();
  }

  /** The battle as it stands, without the hero, to go on in the battle panel. */
  function handBack(fight: Fight, battle: NonNullable<FightState['battle']>): BattleHandover {
    // (The sides as they were numbered before you joined.)
    const swap = (n: number) => (n === battle.swapped ? 0 : n === 0 ? battle.swapped : n);
    return {
      fight: swapSides(withoutFighter(fight, 'hero'), battle.swapped), styles: battle.styles,
      names: new Map([...names].filter(([k]) => k !== 'hero')), sides: battle.sides.map((_, i) => battle.sides[swap(i)]),
    };
  }

  /** The panel closes and the world goes on. */
  function close(): void {
    const w = world();
    s.plan = null;
    w.markSpot(null);
    root.hidden = true;
    el.back.hidden = true;
    w.viewAim = { x: 0, y: 0 };
    w.senses.markSpotted([]);
    onView(false);
    document.body.classList.remove('fighting');
    save();
  }

  /** The panel opens on a fight just begun (a duel, or a battle joined). */
  function open(): void {
    playback.reset();
    root.hidden = false;
    el.back.hidden = false;
    Object.assign(s, { roleWhy: 'quicker', seen: {}, armed: null, lastMove: null, timer: null, side: null, open: null, pending: null, actor: 'hero' });
    picks = {};
    lastPicks = {};
    focusOf.clear();
    onView(true);
    // (The page's top bar and the numbers overlay give way on a phone: `body.fighting` in the styles.)
    document.body.classList.add('fighting');
    tabs.reset();
    requestAnimationFrame(() => trackBubble(ctx));
  }

  /**
   * Join a battle going on (B8e), on side `side`: you fight on its side, everyone else as before by their own style.
   * The sides are numbered afresh so that yours is side 0, as in a duel.
   */
  function join(h: BattleHandover, side: number): void {
    const w = world();
    const me = w.fights.fighterAt('hero');
    if (s.fight || !me) return api.onLeave(h);
    const swap = (n: number) => (n === side ? 0 : n === 0 ? side : n);
    const sides = h.sides.map((_, i) => h.sides[swap(i)]);
    const swapped = swapSides(h.fight, side);
    s.fight = { ...swapped, fighters: [heroFighter(w, hero, me), ...swapped.fighters] };
    s.battle = { styles: h.styles, sides, swapped: side, command: new Map() };
    names.clear();
    for (const [k, v] of h.names) names.set(k, v);
    names.set('hero', t('fight.youobj', 'you'));
    w.fights.watching = false;
    w.fights.beginBattle(sides.map((x, i) => (i === 0 ? ['hero', ...x.ids] : x.ids)));
    w.follow = true;
    w.fights.faceFight();
    const foe = nearestFoe(s.fight, s.fight.fighters[0]);
    s.foeId = foe?.id ?? '';
    open();
    ctx.log(t('fight.joins', 'You join {side} against {other}.', { side: sides[0].name, other: sides.slice(1).map((x) => x.name).join(', ') }), 'info');
    if (foe) ctx.log(t('fight.facing', 'You face {who}.', { who: ctx.Name(foe.id) }), 'info');
    void beginRound();
  }

  function start(foe: string): void {
    const w = world();
    if (s.fight || w.fights.inFight) return;
    const me = w.fights.fighterAt('hero'), them = w.fights.fighterAt(foe), p = w.talking.talkPerson(foe);
    if (!me || !them || !p) return;
    if (w.fights.injuriesOf(foe)?.dead) return notify(t('fight.alreadydead', '{name} is dead.', { name: p.name }));
    if (w.fights.injuriesOf('hero')?.out) return notify(t('fight.youareout', 'You are knocked out.'));
    const senseless = !!w.fights.injuriesOf(foe)?.out;
    s.foeId = foe;
    names.set('hero', t('fight.youobj', 'you'));
    names.set(foe, p.name);
    w.fights.beginFight(['hero', foe]);
    const a = personFighter(w, foe, w.acting.sheetOf(foe), them);
    s.fight = startFight([heroFighter(w, hero, me), a]);
    s.fight.ground = groundNear(w, (me.x + them.x) / 2, (me.z + them.z) / 2);
    s.battle = null;
    open();
    // Lying senseless (after a fight, or found so): nothing to fight; the killing stroke, or OK to leave them be.
    if (senseless) {
      s.fight.winner = 0;
      ctx.log(t('fight.foundout', '{name} lies senseless. Finish them, tend them, or leave them be (OK).', { name: p.name }), 'info');
      refresh();
      return;
    }
    ctx.log(t('fight.begins', 'You face {name}. The fight is on.', { name: p.name }), 'info');
    if (!s.fight.fighters[0].weapon) {
      ctx.log(s.fight.fighters[0].belt?.length
        ? t('fight.drawfirst', 'Your weapon is not in your hand: draw it (the side action), or fight with your fists.')
        : t('fight.nohands', 'You have no weapon: you fight with your fists. Weapons lie on the ground nearby.'), 'info');
    }
    // Beaten in an earlier fight, they may ask to yield at once.
    offerYield(styleFor(p.tags, p.fights));
    s.pending = null;
    void beginRound();
  }

  const api: FightUI = {
    start,
    tap,
    noticed,
    join,
    focus(id) {
      const f = s.fight?.fighters.find((x) => x.id === id);
      if (!s.fight || !s.battle || s.busy || !f || f.side === 0 || !canAct(f) || id === s.foeId) return;
      setFocus(id);
      refresh();
    },
    onLeave: () => {},
    get on() {
      return s.fight !== null;
    },
    check() {
      if (!world().fights.injuriesOf('hero')?.dead) return;
      s.fight = startFight([{ ...heroFighter(world(), hero, { x: 0, z: 0 }), injuries: world().fights.injuriesOf('hero') as Injuries }]);
      s.foeId = '';
      playback.reset();
      root.hidden = false;
      ctx.log(t('fight.youdie', 'You are dead.'), 'bad');
      headText.textContent = t('fight.deadhead', 'The end');
      for (const e of [el.usCard, el.themCard, el.usMoves, el.themMoves]) e.replaceChildren();
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.move = 'newgame';
      b.textContent = t('fight.newgame', 'New game');
      b.addEventListener('click', newGame);
      el.usMoves.appendChild(b);
    },
  };
  return api;
}
