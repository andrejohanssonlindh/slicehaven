import { rollableName } from '../../content/rollables';
import { diceText } from '../../core/chargen/tables';
import {
  type AttackTactic, type Choice, type DefenceTactic, type Fighter, UNTRAINED, attackPool, attackTactics, canAct, defenceOptions, defencePool, meleeOf, rangedOf, readyToShoot, roleOf,
  shotNeed, shotWhy, strikeWays, weaponOf,
} from '../../core/combat';
import { totalFatigue } from '../../core/damage';
import { t } from '../../i18n';
import { fatigueShare, fatigueWord, harmBits } from '../condition';
import { bodyOutline } from '../outline';
import { type FightCtx, type Go, cap, foeOf, meOf, press } from './ctx';
import { alliesGroup } from './allies';
import { afterSide, otherMoves, sideEntries, sideWhy, withSide } from './others';
import { ATTACKS, DEFENCES, STRIKES, WAYS, intentOf } from './words';

/**
 * The two columns (B8g F2): each side's card (name, weapon, body outline, how they are) and their moves, always all
 * shown: Offensive and Defensive, the group they don't have this round greyed with why. Yours act on a tap; the foe's
 * are the same, mirrored, never tappable: their pools only on easy, their chosen move lit when you have the upper hand.
 */

/**
 * One side's card: name and weapon, a fatigue bar, and how they are. Your own in numbers (on hard your fatigue only
 * in words); the foe's in numbers on easy, in words otherwise (the director's notes on the first fight).
 */
export function card(ctx: FightCtx, box: HTMLElement, f: Fighter, name: string, own: boolean): void {
  const lv = ctx.level();
  const exactFatigue = own ? lv.ownExact : lv.foeExact;
  const exactHarm = own || lv.foeExact;
  const i = f.injuries;
  box.replaceChildren();
  const top = document.createElement('div');
  top.className = 'top';
  const b = document.createElement('b');
  b.textContent = name;
  const skill = weaponOf(f).skill, pool = f.pools[skill];
  const dice = pool && (pool.n > 0 || pool.mod > 0) ? diceText(pool) : `${diceText(UNTRAINED)} ${t('fight.untrainedtag', 'untrained')}`;
  const weapon = (f.weapon ? ctx.kindName(f.weapon.id) : t('fight.bare', 'bare hands')) + (f.shield ? t('fight.andshield', ' and {shield}', { shield: ctx.kindName(f.shield.id) }) : '');
  const wpn = document.createElement('span');
  wpn.className = 'wpn';
  wpn.textContent = ` · ${exactHarm ? `${weapon} (${rollableName(skill)} ${dice})` : weapon}`;
  top.append(b, wpn);
  {
    const more = document.createElement('span');
    more.className = 'more';
    more.textContent = t('fight.details', 'details ›');
    top.appendChild(more);
  }
  const how = document.createElement('div');
  how.className = 'how';
  const bits: string[] = [];
  if (i.dead) bits.push(t('fight.dead', 'dead'));
  else {
    if (i.out) bits.push(i.dying ? t('fight.dying', 'dying') : t('fight.out', 'knocked out'));
    bits.push(exactFatigue ? t('fight.fatigue', 'fatigue {n}', { n: totalFatigue(i) }) : fatigueWord(i, ctx.vitalityOf(f)));
    bits.push(...harmBits(i, exactHarm));
  }
  how.textContent = bits.join(' · ');
  // The body outline: your own wounds exactly; the foe's on easy, else only the blows you saw land. Fatigue is the
  // bar beside it (full: where most fail the shock roll).
  const outline = bodyOutline(i, ctx.s.seen[f.id] ?? [], exactHarm, fatigueShare(i, ctx.vitalityOf(f)));
  box.append(outline, top, how);
}

