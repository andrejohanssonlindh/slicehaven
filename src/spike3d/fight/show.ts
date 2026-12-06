import { rollableName } from '../../content/rollables';
import { SPELLS } from '../../content/magic';
import { diceText } from '../../core/chargen/tables';
import type { LogLine } from '../../core/combat';
import type { Roll } from '../../core/dice';
import type { MotionAct } from '../../core/world3d/motion';
import type { SpikeWorld } from '../../engine3d/world';
import { t } from '../../i18n';
import { showRolls } from '../../ui/dice';
import { effectText, partName, poolText, riskText } from '../condition';
import { cards } from './columns';
import { type FightCtx, cap } from './ctx';
import { BANDS, COVERS, HOW, TENDED, VERDICT, hitWord, rollText, spellNotes } from './words';
import { ASPECTS } from '../../core/filaments';

/**
 * Showing a round (B8g F3, F4): the world plays it out (walks, strikes met by parries, flinches, falls), what a blow
 * did floats up over whoever was hit and lands on their outline, and the log says it. Fast mode: each exchange plays
 * at once and its dice go behind the log line (a tap throws them). Dice mode: one roll a step, only your own thrown.
 */

type Attack = Extract<LogLine, { k: 'attack' }>;
type Shot = Extract<LogLine, { k: 'shot' }>;
type Cast = Extract<LogLine, { k: 'cast' }>;
/** Anything that can land on someone as a blow does: a strike, a shot, a spell (B9). */
type Landing = Attack | Shot | Cast;
/** A miss the defence made (it beat the difficulty) was dodged or blocked; else the shot went wide. */
const saved = (l: Shot): boolean => !l.hit && l.how !== 'none' && (l.defend?.total ?? 0) > l.need.total;

/** What the end of a round did to someone, said of you and of anyone else ("You are knocked out", "Arruns bleeds"). */
const END_NOTE: Record<string, [you: string, they: string]> = {
  burned: ['You burn', '{who} burns'],
  bled: ['You bleed', '{who} bleeds'],
  'knocked out': ['You are knocked out', '{who} is knocked out'],
  'stayed up': ['You stay on your feet', '{who} stays on their feet'],
  'bled out': ['You bleed out: you are dying', '{who} bleeds out: they are dying'],
  'bleeding stopped': ['Your bleeding stops', '{who}’s bleeding stops'],
  'fire out': ['The fire on you goes out', 'The fire on {who} goes out'],
  'burned to death': ['You burn to death', '{who} burns to death'],
};