/** Both cards drawn again (their outlines, bars and words). */
export function cards(ctx: FightCtx): void {
  const fight = ctx.s.fight;
  if (!fight) return;
  card(ctx, ctx.el.usCard, meOf(ctx), t('fight.You', 'You'), true);
  if (foeOf(ctx)) card(ctx, ctx.el.themCard, foeOf(ctx), ctx.Name(ctx.s.foeId), false);
}

/**
 * Why a group is greyed for someone this round, or null if it is theirs to use: over, can't act, out of reach, or
 * the other role (and, for the hero, why they have it: quicker when blades crossed, won the last exchange, kept it).
 */
export function offWhy(ctx: FightCtx, f: Fighter, group: 'attack' | 'defend', mine: boolean): string | null {
  const fight = ctx.s.fight;
  if (!fight) return '';
  if (fight.winner !== null) return t('fight.why.over', 'The fight is over.');
  if (!canAct(f)) return mine ? t('fight.why.cant', 'You can’t fight now.') : t('fight.why.cantthey', 'They can’t fight now.');
  const role = roleOf(fight, f.id);
  // Free with a bow, crossbow or thrown weapon (B8d): the Offensive group is the shot.
  if (role === 'free' && group === 'attack' && rangedOf(f)) return shootWhy(ctx, f, mine);
  if (role === 'free') return mine ? t('fight.why.free', 'Not in reach: close in first, or wait for them.') : t('fight.why.freethey', 'Not in reach.');
  if ((group === 'attack') === (role === 'attacker')) return null;
  if (!mine) return role === 'attacker' ? t('fight.why.theyattack', 'They’re attacking.') : t('fight.why.theydefend', 'They’re defending.');
  const roleWhy = ctx.s.roleWhy;
  const why = role === 'attacker'
    ? { quicker: t('fight.why.quicker', 'you were quicker when blades crossed'), won: t('fight.why.won', 'you won the last exchange'), kept: t('fight.why.kept', 'you kept the attack') }[roleWhy]
    : { quicker: t('fight.why.slower', 'they were quicker when blades crossed'), won: t('fight.why.lost', 'they won the last exchange'), kept: t('fight.why.theykept', 'they kept the attack') }[roleWhy];
  return role === 'attacker' ? t('fight.why.attacking', 'You’re attacking: {why}.', { why }) : t('fight.why.defending', 'You’re defending: {why}.', { why });
}

/** The other side's fighter (the duel's two). */
const otherOf = (ctx: FightCtx, f: Fighter): Fighter | undefined => (f.id === ctx.s.actor ? foeOf(ctx) : meOf(ctx));

/** Why someone free with a ranged weapon can't shoot this round, or null if they can. */
function shootWhy(ctx: FightCtx, f: Fighter, mine: boolean): string | null {
  const foe = otherOf(ctx, f);
  if (!foe || !canAct(foe)) return t('fight.why.noone', 'No one to shoot at.');
  if (!readyToShoot(f)) return mine ? t('fight.why.nock', 'Nock an arrow or load first (the side action).') : t('fight.why.nockthey', 'Not loaded.');
  if (Math.hypot(foe.x - f.x, foe.z - f.z) <= 2) return t('fight.why.tooclose', 'Too close to shoot.');
  if (!shotNeed(ctx.s.fight!, f, foe, ctx.rules)) return t('fight.why.noshot', 'No shot: out of reach, or something in the way.');
  return null;
}

/** Which of someone's buttons their declared choice is (`atk:quick`, `def:parry:counter`, `retreat`), or null. */
export function litKey(ctx: FightCtx, f: Fighter, other: Fighter, c: Choice): string | null {
  const role = roleOf(ctx.s.fight!, f.id);
  if (c.shoot) return 'shoot';
  if (role === 'attacker') return c.retreat ? 'retreat' : c.mercy || c.plead ? null : `atk:${c.attack ?? 'standard'}`;
  if (role === 'defender') {
    const tac = c.defend ?? 'standard';
    return `def:${defencePool(f, weaponOf(other), tac, c.defendWith).how}:${tac}`;
  }
  return null;
}