export interface Playback {
  /** Write a line in the log (the rolls made but not shown go behind it). */
  log(text: string, kind?: 'you' | 'they' | 'info' | 'good' | 'bad'): void;
  /** Show a round's lines, in order, and wait till the fighters stand still. */
  show(lines: LogLine[], w: SpikeWorld): Promise<void>;
  /** A new fight: an empty log, nothing waiting. */
  reset(): void;
  /** Show rolls (only the hero's thrown; in fast mode they go behind the next log line). */
  rolls(rolls: Roll[], mine: boolean[], notes?: string[]): Promise<void>;
  /** A roll's numbers for a log line, where the difficulty shows them (else ''). */
  said(r: Roll, who: string, label?: string): string;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function makePlayback(ctx: FightCtx): Playback {
  /** Rolls made but not shown (fast mode), waiting to go behind the next log line. */
  let stash: Roll[] = [];
  let lastLine: HTMLElement | null = null;
  /** Who goes down in the round being shown (from its end-of-phase lines), so the blow that does it plays a fall. */
  let goingDown = new Set<string>();
  const logEl = ctx.el.log;

  function log(text: string, kind: 'you' | 'they' | 'info' | 'good' | 'bad' = 'info'): void {
    const p = document.createElement('p');
    p.className = kind;
    p.textContent = text;
    logEl.appendChild(p);
    lastLine = p;
    flushRolls();
    logEl.scrollTop = logEl.scrollHeight;
  }

  /** Put the rolls made but not shown behind the last log line: a die on it, a tap shows them. */
  function flushRolls(): void {
    if (!stash.length || !lastLine) return;
    const rolls = stash;
    stash = [];
    const p = lastLine;
    if (!p.classList.contains('rolls')) {
      p.classList.add('rolls');
      p.dataset.rolls = '[]';
      p.addEventListener('click', () => void showRolls(JSON.parse(p.dataset.rolls!) as Roll[]));
    }
    p.dataset.rolls = JSON.stringify([...(JSON.parse(p.dataset.rolls!) as Roll[]), ...rolls]);
  }

  /** A line about someone, said one way of the hero ("You close in.") and another of anyone else ("Arruns closes in."). */
  const of = (who: string, you: [key: string, text: string], they: [key: string, text: string], vars: Record<string, string | number> = {}): string =>
    who === 'hero' ? t(you[0], you[1], vars) : t(they[0], they[1], { who: ctx.Name(who), ...vars });
  /** Whose: "your", "Arruns's". */
  const whose = (id: string): string => (id === 'hero' ? t('fight.your', 'your') : t('fight.whose', '{who}’s', { who: ctx.Name(id) }));
  /**
   * A roll's numbers for a log line, " (Shock roll 3D6+1 = 4 < 6)", where the difficulty shows them: your own unless
   * on hard, the foe's on easy (the director: in fast mode, see what the dice did). Else nothing.
   */
  const said = (r: Roll, who: string, label = r.label ?? ''): string => {
    const lv = ctx.level();
    if (!(who === 'hero' ? lv.ownExact : lv.foeExact)) return '';
    return ` (${label ? `${t(`fight.roll.${label.replace(/ /g, '')}`, label)} ` : ''}${rollText(r)})`;
  };

  /** Several people's rolls of one thing in one bracket, " (Reaktion: you 2D6+3 = 9, Arruns 3D6 = 14)", each where the difficulty shows it. */
  const saidAll = (rolls: Roll[], ids: string[], label: string): string => {
    const lv = ctx.level();
    const each = rolls.flatMap((r, i) => ((ids[i] === 'hero' ? lv.ownExact : lv.foeExact) ? [`${ctx.nameOf(ids[i])} ${rollText(r)}`] : []));
    return each.length ? ` (${label}: ${each.join(', ')})` : '';
  };

  /** Show rolls, throwing only the hero's (`mine[i]`); the others are written beside them. */
  /**
   * In a battle you joined (B8e), what others do among themselves plays quickly, without dice (only what touches you
   * is rolled out): `aside` is set line by line.
   */
  let aside = false;
  const quick = (): boolean => ctx.fast() || aside;
  const reveal = (rolls: Roll[], mine: boolean[], notes: string[] = []): Promise<void> => {
    if (quick()) {
      stash.push(...rolls);
      return Promise.resolve();
    }
    return showRolls(rolls, { unthrown: mine.flatMap((m, i) => (m ? [] : [i])), notes });
  };

  /** Words or a number rising slowly over someone and fading (the old-game way): red for a hit, pale for a miss. */
  function float(id: string, text: string, kind: 'hit' | 'miss', sub = ''): void {
    const stage = document.getElementById('stage');
    const at = ctx.world().figures.screenOf(id);
    if (!stage || !at) return;
    const f = document.createElement('div');
    f.className = `fight-float ${kind}`;
    f.textContent = text;
    if (sub) {
      const s = document.createElement('small');
      s.textContent = sub;
      f.appendChild(s);
    }
    f.style.left = `${at.x * 100}%`;
    f.style.top = `${at.y * 100}%`;
    stage.appendChild(f);
    setTimeout(() => f.remove(), 1900);
  }

  /** Wait until the fighters have walked where the round sent them (or a while, at most). */
  async function settle(w: SpikeWorld): Promise<void> {
    const ids = ctx.s.fight?.fighters.map((f) => f.id) ?? ['hero'];
    for (let k = 0; k < 60 && ids.some((id) => w.fights.fighterMoving(id)); k++) await sleep(100);
  }

  /**
   * One exchange played out: the strike; the defender's parry, block or dodge timed so its contact meets the blow, or
   * on a hit a flinch (a stagger when it hurt badly; going down is the fall, from their injuries). At the contact a
   * miss floats up; with `landed` (fast mode) what the hit did floats up and lands on their outline too (in dice mode
   * that waits for the where and damage rolls). Then a moment to take it in.
   */
  async function exchangeBlow(l: Attack, landed: boolean): Promise<void> {
    const w = ctx.world();
    // The point or the edge: a thrust has its own motion (a weapon with none thrusts as it strikes).
    const blow: MotionAct = l.with === 'thrust' ? 'thrust' : 'strike';
    const hitAt = w.figures.motionTiming(l.who, blow)?.contact ?? 0.35;
    w.figures.play(l.who, blow);
    const meet: MotionAct | null = !l.hit && l.how !== 'none' ? l.how : null;
    if (meet) {
      const lead = Math.max(0, hitAt - (w.figures.motionTiming(l.target, meet)?.contact ?? 0));
      setTimeout(() => w.figures.play(l.target, meet), lead * 1000);
    }
    await sleep(hitAt * 1000);
    if (!l.hit) float(l.target, t(`fight.verdict.${l.how}`, VERDICT[l.how]), 'miss');
    else if (l.result) {
      const r = l.result;
      // Going down this round (knocked out, killed, knocked off their feet): they fall at the blow, not flinch, get
      // up and then fall (the director).
      if (goingDown.has(l.target) || r.after.out || r.after.dead || r.after.short.includes('fall')) { if (!w.figures.isLying(l.target)) w.figures.play(l.target, 'fall'); }
      else if (r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
      if (landed) {
        seeHit(l);
        floatHit(l);
      }
    }
    await sleep(landed || !l.hit ? 1100 : 500);
  }

  /**
   * A shot played out (B8d): the shooter looses, the arrow (or the thrown weapon) flies, the target dodges or blocks
   * if that saved them, or is hit (as a blow: a flinch, a stagger, a fall). With `landed` what it did floats up.
   */
  async function exchangeShot(l: Shot, landed: boolean): Promise<void> {
    const w = ctx.world();
    const from = w.fights.fighterAt(l.who), to = w.fights.fighterAt(l.target);
    w.figures.play(l.who, 'thrust');
    await sleep(250);
    const skill = ctx.s.fight?.fighters.find((f) => f.id === l.who)?.weapon?.weapon?.skill;
    if (l.thrown && from) w.gear.dropAt(l.who, l.item, from.x, from.z);
    if (saved(l)) setTimeout(() => w.figures.play(l.target, l.how as MotionAct), 150);
    if (from && to) await w.missiles.fly(from, l.hit ? to : l.lands, l.thrown ? 'thrown' : skill === 'Armborst' ? 'bolt' : 'arrow', 1, !l.hit && !l.thrown);
    if (l.thrown) w.gear.dropAt(l.who, l.item, l.lands.x, l.lands.z);
    if (!l.hit) float(l.target, saved(l) ? t(`fight.verdict.${l.how}`, VERDICT[l.how]) : t('fight.wide', 'wide'), 'miss');
    else if (l.result) {
      const r = l.result;
      if (goingDown.has(l.target) || r.after.out || r.after.dead || r.after.short.includes('fall')) { if (!w.figures.isLying(l.target)) w.figures.play(l.target, 'fall'); }
      else if (r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
      if (landed) {
        seeHit(l);
        floatHit(l);
      }
    }
    await sleep(landed || !l.hit ? 900 : 400);
  }

  /** A blow that got through is seen: it goes on their outline. */
  function seeHit(l: Landing): void {
    if (!l.hit || !l.result || l.result.net <= 0) return;
    (ctx.s.seen[l.target] ??= []).push({ part: l.result.part, type: l.type ?? 'cut', serious: !!l.result.serious });
    cards(ctx);
  }

  /** What a hit did, floating up over them: the damage on easy (and a serious wound under it), else a word (Q50). */
  function floatHit(l: Landing): void {
    const r = l.result;
    if (!r) return;
    if (ctx.level().foeExact) float(l.target, String(Math.max(0, r.net)), 'hit', r.serious ? t('fight.w.serious', 'serious wound') : '');
    else float(l.target, hitWord(r, l.type ?? 'cut'), 'hit');
  }

  /**
   * A blow. Fast mode: the exchange plays out at once and its rolls go behind the log. Dice mode (B8g F4), one roll a
   * step: the attack (their defence written beside, only your own dice thrown), then the exchange plays out; where it
   * lands (D10), and the blow lands on their outline; the damage, less armour, and it floats up; the serious wound's
   * D10 with the death roll and breaks. The log line for each step is written once its dice have landed.
   */
  async function showAttack(l: Attack | Shot): Promise<void> {
    const lv = ctx.level();
    const dice = !quick();
    const atkMine = l.who === 'hero', defMine = l.target === 'hero';
    const openPools = (id: string) => id === 'hero' || lv.foeExact;
    const shot = l.k === 'shot';
    const tactic = l.k === 'shot' || l.tactic === 'standard' ? '' : ` (${t(`fight.tac.${l.tactic}`, l.tactic === 'quick' ? 'quick' : 'powerful')})`;
    const atkText = openPools(l.who) ? `${poolText(l.attackWhy)} = ${l.attack.total}` : String(l.attack.total);
    const how = t(`fight.how.${l.how}`, HOW[l.how]);
    const defText = !l.defend ? t('fight.nodefence', 'no defence') : openPools(l.target) ? `${how} ${poolText(l.defendWhy!)} = ${l.defend.total}` : `${how} ${l.defend.total}`;
    const verdict = l.hit
      ? !shot && l.defend && l.attack.total === l.defend.total ? t('fight.tie', 'a tie: the attacker wins it') : t('fight.hits', 'it hits')
      : l.k === 'shot' && !saved(l) ? t('fight.goeswide', 'it goes wide') : t(`fight.verdict.${l.how}`, VERDICT[l.how]);
    // (A thrust is said as one: the point, not the edge. A shot or a throw as itself.)
    const verb = l.k === 'shot'
      ? l.thrown ? of(l.who, ['fight.throw.you', 'You throw'], ['fight.throws', '{who} throws']) : of(l.who, ['fight.shoot.you', 'You shoot'], ['fight.shoots', '{who} shoots'])
      : l.with === 'thrust'
        ? of(l.who, ['fight.thrust.you', 'You thrust{tactic}'], ['fight.thrusts', '{who} thrusts{tactic}'], { tactic })
        : of(l.who, ['fight.strike.you', 'You strike{tactic}'], ['fight.strikes', '{who} strikes{tactic}'], { tactic });
    // A shot is against the higher of its difficulty (the band, cover…) and the defence.
    const against = l.k === 'shot'
      ? `${t('fight.shotneed', 'against {n} ({why})', { n: l.need.total, why: needWhy(l) })}${l.defend ? `, ${whose(l.target)} ${defText}` : ''}`
      : `${t('fight.against', 'against {whose}', { whose: whose(l.target) })} ${defText}`;
    const line = `${verb}: ${atkText} ${against}: ${verdict}.`;
    const exchange = (x: Attack | Shot, landed: boolean) => (x.k === 'shot' ? exchangeShot(x, landed) : exchangeBlow(x, landed));

    // 1. Who hits: the attack, the defence written beside it.
    const rolls: Roll[] = [{ ...l.attack, label: t('fight.attackroll', '{who}: attack', { who: ctx.Name(l.who) }) }];
    const mine = [atkMine];
    if (l.defend) { rolls.push({ ...l.defend, label: t('fight.defroll', '{who}: {how}', { who: ctx.Name(l.target), how }) }); mine.push(defMine); }
    const adv = l.advantages ? [l.advantages === 1 ? t('fight.adv1', '1 advantage: more damage') : t('fight.advn', '{n} advantages: more damage', { n: l.advantages })] : [];
    if (!dice) await exchange(l, true);
    await reveal(rolls, mine, [`${cap(verdict)}.`, ...adv]);
    // (Written once the dice have landed, so the log doesn't give it away.)
    log(line, atkMine ? 'you' : 'they');
    if (dice) await exchange(l, false);
    await showLanding(l);
  }

  /** What a hit did, step by step: where it lands, the damage less armour, a serious wound (a blow, a shot, a spell). */
  async function showLanding(l: Landing): Promise<void> {
    if (!l.hit || !l.result || !l.damage) return;
    const dice = !quick();
    const atkMine = l.who === 'hero', defMine = l.target === 'hero';

    // 2. Where it lands.
    const res = l.result, dmg = l.damage;
    const part = partName(res.part);
    await reveal([{ ...l.whereRoll!, label: t('fight.whereroll', 'Where (D10)') }], [atkMine], [t('fight.lands', 'In the {part}.', { part })]);
    if (dice) seeHit(l);

    // 3. The damage (the extra from advantages on its own), less armour.
    const weaponDice = diceText({ n: Math.max(0, dmg.weapon.n + dmg.tactic), mod: dmg.weapon.mod });
    const extraText = res.extra ? t('fight.extra', ' + {n} extra ({a})', { n: res.extra, a: l.advantages === 1 ? t('fight.adv1s', '1 advantage') : t('fight.advns', '{n} advantages', { n: l.advantages }) }) : '';
    const sum = t('fight.dmgsum', 'Damage {d}{extra} − armour {a} = {net} gets through', { d: res.damageRoll.total, extra: extraText, a: dmg.armour, net: Math.max(0, res.net) });
    const outcome = res.net <= 0 ? t('fight.glance', 'nothing: it glances off')
      : res.serious ? t('fight.serious', '{f} fatigue and a serious wound', { f: res.fatigue }) : t('fight.fatigueonly', '{f} fatigue', { f: res.fatigue });
    const dmgRolls: Roll[] = [{ ...res.damageRoll, label: t('fight.dmgroll', 'Damage {d}', { d: weaponDice }) }];
    if (res.extraRoll) dmgRolls.push({ ...res.extraRoll, label: t('fight.extraroll', 'Extra damage') });
    await reveal(dmgRolls, dmgRolls.map(() => atkMine), [`${sum}: ${outcome}.`]);
    if (dice) floatHit(l);
    log(`${t('fight.inthe', 'In the {part}', { part })}: ${sum}: ${outcome}.`, atkMine ? 'good' : 'bad');

    // 4. A serious wound: its die (the attacker's), the death roll (the one hit), breaks and cuts.
    if (res.serious) {
      const s = res.serious;
      const wRolls: Roll[] = [{ ...res.woundRoll, label: t('fight.woundroll', 'Serious wound (D10)') }];
      const wMine = [atkMine];
      if (s.deathRoll) { wRolls.push({ ...s.deathRoll, label: t('fight.deathroll', '{who}: death roll', { who: ctx.Name(l.target) }) }); wMine.push(defMine); }
      for (const rk of res.risks) { wRolls.push({ ...rk.roll, label: rk.effect.k === 'break' ? t('fight.breakroll', 'Bone holds?') : t('fight.cutroll', 'Limb holds?') }); wMine.push(defMine); }
      const notes = [t('fight.woundsum', 'Wound table: {d} + {b} = {r}', { d: res.woundD10, b: s.result - res.woundD10, r: s.result })];
      // What the wound does, in words ("a wound to the right arm, bleeding 2 a round, dazed").
      // (A break or cut risk is said as it came out: "breaks the left leg", "the left leg nearly breaks".)
      const fx = s.died ? '' : s.effects.map((e) => {
        if (e.k !== 'break' && e.k !== 'cut') return effectText(e);
        const rk = res.risks.find((r) => r.effect.k === e.k && r.effect.area === e.area);
        return rk ? riskText(rk.effect, rk.happened) : effectText(e);
      }).join(', ');
      if (fx) notes.push(cap(fx));
      if (s.died) notes.push(of(l.target, ['fight.killed.you', 'You fall.'], ['fight.killed', '{who} falls dead.']));
      await reveal(wRolls, wMine, notes);
      const death = s.deathRoll ? said(s.deathRoll, l.target, 'Death roll') : '';
      if (fx) log(`${t('fight.woundfx', 'Serious wound: {fx}.', { fx })}${death ? ` ${t('fight.survived', 'Survived{roll}.', { roll: death })}` : ''}`, atkMine ? 'good' : 'bad');
      if (s.died) log(`${of(l.target, ['fight.killed.you', 'You fall.'], ['fight.killed', '{who} falls dead.'])}${death}`, atkMine ? 'good' : 'bad');
    }
  }

  /**
   * A spell cast in a fight (B9): the caster's hands go up, the cast against its difficulty; failed, the flow
   * discharges on them; done, a dart of flame flies, the target may dodge, and a hit lands as a blow does.
   */
  async function showCast(l: Cast): Promise<void> {
    const lv = ctx.level();
    const w = ctx.world();
    const mine = l.who === 'hero', openPools = (id: string) => id === 'hero' || lv.foeExact;
    const name = t(`spell.${l.spell}.name`, SPELLS[l.spell]?.name ?? l.spell);
    const castText = openPools(l.who) ? `${poolText(l.rollWhy)} = ${l.roll.total}` : String(l.roll.total);
    const verb = of(l.who, ['fight.cast.you', 'You cast {spell}'], ['fight.casts', '{who} casts {spell}'], { spell: name });
    if (!l.also) {
      w.figures.play(l.who, 'thrust');
      await sleep(300);
    }
    if (!l.ok) {
      const d = l.dissipation;
      const how = d ? t('fight.dissum', '{b} − Harmonizing {h} = {n}', { b: d.base, h: d.harmony.total, n: d.left }) : '';
      const fx = d?.row ? t(`magic.dis.${l.spell}`, d.row.say) : t('magic.dis.none', 'The flow slips away with a spark and a smell of smoke.');
      const rolls: Roll[] = [{ ...l.roll, label: t('fight.castroll', '{who}: cast', { who: ctx.Name(l.who) }) }];
      if (d) rolls.push({ ...d.harmony, label: t('fight.harmroll', 'Harmonizing') });
      await reveal(rolls, rolls.map(() => mine), [t('fight.castfail', 'The cast fails.'), fx]);
      log(`${verb}: ${castText} ${t('fight.castneed', 'against {n}', { n: l.difficulty })}: ${t('fight.castfails', 'it fails, and the flow discharges')}${how ? ` (${how})` : ''}. ${fx}`, mine ? 'bad' : 'good');
      if (d?.row?.blaze) {
        const at = w.fights.fighterAt(l.who);
        if (at) w.effects.blazeAt({ x: at.x, z: at.z, house: null, level: 0 }, d.row.blaze);
      }
      return;
    }
    const spell = SPELLS[l.spell];
    const from = w.fights.fighterAt(l.who), to = w.fights.fighterAt(l.target);
    const resisted = !l.hit && !!l.defend;
    const howWord = l.resist ? t('fight.how.resist', 'resists with {what}', { what: rollableName(l.resist) }) : t('fight.how.dodge', HOW.dodge);
    if (resisted && !l.resist) setTimeout(() => w.figures.play(l.target, 'dodge'), 150);
    // (Flung at someone: a dart in the aspect's colour; a touch or on oneself: nothing flies.)
    const tint = ASPECTS.find((a) => a.id === spell?.aspect)?.color;
    if (!l.also && from && to && l.target !== l.who && (spell?.fight?.reach ?? 0) > 2) await w.missiles.fly(from, to, spell?.aspect === 'pyro' ? 'fire' : 'spell', 1.4, false, tint);
    if (resisted) float(l.target, l.resist ? t('fight.verdict.resist', 'resisted') : t('fight.verdict.dodge', VERDICT.dodge), 'miss');
    const defText = !l.defend ? '' : `, ${whose(l.target)} ${howWord} ${openPools(l.target) ? `${poolText(l.defendWhy!)} = ` : ''}${l.defend.total}`;
    const notes = spellNotes(l.notes, openPools(l.target));
    const at = l.target === l.who ? '' : ` ${t('fight.caston.at', 'on {who}', { who: ctx.nameOf(l.target) })}`;
    const verdict = !l.hit ? (l.resist ? t('fight.verdict.resisted', 'they resist it') : t('fight.verdict.dodge', VERDICT.dodge))
      : l.result ? t('fight.hits', 'it hits') : notes.length ? notes.join(', ') : t('fight.castdone', 'it takes');
    const rolls: Roll[] = l.also ? [] : [{ ...l.roll, label: t('fight.castroll', '{who}: cast', { who: ctx.Name(l.who) }) }];
    if (l.defend) rolls.push({ ...l.defend, label: t('fight.defroll', '{who}: {how}', { who: ctx.Name(l.target), how: howWord }) });
    if (rolls.length) await reveal(rolls, [...(l.also ? [] : [mine]), ...(l.defend ? [l.target === 'hero'] : [])], [`${cap(verdict)}.`]);
    if (l.also) log(`${t('fight.castalso', '{spell} catches {who} too', { spell: name, who: ctx.nameOf(l.target) })}${defText}: ${verdict}${l.result && notes.length ? `; ${notes.join(', ')}` : ''}.`, mine ? 'you' : 'they');
    else log(`${verb}${spell?.fight?.on === 'foe' ? '' : at}: ${castText} ${t('fight.castneed', 'against {n}', { n: l.difficulty })}${defText}: ${verdict}${l.result && notes.length ? `; ${notes.join(', ')}` : ''}.`, mine ? 'you' : 'they');
    if (l.pushed) w.fights.moveFighter(l.target, l.pushed.x, l.pushed.z);
    if (l.hit && !l.result) {
      const f = ctx.s.fight?.fighters.find((x) => x.id === l.target);
      if (f) w.fights.setInjuries(l.target, f.injuries);
      if (notes.length) float(l.target, notes[0], spell?.fight?.on === 'foe' ? 'hit' : 'miss');
    }
    if (l.hit && l.result) {
      const r = l.result;
      if (goingDown.has(l.target) || r.after.out || r.after.dead || r.after.short.includes('fall')) { if (!w.figures.isLying(l.target)) w.figures.play(l.target, 'fall'); }
      else if (r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
      seeHit(l);
      floatHit(l);
    }
    await showLanding(l);
  }

  /** Why a shot's difficulty is what it is: "long, 32 m, behind cover +8". */
  function needWhy(l: Shot): string {
    const band = t(`fight.band.${l.need.band}`, BANDS[l.need.band]);
    const mods = l.need.mods.map((m) => `${t(`fight.cover.${m.why}`, COVERS[m.why])} +${m.n}`);
    return [band, `${l.need.metres.toFixed(0)} m`, ...mods].join(', ');
  }

  /** Does this line of the round touch the hero (theirs, at them, or a sub-fight they are in)? */
  function touchesHero(l: LogLine): boolean {
    const x = l as { who?: string; target?: string; ids?: string[]; foe?: string };
    if (l.k === 'over' || l.k === 'end' && x.who === 'hero') return true;
    return x.who === 'hero' || x.target === 'hero' || x.foe === 'hero' || !!x.ids?.includes('hero') || (!x.who && !x.ids);
  }

  /** Show a round: moves walked, each blow step by step, things dropped and picked up, who went down. */
  async function show(lines: LogLine[], w: SpikeWorld): Promise<void> {
    const fight = () => ctx.s.fight!;
    const foeId = ctx.s.foeId;
    goingDown = new Set(lines.flatMap((l) => (l.k === 'end' && (l.end.injuries.out || l.end.injuries.dead) ? [l.who] : [])));
    for (const l of lines) {
      aside = !!ctx.s.battle && !touchesHero(l);
      switch (l.k) {
        case 'move': {
          w.fights.moveFighter(l.who, l.to.x, l.to.z);
          if (l.roll) await reveal([{ ...l.roll, label: `${ctx.Name(l.who)}: ${rollableName('attr:Förflyttning')}` }], [l.who === 'hero']);
          const m = { m: l.metres.toFixed(1) };
          const roll = l.roll ? said(l.roll, l.who, 'Run') : '';
          // (Moves are made together: someone already in reach, or met on the way, gets no nearer.)
          const line = l.metres < 0.1 ? of(l.who, ['fight.still.you', 'You get no nearer.'], ['fight.still', '{who} gets no nearer.'])
            : l.ran ? of(l.who, ['fight.ran.you', 'You run {m} m.'], ['fight.ran', '{who} runs {m} m.'], m)
              : l.ran === false ? of(l.who, ['fight.ranfail.you', 'You stumble and only walk {m} m.'], ['fight.ranfail', '{who} stumbles and only walks {m} m.'], m)
                : of(l.who, ['fight.walked.you', 'You walk {m} m.'], ['fight.walked', '{who} walks {m} m.'], m);
          // (In a battle, others' walking is seen, not told.)
          if (!aside) log(`${line.replace(/\.$/, '')}${roll}.`, l.who === 'hero' ? 'you' : 'they');
          break;
        }
        case 'race': {
          await settle(w);
          const mine = l.ids.map((id) => id === 'hero');
          await reveal(l.rolls.map((r, i) => ({ ...r, label: `${ctx.Name(l.ids[i])}: ${rollableName('attr:Reaktion')}` })), mine);
          const nums = saidAll(l.rolls, l.ids, rollableName('attr:Reaktion'));
          log(`${of(l.ids[0], ['fight.race.you', 'You both go for the {thing}: you are quicker'], ['fight.race', 'You both go for the {thing}: {who} is quicker'], { thing: ctx.kindName(l.item) })}${nums}.`, 'info');
          break;
        }
        case 'stow':
          if (l.who === 'hero') w.gear.stowHeld(l.item);
          log(of(l.who, ['fight.stowed.you', 'You put away the {thing}.'], ['fight.stowed', '{who} puts away the {thing}.'], { thing: ctx.kindName(l.item) }), l.who === 'hero' ? 'you' : 'they');
          break;
        case 'draw':
          w.gear.drawCarried(l.who, l.item);
          log(of(l.who, ['fight.drew.you', 'You draw your {thing}.'], ['fight.drew', '{who} draws a {thing}.'], { thing: ctx.kindName(l.item) }), l.who === 'hero' ? 'you' : 'they');
          break;
        case 'pickUp':
          await settle(w);
          w.gear.takeUp(l.who, l.item);
          log(of(l.who, ['fight.pickedup.you', 'You pick up the {thing}.'], ['fight.pickedup', '{who} picks up the {thing}.'], { thing: ctx.kindName(l.item) }), l.who === 'hero' ? 'you' : 'they');
          break;
        case 'open': {
          await settle(w);
          const ids = fight().fighters.map((f) => f.id);
          if (l.rolls.length) await reveal(l.rolls.map((r, i) => ({ ...r, label: `${ctx.Name(ids[i] ?? '')}: ${rollableName('attr:Reaktion')}` })), ids.map((id) => id === 'hero'));
          ctx.s.roleWhy = 'quicker';
          const nums = saidAll(l.rolls, ids, rollableName('attr:Reaktion'));
          if (l.ids && !l.ids.includes('hero')) { log(t('fight.othersmeet', '{a} and {b} cross blades.', { a: ctx.Name(l.ids[0]), b: ctx.Name(l.ids[1]) }), 'info'); break; }
          log(`${of(l.attacker === 0 ? 'hero' : foeId, ['fight.opens.you', 'Blades cross. You are quicker and attack'], ['fight.opens', 'Blades cross. {who} is quicker and attacks'])}${nums}.`, 'info');
          break;
        }
        case 'join':
          log(of(l.who, ['fight.join.you', 'You join in against {foe}.'], ['fight.join', '{who} joins in against {foe}.'], { foe: ctx.nameOf(l.foe) }), 'info');
          break;
        case 'split':
          log(of(l.who, ['fight.split.you', 'You draw {foe} off.'], ['fight.split', '{who} draws {foe} off.'], { foe: ctx.nameOf(l.foe) }), 'info');
          break;
        case 'attack':
        case 'shot':
          await settle(w);
          await showAttack(l);
          break;
        case 'cast':
          await showCast(l);
          break;
        case 'aim':
          if (aside) break;
          log(of(l.who, ['fight.aim.you', 'You take aim.'], ['fight.aims', '{who} takes aim.']), l.who === 'hero' ? 'you' : 'they');
          break;
        case 'load': {
          if (aside && l.ok !== false) break;
          const roll = l.roll ? said(l.roll, l.who, 'Reload') : '';
          if (l.roll) await reveal([{ ...l.roll, label: t('fight.reloadroll', '{who}: reload', { who: ctx.Name(l.who) }) }], [l.who === 'hero']);
          const text = !l.roll ? of(l.who, ['fight.nock.you', 'You nock an arrow'], ['fight.nocks', '{who} nocks an arrow'])
            : !l.ok ? of(l.who, ['fight.reloadfail.you', 'You fumble the reload'], ['fight.reloadfail', '{who} fumbles the reload'])
              : l.slow ? of(l.who, ['fight.reloadslow.you', 'You load, and it takes the round'], ['fight.reloadslow', '{who} loads, and it takes the round'])
                : of(l.who, ['fight.reload.you', 'You load quickly'], ['fight.reloads', '{who} loads quickly']);
          log(`${text}${roll}.`, l.who === 'hero' ? 'you' : 'they');
          break;
        }
        case 'drop':
          w.gear.dropAt(l.who, l.item, l.at.x, l.at.z);
          w.senses.notice(l.item); // (seen falling)
          log(of(l.who, ['fight.dropped.you', 'You drop the {thing}.'], ['fight.dropped', '{who} drops the {thing}.'], { thing: ctx.kindName(l.item) }), l.who === 'hero' ? 'bad' : 'good');
          break;
        case 'retreat':
          w.fights.moveFighter(l.who, l.to.x, l.to.z);
          log(of(l.who, ['fight.retreats.you', 'You break off and step back.'], ['fight.retreats', '{who} breaks off and steps back.']), 'info');
          break;
        case 'roles': {
          if (l.ids && !l.ids.includes('hero')) break;
          ctx.s.roleWhy = 'won';
          // Why the attack changed hands (the director: a careful defence won it back and nothing said so).
          const why = l.why === 'careful' ? t('fight.turns.careful', ' (a careful defence that held by 10 or more: 2 advantages)')
            : l.why === 'counter' ? t('fight.turns.counter', ' (a counter)') : l.why === 'held' ? t('fight.turns.held', ' (the defence held)') : '';
          log(`${of(l.attacker === 0 ? 'hero' : foeId, ['fight.turns.you', 'Now you press the attack'], ['fight.turns', 'Now {who} presses the attack'])}${why}.`, 'info');
          break;
        }
        case 'kept':
          log(of(l.who, ['fight.kept.you', 'Your careful defence held by {by}, but it takes 10 (2 advantages) to win the attack back: you defend again.'],
            ['fight.kept', '{who}’s careful defence held by {by}, but it takes 10 (2 advantages) to win the attack back: you keep attacking.'], { by: l.by }), 'info');
          break;
        case 'rise':
          w.fights.setInjuries(l.who, fight().fighters.find((f) => f.id === l.who)!.injuries);
          log(of(l.who, ['fight.rise.you', 'You get back on your feet.'], ['fight.rise', '{who} gets back on their feet.']), l.who === 'hero' ? 'you' : 'they');
          break;
        case 'demand': {
          const mine = l.who === 'hero';
          const answer = l.granted
            ? of(l.target, ['fight.yields.you', 'You give up and lay down your weapons.'], ['fight.yields', '{who} gives up and lays down their weapons.'])
            : of(l.target, ['fight.defies.you', 'You won’t give up.'], ['fight.defies', '{who} won’t give up.']);
          log(of(l.who, ['fight.demands.you', 'You tell {foe} to give up.'], ['fight.demands', '{who} tells you to give up.'], { foe: ctx.nameOf(l.target) }), mine ? 'you' : 'they');
          await reveal([{ ...l.roll, label: t('fight.demandroll', '{who}: make them yield', { who: ctx.Name(l.who) }) }], [mine], [answer]);
          log(`${answer.replace(/\.$/, '')}${said(l.roll, l.who, 'Threat')}.`, l.granted === mine ? 'good' : 'bad');
          break;
        }
        case 'end': {
          // Bleeding or burning is no line of its own each round (the director: the repeated "You bleed"); the card
          // says it ("bleeding 2 a round"), and the shock roll it brings says why it was rolled.
          const cause = l.end.notes.includes('bled') ? t('fight.cause.bleed', 'bleeding') : l.end.notes.includes('burned') ? t('fight.cause.fire', 'burning') : '';
          const why = cause ? ` (${cause})` : '';
          if (l.end.rolls.length) await reveal(l.end.rolls.map((r) => ({ ...r, label: `${ctx.Name(l.who)}: ${r.label ?? ''}${r.label === 'Shock roll' ? why : ''}` })), l.end.rolls.map(() => l.who === 'hero'));
          // Each note with the roll that made it, if one did ("knocked out (Shock roll 3D6+1 = 4 < 6)"): the shock
          // roll for staying up or going out, the death roll for bleeding or burning out.
          const rollFor = (n: string) => l.end.rolls.find((r) => (r.label === 'Shock roll') === (n === 'stayed up' || n === 'knocked out'));
          for (const n of l.end.notes) {
            const r = ['stayed up', 'knocked out', 'bleeding stopped', 'bled out', 'burned to death', 'fire out'].includes(n) ? rollFor(n) : undefined;
            const nums = r ? said(r, l.who) : '';
            if (n === 'bled' || n === 'burned') continue;
            if (n === 'stayed up' && !nums) continue;
            const [you, they] = END_NOTE[n] ?? [n, `{who}: ${n}`];
            const through = cause && (n === 'stayed up' || n === 'knocked out') ? t('fight.through', ', weakened by {c}', { c: cause }) : '';
            log(`${of(l.who, [`fight.note.you.${n.replace(/ /g, '')}`, you], [`fight.note.${n.replace(/ /g, '')}`, they])}${through}${nums}.`, n === 'stayed up' ? 'info' : l.who === 'hero' ? 'bad' : 'good');
          }
          break;
        }
        case 'plead': {
          const mine = l.who === 'hero';
          const answer = l.granted
            ? of(l.who, ['fight.spared.you', '{foe} lowers their weapon and lets you yield.'], ['fight.spared.they', 'You let {who} yield.'], { foe: ctx.Name(foeId) })
            : of(l.who, ['fight.refused.you', '{foe} won’t hear of it.'], ['fight.refused.they', '{who} begs; you fight on.'], { foe: ctx.Name(foeId) });
          log(of(l.who, ['fight.pleads.you', 'You ask to yield.'], ['fight.pleads', '{who} asks to yield.']), mine ? 'you' : 'they');
          await reveal([{ ...l.roll, label: t('fight.plearoll', '{who}: plea', { who: ctx.Name(l.who) }) }], [mine], [answer]);
          log(`${answer.replace(/\.$/, '')}${said(l.roll, l.who, 'Plea')}.`, l.granted ? 'info' : 'bad');
          if (l.granted && mine) w.fights.noteYield(foeId);
          break;
        }
        case 'mercy':
          await settle(w);
          w.figures.play(l.who, 'finish');
          if (quick()) await sleep(1300);
          log(of(l.who, ['fight.mercy.you', 'You give {target} the killing stroke.'], ['fight.mercy', '{who} gives {target} the killing stroke.'], { target: ctx.nameOf(l.target) }), l.who === 'hero' ? 'good' : 'bad');
          break;
        case 'tend': {
          // Tending someone down: kneel, the Healing roll, what it did.
          await settle(w);
          const mine = l.who === 'hero';
          const what = t(`fight.tended.${l.did}`, TENDED[l.did]);
          const verb = of(l.who, ['fight.tend.you', 'You tend {target}'], ['fight.tends', '{who} tends {target}'], { target: ctx.nameOf(l.target) });
          if (l.roll && !quick()) await reveal([{ ...l.roll, label: t('fight.tendroll', '{who}: Healing', { who: ctx.Name(l.who) }) }], [mine], [`${cap(what)}.`]);
          const rollText = !l.roll ? '' : `: ${mine || ctx.level().foeExact ? `${poolText(l.rollWhy!)} = ` : ''}${l.roll.total}`;
          log(`${verb}${rollText}: ${what}.`, l.did === 'failed' || l.did === 'nothing' ? 'bad' : 'good');
          const f = fight().fighters.find((x) => x.id === l.target);
          if (f) {
            w.fights.setInjuries(l.target, f.injuries);
            if (l.did === 'woke') w.figures.motions.delete(l.target);
          }
          cards(ctx);
          break;
        }
        case 'over':
          log(l.winner === 0 ? t('fight.won', 'You have won.') : l.winner >= 1 ? t('fight.lost', 'You are beaten.') : t('fight.nobody', 'No one is left standing.'), l.winner === 0 ? 'good' : 'bad');
          break;
      }
      // Injuries show on the bodies and the cards as they happen (lying down when out).
      if (l.k === 'attack' || l.k === 'shot' || l.k === 'end' || l.k === 'mercy') {
        for (const f of fight().fighters) w.fights.setInjuries(f.id, f.injuries);
        cards(ctx);
      }
      flushRolls();
    }
    aside = false;
    await settle(w);
  }

  return {
    log,
    show,
    rolls: reveal,
    said,
    reset() {
      logEl.replaceChildren();
      stash = [];
      lastLine = null;
    },
  };
}