/** A move button: its label, a small line under it, its key; acts on a tap (or rings it first on a phone) if it can. */
export function moveButton(ctx: FightCtx, label: string, small: string, key: string, go: Go | null, opts: { cant?: boolean; lit?: string | null; mine?: boolean; instant?: boolean } = {}): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.append(label);
  if (small) {
    const s = document.createElement('small');
    s.textContent = small;
    b.appendChild(s);
  }
  b.dataset.move = key;
  const mine = opts.mine ?? true;
  b.classList.toggle('lit', key === opts.lit);
  b.classList.toggle('armed', mine && ctx.s.armed?.key === key);
  const cant = !!opts.cant || ctx.s.busy;
  b.disabled = cant || !go;
  if (go && !cant && opts.instant) b.addEventListener('click', () => void go());
  else if (go && !cant) {
    b.addEventListener('click', () => press(ctx, key, go));
    ctx.s.avail.set(key, go);
  }
  return b;
}

/** A group in a column: its heading, a line saying why it is greyed (if it is), and the grid its buttons go in. */
function groupBox(box: HTMLElement, kind: string, title: string, why: string | null): HTMLElement {
  const g = document.createElement('div');
  g.className = `group ${kind}`;
  const h = document.createElement('h4');
  h.textContent = title;
  g.appendChild(h);
  if (why) {
    g.classList.add('off');
    const p = document.createElement('p');
    p.className = 'why';
    p.textContent = why;
    g.appendChild(p);
  }
  const grid = document.createElement('div');
  grid.className = 'grid';
  g.appendChild(grid);
  box.appendChild(g);
  return grid;
}

/**
 * The side action (the hero's column, first): its lists folded (Move ▸, Draw ▸, Pick up ▸) and Look around; a tap
 * unfolds a list, ‹ folds it. In a melee the one picked is ticked and goes with the blow or defence after it.
 */
function sideGroup(ctx: FightCtx, box: HTMLElement): void {
  const s = ctx.s;
  // Over, or you can't act: no side action to speak of (it said "Nothing to do now" and took room).
  if (!s.fight || s.fight.winner !== null || !canAct(meOf(ctx))) return;
  const why = sideWhy(ctx);
  const free = !!s.fight && roleOf(s.fight, ctx.s.actor) === 'free';
  // (Optional, and said so: the director read "then a blow or defence" as something you must do first.)
  const title = free ? t('fight.g.side', 'Side action (optional)') : t('fight.g.sidefirst', 'Side action (optional, with your blow or defence)');
  const grid = groupBox(box, 'side', title, why);
  if (why) return;
  const entries = sideEntries(ctx);
  const open = entries.find((e) => e.id === s.open && e.items.length);
  if (open) {
    const back = moveButton(ctx, `‹ ${open.label}`, '', `side:${open.id}`, () => { s.open = null; ctx.refresh(); }, { instant: true });
    back.classList.add('back');
    grid.appendChild(back);
    for (const m of open.items) {
      const b = moveButton(ctx, m.label, m.small ?? '', m.key, m.go, { instant: m.instant });
      b.classList.toggle('picked', s.side?.key === m.key);
      grid.appendChild(b);
    }
    return;
  }
  for (const e of entries) {
    const picked = e.go ? s.side?.key === e.id : e.items.find((m) => m.key === s.side?.key);
    const small = picked && picked !== true ? `✓ ${picked.label}` : picked ? `✓ ${t('fight.side.picked', 'picked')}` : e.small;
    const go = e.go ?? (e.items.length ? () => { s.open = e.id as 'move' | 'draw' | 'pickUp'; ctx.refresh(); } : null);
    // (Unfolding a list, or picking a side action to go with a blow, plays nothing: one tap, even on a phone.)
    const b = moveButton(ctx, e.go ? e.label : `${e.label} ▸`, small, e.go ? e.id : `side:${e.id}`, go, { instant: !e.go || e.instant });
    b.classList.toggle('picked', !!picked);
    grid.appendChild(b);
  }
}

/** The Other group (the hero's column, last): instead of a blow or a defence, and the end of the fight. */
function otherGroup(ctx: FightCtx, box: HTMLElement, done: Parameters<typeof otherMoves>[1]): void {
  const grid = groupBox(box, 'other', t('fight.g.other', 'Other'), null);
  for (const m of otherMoves(ctx, done)) grid.appendChild(moveButton(ctx, m.label, m.small ?? '', m.key, m.go));
}

/**
 * One side's moves, always all shown: Offensive (each tactic with its pool, retreat) and Defensive (every way to
 * defend × every tactic, with its pool; dodging can't counter). The hero's column has the side action above them
 * and Other below (`done`: what ends a fight).
 */
export function moves(ctx: FightCtx, box: HTMLElement, f0: Fighter, other: Fighter, mine: boolean, done?: Parameters<typeof otherMoves>[1]): void {
  const { fight, pending, busy } = ctx.s;
  if (!fight) return;
  box.replaceChildren();
  if (mine) sideGroup(ctx, box);
  // (Your blows and defences show the dice they'd have after the side action picked: a sword drawn, −1D6 for it.)
  const f = mine ? afterSide(ctx, f0) : f0;
  const lv = ctx.level();
  const open = mine || lv.foeExact;
  const known = !mine && pending && fight.winner === null ? pending : null;
  const lit = known ? litKey(ctx, f, other, known) : null;
  if (!mine) {
    const gist = document.createElement('p');
    gist.className = 'gist';
    const acts = fight.winner === null && canAct(f);
    if (known) gist.textContent = t('fight.intent', '{who} means to {what}.', { who: ctx.Name(f.id), what: intentOf(ctx, f.id, known) });
    else if (acts) {
      gist.classList.add('unknown');
      gist.textContent = fight.upper === 1
        ? t('fight.unknown.slower', '? {who} was quicker: they’ll see what you do.', { who: ctx.Name(f.id) })
        : t('fight.unknown', '? You don’t know what {who} will do.', { who: ctx.Name(f.id) });
    } else gist.hidden = true;
    box.appendChild(gist);
  }
  const cant = !mine || busy || !canAct(f) || fight.winner !== null;
  const button = (label: string, small: string, key: string, go: Go | null) => moveButton(ctx, label, small, key, go, { cant, lit, mine });
  const group = (kind: 'attack' | 'defend', title: string): HTMLElement => {
    const grid = groupBox(box, kind, title, offWhy(ctx, f, kind, mine));
    if (lit?.startsWith(kind === 'attack' ? 'atk' : 'def') || (kind === 'attack' && lit === 'retreat')) grid.parentElement!.classList.add('lit-in');
    return grid;
  };

  // Offensive.
  const atkOn = !offWhy(ctx, f, 'attack', mine);
  const ag = group('attack', t('fight.g.attack', 'Offensive'));
  // Free with a ranged weapon (B8d): one button, the shot, with its dice and (where the difficulty shows) what it must beat.
  if (roleOf(fight, f.id) === 'free' && rangedOf(f)) {
    const foe = otherOf(ctx, f);
    const need = foe && atkOn ? shotNeed(fight, f, foe, ctx.rules) : null;
    const pool = mine && ctx.s.side?.choice.aim ? shotWhy({ ...f, aim: true }).dice : shotWhy(f).dice;
    const thrown = weaponOf(f).skill === 'Kastvapen';
    const label = thrown ? t('fight.throwN', 'Throw') : t('fight.shootN', 'Shoot');
    const small = need ? (lv.ownExact ? t('fight.shootD', 'against {n} or their dodge', { n: need.total }) : t('fight.shootDw', 'against their dodge and the range')) : '';
    ag.appendChild(button(`${label}${open ? ` ${diceText(pool)}` : ''}`, small, 'shoot', need && foe ? () => ctx.play(withSide(ctx, { shoot: foe.id })) : null));
  } else {
  const can = attackTactics(f);
  // A weapon worth striking with more than one way (a rapier's point and edge): pick which, above the tactics. It
  // stays picked from round to round; the damage each would do shows, and armour differs by kind.
  const ways = strikeWays(weaponOf(f));
  const how = mine && ways.some((w) => w.type === ctx.s.strike) ? ctx.s.strike! : ways[0]?.type;
  if (mine && ways.length > 1) {
    const row = document.createElement('div');
    row.className = 'strikes';
    for (const w of ways) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.strike = w.type;
      b.textContent = `${STRIKES[w.type] ?? w.type} ${diceText(w.dice)}`;
      b.classList.toggle('on', w.type === how);
      b.disabled = cant || !atkOn;
      b.addEventListener('click', () => { ctx.s.strike = w.type; ctx.refresh(); });
      row.appendChild(b);
    }
    ag.parentElement!.insertBefore(row, ag);
  }
  const dealt = mine && ways.length > 1 ? { strikeWith: how } : {};
  for (const tac of ['standard', 'quick', 'powerful'] as AttackTactic[]) {
    const [name, does] = ATTACKS[tac];
    const dice = open ? ` ${diceText(attackPool(f, tac))}` : '';
    // (A tactic the weapon doesn't allow is greyed and says why: an unwieldy weapon can't strike quickly, p. 89.)
    const allowed = can.includes(tac);
    const b = button(`${name}${dice}`, allowed ? does : t('fight.tac.unwieldy', 'not with an unwieldy weapon'), `atk:${tac}`, atkOn && allowed ? () => ctx.play(withSide(ctx, { attack: tac, ...dealt })) : null);
    b.classList.toggle('nope', !allowed);
    ag.appendChild(b);
  }
  ag.appendChild(button(t('fight.retreatN', 'Retreat'), t('fight.retreatD', 'break off, 5 m back'), 'retreat', atkOn && meleeOf(fight, ctx.s.actor) ? () => ctx.play(withSide(ctx, { retreat: true })) : null));
  }

  // Defensive: a row for each way to defend, a column for each tactic.
  const defOn = !offWhy(ctx, f, 'defend', mine);
  const dg = group('defend', t('fight.g.defend', 'Defensive'));
  dg.appendChild(document.createElement('span'));
  const tactics: DefenceTactic[] = ['standard', 'defensive', 'counter'];
  for (const tac of tactics) {
    const lab = document.createElement('span');
    lab.className = 'lab';
    lab.textContent = DEFENCES[tac][0];
    lab.title = DEFENCES[tac][1];
    dg.appendChild(lab);
  }
  const against = weaponOf(other);
  const pools = Object.fromEntries(tactics.map((tac) => [tac, defenceOptions(f, against, tac)]));
  for (const how of pools.standard.map((o) => o.how)) {
    const lab = document.createElement('span');
    lab.className = 'lab row-lab';
    lab.textContent = cap(WAYS[how]);
    dg.appendChild(lab);
    for (const tac of tactics) {
      const o = pools[tac].find((x) => x.how === how);
      if (!o) {
        const none = document.createElement('span');
        none.className = 'none';
        none.textContent = '—';
        dg.appendChild(none);
        continue;
      }
      dg.appendChild(button(open ? diceText(o.dice) : cap(WAYS[how]), '', `def:${how}:${tac}`, defOn ? () => ctx.play(withSide(ctx, { defend: tac, defendWith: how })) : null));
    }
  }
  if (mine && defOn) {
    const p = document.createElement('p');
    p.className = 'why note';
    p.textContent = t('fight.tactics', 'Careful: +1D6, +1 fatigue. Counter: −1D6, +1 fatigue; hold them off and you attack next.');
    dg.parentElement!.appendChild(p);
  }
  if (mine && done) otherGroup(ctx, box, done);
  if (mine && done) alliesGroup(ctx, box);
}
