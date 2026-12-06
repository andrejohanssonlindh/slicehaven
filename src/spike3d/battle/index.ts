import { FIGHT_MINDS, styleFor } from '../../content/combat';
import { SPELLS } from '../../content/magic';
import { magicRules } from '../fight/magic';
import { THINGS } from '../../content/things';
import { WOUND_TABLES } from '../../content/wounds';
import {
  type Choice, type Fight, type FightRules, type LogLine, ROUND_SECONDS, acceptYield, canAct, meleeFoes, nearestFoe, refuseYield, resolveRound, startFight,
} from '../../core/combat';
import { chooseFor, type Style, wantsToYield } from '../../core/fightmind';
import { windStrength } from '../../core/ranged';
import { Rng } from '../../core/rng';
import { thingName } from '../../core/world3d/actions';
import type { MotionAct } from '../../core/world3d/motion';
import type { SpikeWorld } from '../../engine3d/world';
import type { BattleSide } from '../../engine3d/world/battles';
import { t } from '../../i18n';
import { groundNear, personFighter } from '../fight/fighters';
import { TENDED, hitWord, spellNotes } from '../fight/words';
import { ASPECTS } from '../../core/filaments';

/**
 * A battle on the page (plan B8c): two bands (or more) fight while the hero looks on. The world noticed it
 * (`world.battles`, when one of a band saw one of its foes); here every round is chosen by each fighter's own style
 * (`content/combat/styles/`), resolved by the rules (`core/combat.ts`, sub-fights and all) and played out in the world
 * over a round's seconds (`ROUND_SECONDS`): everyone walks at once, then the blows fall sub-fight by sub-fight, what a
 * blow did floating up. A small panel says who is still standing, the round, and what happened; Pause, a faster speed,
 * and Watch (the view follows the battle) or Follow me. When one side is left, OK ends it and the world goes on.
 */

/** Packed earth: the ground's difficulty to run on (a map's ground per spot comes later). */
const GROUND = 6;
/** How near the hero must be to anyone in a battle to join it, metres. */
const JOIN_REACH = 50;
/** The speeds a battle can play at (a round in `ROUND_SECONDS / speed` real seconds). */
const SPEEDS = [1, 2, 4];

export interface BattleUI {
  /** A battle starts between these sides (from `world.battles.onBattle`). */
  begin(sides: BattleSide[]): void;
  readonly on: boolean;
  /** Is this person fighting in the battle going on? */
  has(id: string): boolean;
  /** The side this person fights on (its name), if they are in the battle. */
  sideOf(id: string): string | null;
  /**
   * The hero joins (B8e): at the start of the next round the battle is handed over to the fight page
   * (`onJoin`), which plays it from then on with the hero choosing; this panel hides. `side`: the side they join.
   */
  join(side: number): void;
  /** Where the battle goes when the hero joins (set by the page). */
  onJoin: (h: BattleHandover, side: number) => void;
  /** The hero got away from a battle they were in: it goes on here without them. */
  resume(h: BattleHandover): void;
}

/** A battle as handed between this panel and the fight page (B8e): the fight, everyone's style and name, the sides. */
export interface BattleHandover {
  fight: Fight;
  styles: Map<string, Style>;
  names: Map<string, string>;
  sides: BattleSide[];
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Attack = Extract<LogLine, { k: 'attack' }>;
type Shot = Extract<LogLine, { k: 'shot' }>;
type Cast = Extract<LogLine, { k: 'cast' }>;

export function makeBattle(world: () => SpikeWorld, save: () => void): BattleUI {
  const root = document.createElement('div');
  root.id = 'battle';
  root.hidden = true;
  root.innerHTML = '<div class="head"><b class="title"></b><span class="round"></span></div><div class="sides"></div><div class="ctl"></div><div class="log"></div>';
  (document.getElementById('stage') ?? document.body).appendChild(root);
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const titleEl = q('.title'), roundEl = q('.round'), sidesEl = q('.sides'), ctlEl = q('.ctl'), logEl = q('.log');

  /** The controls, made once (a round redraws only their words). */
  const button = (move: string, act: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.move = move;
    b.addEventListener('click', act);
    ctlEl.appendChild(b);
    return b;
  };
  const ctl = {
    pause: button('pause', () => { paused = !paused; draw(); }),
    speed: button('speed', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; draw(); }),
    ok: button('ok', () => end()),
    watch: button('watch', () => { const w = world(); w.fights.watching = !w.fights.watching; w.follow = true; draw(); }),
  };
  /** Join a side (one button per side, made as the battle begins). */
  const joinEl = document.createElement('div');
  joinEl.className = 'join';
  ctlEl.after(joinEl);

  let fight: Fight | null = null;
  let sides: BattleSide[] = [];
  let paused = false;
  let speed = 1;
  let over = false;
  /** The side the hero asked to join (taken at the next round's start). */
  let joining: number | null = null;
  const styles = new Map<string, Style>();
  const names = new Map<string, string>();
  const rng = Rng.fromSeed(`battle:${Date.now()}`);
  // What stands between two people for a shot comes from the world (B8d): trunks and houses stop it, low walls cover.
  const rules: FightRules = { tables: WOUND_TABLES, ground: GROUND, lineOf: (a, b) => world().sight.shotLine(a, b), ...magicRules(world) };
  const Name = (id: string) => { const n = names.get(id) ?? id; return n.charAt(0).toUpperCase() + n.slice(1); };
  const thing = (id: string) => {
    const k = world().gear.thingKind(id);
    return k && THINGS.has(k) ? thingName(THINGS.get(k)) : t('fight.aweapon', 'weapon');
  };
  /** Wait real time, scaled by the speed, and held while paused. */
  async function wait(seconds: number): Promise<void> {
    let left = seconds * 1000;
    while (left > 0 || paused) {
      await sleep(50);
      if (!paused) left -= 50 * speed;
      if (!fight) return;
    }
  }

  function log(text: string, kind: 'info' | 'hit' | 'down' | 'good' = 'info'): void {
    const p = document.createElement('p');
    p.className = kind;
    p.textContent = text;
    logEl.appendChild(p);
    while (logEl.childElementCount > 60) logEl.firstElementChild?.remove();
    logEl.scrollTop = logEl.scrollHeight;
  }

  /** Words rising over someone and fading: red for a hit, pale for a miss. */
  function float(id: string, text: string, kind: 'hit' | 'miss'): void {
    const stage = document.getElementById('stage');
    const at = world().figures.screenOf(id);
    if (!stage || !at) return;
    const f = document.createElement('div');
    f.className = `fight-float ${kind}`;
    f.textContent = text;
    f.style.left = `${at.x * 100}%`;
    f.style.top = `${at.y * 100}%`;
    stage.appendChild(f);
    setTimeout(() => f.remove(), 1900);
  }

  function draw(): void {
    if (!fight) return;
    roundEl.textContent = over ? t('battle.over', 'over') : t('battle.round', 'round {r}', { r: fight.round });
    sidesEl.replaceChildren(...sides.map((s, i) => {
      const line = document.createElement('div');
      line.className = `side s${i}`;
      const standing = fight!.fighters.filter((f) => f.side === i && canAct(f)).length;
      const b = document.createElement('b');
      b.textContent = `${s.name} ${standing}/${s.ids.length}`;
      line.appendChild(b);
      for (const id of s.ids) {
        const f = fight!.fighters.find((x) => x.id === id)!;
        const span = document.createElement('span');
        span.textContent = Name(id);
        span.className = f.injuries.dead ? 'dead' : f.yielded ? 'yielded' : !canAct(f) ? 'out' : '';
        line.appendChild(span);
      }
      return line;
    }));
    const w = world();
    ctl.ok.hidden = !over;
    ctl.pause.hidden = ctl.speed.hidden = over;
    ctl.pause.textContent = paused ? t('battle.go', '▶ Go on') : t('battle.pause', '⏸ Pause');
    ctl.speed.textContent = t('battle.speed', 'Speed {s}×', { s: speed });
    ctl.watch.textContent = w.fights.watching ? t('battle.followme', 'Follow me') : t('battle.watch', 'Watch');
    // Join a side (B8e): not once it is over, nor knocked out, nor when it is too far off to reach.
    const hurt = w.fights.injuriesOf('hero');
    const near = fight.fighters.some((f) => { const at = w.fights.fighterAt(f.id); return !!at && Math.hypot(at.x - w.hero.x, at.z - w.hero.z) <= JOIN_REACH; });
    joinEl.hidden = over || !!hurt?.out || !!hurt?.dead;
    joinEl.replaceChildren(...sides.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.move = `join:${i}`;
      b.disabled = !near || joining !== null;
      b.textContent = joining === i ? t('battle.joining', 'Joining {side}…', { side: s.name }) : t('battle.joinside', 'Join {side}', { side: s.name });
      b.title = near ? '' : t('battle.toofar', 'Too far off: come nearer');
      b.addEventListener('click', () => { joining = i; paused = false; draw(); });
      return b;
    }));
  }

  /** Who answers an offer to yield: the foe they are fighting (else the nearest), by their style. */
  function answerYields(): void {
    if (!fight) return;
    for (const f of fight.fighters) {
      const style = styles.get(f.id);
      if (!style || !canAct(f) || fight.winner !== null || !wantsToYield(fight, f.id, style, FIGHT_MINDS, rng)) continue;
      const foe = meleeFoes(fight, f)[0] ?? nearestFoe(fight, f);
      if (!foe) continue;
      if (styles.get(foe.id)?.spares ?? true) {
        const r = acceptYield(fight, f.id, rng);
        fight = r.fight;
        for (const l of r.log) if (l.k === 'drop') world().gear.dropAt(l.who, l.item, l.at.x, l.at.z);
        log(t('battle.yields', '{who} throws down their weapon and yields; {foe} lets them.', { who: Name(f.id), foe: Name(foe.id) }), 'good');
      } else {
        fight = refuseYield({ ...fight, offer: f.id }, f.id);
        log(t('battle.refused', '{who} asks to yield; {foe} fights on.', { who: Name(f.id), foe: Name(foe.id) }), 'info');
      }
    }
  }

  /** One exchange played out in the world: the blow, the parry or the flinch, what it did floating up. */
  async function exchange(l: Attack): Promise<void> {
    const w = world();
    const blow: MotionAct = l.with === 'thrust' ? 'thrust' : 'strike';
    const hitAt = w.figures.motionTiming(l.who, blow)?.contact ?? 0.35;
    w.figures.play(l.who, blow);
    const meet: MotionAct | null = !l.hit && l.how !== 'none' ? l.how : null;
    if (meet) {
      const lead = Math.max(0, hitAt - (w.figures.motionTiming(l.target, meet)?.contact ?? 0));
      setTimeout(() => w.figures.play(l.target, meet), (lead * 1000) / speed);
    }
    await sleep((hitAt * 1000) / speed);
    if (!l.hit) {
      float(l.target, t(`battle.miss.${l.how}`, { parry: 'parried', block: 'blocked', dodge: 'dodged', none: 'missed' }[l.how]), 'miss');
      log(t('battle.misses', '{who} strikes at {target}: {how}.', { who: Name(l.who), target: Name(l.target), how: t(`battle.miss.${l.how}`, { parry: 'parried', block: 'blocked', dodge: 'dodged', none: 'missed' }[l.how]) }));
      return;
    }
    const r = l.result;
    if (!r) return;
    const after = r.after;
    w.fights.setInjuries(l.target, after);
    if (!after.out && !after.dead && !after.short.includes('fall') && r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
    const word = hitWord(r, l.type ?? 'cut');
    float(l.target, word, 'hit');
    const fate = after.dead ? t('battle.killed', ' {who} falls dead.', { who: Name(l.target) }) : '';
    log(t('battle.hits', '{who} hits {target}: {word}.', { who: Name(l.who), target: Name(l.target), word }) + fate, after.dead ? 'down' : 'hit');
  }

  /** A shot played out: the shooter looses, the arrow (or the thrown weapon) flies, the target dodges or is hit. */
  async function volley(l: Shot): Promise<void> {
    const w = world();
    const from = w.fights.fighterAt(l.who), to = w.fights.fighterAt(l.target);
    if (!from || !to) return;
    w.figures.play(l.who, 'thrust');
    await sleep(250 / speed);
    const kind = l.thrown ? 'thrown' : weaponSkill(l.who) === 'Armborst' ? 'bolt' : 'arrow';
    if (l.thrown) w.gear.dropAt(l.who, l.item, from.x, from.z);
    const flight = w.missiles.fly(from, l.hit ? to : l.lands, kind, speed, !l.hit && !l.thrown);
    // A miss the defence made (it beat the difficulty) is a dodge or a block; else the arrow simply went wide.
    const saved = !l.hit && l.how !== 'none' && (l.defend?.total ?? 0) > l.need.total;
    if (saved) setTimeout(() => w.figures.play(l.target, l.how as MotionAct), 120 / speed);
    await flight;
    if (l.thrown) w.gear.dropAt(l.who, l.item, l.lands.x, l.lands.z);
    if (!l.hit) {
      const how = !saved ? t('battle.shot.wide', 'wide') : t(`battle.miss.${l.how}`, { parry: 'parried', block: 'blocked', dodge: 'dodged', none: 'missed' }[l.how]);
      float(l.target, how, 'miss');
      log(t('battle.shotmiss', '{who} shoots at {target}: {how}.', { who: Name(l.who), target: Name(l.target), how }));
      return;
    }
    const r = l.result;
    if (!r) return;
    w.fights.setInjuries(l.target, r.after);
    if (!r.after.out && !r.after.dead && !r.after.short.includes('fall') && r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
    const word = hitWord(r, l.type ?? 'thrust');
    float(l.target, word, 'hit');
    const fate = r.after.dead ? t('battle.killed', ' {who} falls dead.', { who: Name(l.target) }) : '';
    log(t('battle.shothit', '{who} shoots {target}: {word}.', { who: Name(l.who), target: Name(l.target), word }) + fate, r.after.dead ? 'down' : 'hit');
  }

  /** A spell cast (B9): the caster's hands go up; failed, the flow discharges on them; done, a dart of flame flies. */
  async function spell(l: Cast): Promise<void> {
    const w = world();
    const name = t(`spell.${l.spell}.name`, SPELLS[l.spell]?.name ?? l.spell);
    w.figures.play(l.who, 'thrust');
    await sleep(300 / speed);
    if (!l.ok) {
      const row = l.dissipation?.row;
      w.fights.setInjuries(l.who, fight!.fighters.find((f) => f.id === l.who)?.injuries ?? w.fights.injuriesOf(l.who)!);
      if (row?.blaze) {
        const at = w.fights.fighterAt(l.who);
        if (at) w.effects.blazeAt({ x: at.x, z: at.z, house: null, level: 0 }, row.blaze);
      }
      float(l.who, t('battle.castfail', 'the flow breaks'), 'miss');
      log(t('battle.castfails', '{who} tries {spell}, and the flow breaks loose on them.', { who: Name(l.who), spell: name }), 'info');
      return;
    }
    const sp = SPELLS[l.spell];
    const from = w.fights.fighterAt(l.who), to = w.fights.fighterAt(l.target);
    if (!l.hit && l.defend && !l.resist) setTimeout(() => w.figures.play(l.target, 'dodge'), 120 / speed);
    const tint = ASPECTS.find((a) => a.id === sp?.aspect)?.color;
    if (!l.also && from && to && l.target !== l.who && (sp?.fight?.reach ?? 0) > 2) await w.missiles.fly(from, to, sp?.aspect === 'pyro' ? 'fire' : 'spell', speed * 1.4, false, tint);
    if (!l.hit) {
      const how = l.resist ? t('battle.resisted', 'resisted') : t('battle.miss.dodge', 'dodged');
      float(l.target, how, 'miss');
      log(t('battle.castmiss2', '{who} casts {spell} at {target}: {how}.', { who: Name(l.who), spell: name, target: Name(l.target), how }));
      return;
    }
    if (l.pushed) w.fights.moveFighter(l.target, l.pushed.x, l.pushed.z);
    const notes = spellNotes(l.notes, true);
    const r = l.result;
    if (!r) {
      w.fights.setInjuries(l.target, fight!.fighters.find((f) => f.id === l.target)?.injuries ?? w.fights.injuriesOf(l.target)!);
      if (notes.length) float(l.target, notes[0], sp?.fight?.on === 'foe' ? 'hit' : 'miss');
      const on = l.target === l.who ? t('battle.onself', 'themselves') : Name(l.target);
      log(t('battle.castdid', '{who} casts {spell} on {target}: {what}.', { who: Name(l.who), spell: name, target: on, what: notes.join(', ') || t('fight.castdone', 'it takes') }), 'good');
      return;
    }
    w.fights.setInjuries(l.target, r.after);
    if (!r.after.out && !r.after.dead && !r.after.short.includes('fall') && r.net > 0) w.figures.play(l.target, r.serious || r.fatigue >= 3 ? 'stagger' : 'flinch');
    const word = hitWord(r, 'burn');
    float(l.target, word, 'hit');
    const fate = r.after.dead ? t('battle.killed', ' {who} falls dead.', { who: Name(l.target) }) : '';
    log(t('battle.casthit', '{who} flings {spell} at {target}: {word}.', { who: Name(l.who), spell: name, target: Name(l.target), word }) + fate, r.after.dead ? 'down' : 'hit');
  }

  /** The combat skill of what someone holds now (a crossbow's bolt looks shorter than an arrow). */
  function weaponSkill(id: string): string {
    const f = fight?.fighters.find((x) => x.id === id);
    return f?.weapon?.weapon?.skill ?? '';
  }

  /** Show a round in the world: everyone walks at once, then the blows sub-fight by sub-fight, then who went down. */
  async function show(lines: LogLine[]): Promise<void> {
    const w = world();
    const start = performance.now();
    const applied = new Set<LogLine>();
    for (const l of lines) {
      if (l.k === 'move') w.fights.moveFighter(l.who, l.to.x, l.to.z);
      else if (l.k === 'retreat') { w.fights.moveFighter(l.who, l.to.x, l.to.z); log(t('battle.retreats', '{who} breaks off.', { who: Name(l.who) })); }
      else if (l.k === 'pickUp') { w.gear.takeUp(l.who, l.item); log(t('battle.picksup', '{who} picks up the {thing}.', { who: Name(l.who), thing: thing(l.item) })); }
      else if (l.k === 'draw') {
        // A bow let fall to draw a blade (B8d): the drop comes just before.
        const i = lines.indexOf(l), before = lines[i - 1];
        if (before?.k === 'drop' && before.who === l.who) { w.gear.dropAt(before.who, before.item, before.at.x, before.at.z); applied.add(before); }
        w.gear.drawCarried(l.who, l.item);
        log(t('battle.draws', '{who} draws a {thing}.', { who: Name(l.who), thing: thing(l.item) }));
      } else if (l.k === 'load' && !l.ok) log(t('battle.fumbles', '{who} fumbles the reload.', { who: Name(l.who) }));
    }
    // Walking takes most of a round when far; blows fall once the walkers are near where they were going.
    const ids = fight!.fighters.map((f) => f.id);
    for (let k = 0; k < 40 && ids.some((id) => w.fights.fighterMoving(id)); k++) await wait(0.1);
    for (const l of lines) {
      switch (l.k) {
        case 'open': if (l.ids) log(t('battle.meet', '{a} and {b} cross blades.', { a: Name(l.ids[0]), b: Name(l.ids[1]) })); break;
        case 'join': log(t('battle.join', '{who} joins in against {foe}.', { who: Name(l.who), foe: Name(l.foe) })); break;
        case 'split': log(t('battle.split', '{who} draws {foe} off.', { who: Name(l.who), foe: Name(l.foe) })); break;
        case 'attack': await exchange(l); await wait(0.45); break;
        case 'shot': await volley(l); await wait(0.3); break;
        case 'cast': await spell(l); await wait(0.3); break;
        case 'drop': if (applied.has(l)) break; w.gear.dropAt(l.who, l.item, l.at.x, l.at.z); log(t('battle.drops', '{who} drops the {thing}.', { who: Name(l.who), thing: thing(l.item) })); break;
        case 'tend': {
          const f = fight!.fighters.find((x) => x.id === l.target);
          if (f) w.fights.setInjuries(l.target, f.injuries);
          if (l.did === 'woke') w.figures.motions.delete(l.target);
          log(t('battle.tend', '{who} tends {target}: {what}.', { who: Name(l.who), target: Name(l.target), what: t(`fight.tended.${l.did}`, TENDED[l.did]) }), l.did === 'failed' ? undefined : 'good');
          break;
        }
        case 'mercy': w.figures.play(l.who, 'finish'); log(t('battle.mercy', '{who} kills {target} where they lie.', { who: Name(l.who), target: Name(l.target) }), 'down'); break;
        case 'end':
          if (l.end.notes.includes('knocked out')) log(t('battle.out', '{who} is knocked out.', { who: Name(l.who) }), 'down');
          if (l.end.notes.includes('bled out')) log(t('battle.bledout', '{who} bleeds out: they are dying.', { who: Name(l.who) }), 'down');
          break;
        case 'rise': log(t('battle.rise', '{who} gets back up.', { who: Name(l.who) })); break;
        default: break;
      }
    }
    for (const f of fight!.fighters) w.fights.setInjuries(f.id, f.injuries);
    // The rest of the round's seconds.
    const spent = ((performance.now() - start) / 1000) * speed;
    if (spent < ROUND_SECONDS) await wait(ROUND_SECONDS - spent);
  }

  /** Those of the bands who came up since it began join it, on their side (they arrived late at the horn). */
  function joinLate(): void {
    const w = world();
    if (!fight) return;
    for (const { id, side } of w.battles.latecomers(sides, new Set(fight.fighters.map((f) => f.id)))) {
      const at = w.fights.fighterAt(id), p = w.talking.talkPerson(id);
      if (!at || !p) continue;
      w.fights.joinBattle(id, side);
      names.set(id, p.name);
      styles.set(id, styleFor(p.tags, p.fights));
      fight.fighters.push({ ...personFighter(w, id, w.acting.sheetOf(id), at), side });
      sides[side] = { ...sides[side], ids: [...sides[side].ids, id] };
      log(t('battle.arrives', '{who} comes up and joins {band}.', { who: p.name, band: sides[side].name }), 'info');
    }
  }

  /** Hand the battle to the fight page: the hero is in it now (B8e). */
  function handOver(side: number): void {
    const h: BattleHandover = { fight: fight!, styles: new Map(styles), names: new Map(names), sides: sides.map((s) => ({ ...s, ids: [...s.ids] })) };
    fight = null;
    joining = null;
    root.hidden = true;
    api.onJoin(h, side);
  }

  /** Play rounds until one side is left. */
  async function run(): Promise<void> {
    while (fight && fight.winner === null) {
      const w = world();
      for (const f of fight.fighters) {
        const at = w.fights.fighterAt(f.id);
        if (at) { f.x = at.x; f.z = at.z; }
      }
      if (joining !== null) return handOver(joining);
      // (Before any plea is answered: a band about to give up may see its friends come up.)
      joinLate();
      answerYields();
      if (fight.winner !== null) break;
      rules.wind = windStrength(w.weather.windForce);
      const choices: Record<string, Choice> = {};
      for (const f of fight.fighters) {
        const style = styles.get(f.id);
        if (style && canAct(f)) choices[f.id] = chooseFor(fight, f.id, style, FIGHT_MINDS, rng, undefined, rules);
      }
      const r = resolveRound(fight, choices, rules, rng);
      fight = r.fight;
      draw();
      await show(r.log);
      save();
      draw();
    }
    if (!fight) return;
    if (joining !== null) return handOver(joining);
    over = true;
    const won = sides[fight.winner ?? -1];
    log(won ? t('battle.won', '{side} have won.', { side: won.name }) : t('battle.nobody', 'No one is left standing.'), 'good');
    draw();
  }

  /** The battle is over (OK): the world goes on; the knocked out lie there till they come round. */
  function end(): void {
    const w = world();
    if (fight) for (const f of fight.fighters) {
      w.fights.setInjuries(f.id, { ...f.injuries, short: [], shockDue: false, blinded: false });
      if (f.yielded) w.battles.yielded.add(f.id);
    }
    w.fights.endFight();
    fight = null;
    root.hidden = true;
    save();
  }

  function begin(s: BattleSide[]): void {
    const w = world();
    if (fight || w.fights.inFight || s.length < 2) return;
    sides = s;
    over = false;
    paused = false;
    styles.clear();
    names.clear();
    w.fights.beginBattle(s.map((x) => x.ids));
    const fighters = s.flatMap((side, i) => side.ids.flatMap((id) => {
      const at = w.fights.fighterAt(id);
      const p = w.talking.talkPerson(id);
      if (!at || !p) return [];
      names.set(id, p.name);
      styles.set(id, styleFor(p.tags, p.fights));
      return [{ ...personFighter(w, id, w.acting.sheetOf(id), at), side: i }];
    }));
    w.gear.showHeld();
    fight = startFight(fighters);
    const mid = w.fights.battleMiddle() ?? { x: 0, z: 0 };
    fight.ground = groundNear(w, mid.x, mid.z);
    logEl.replaceChildren();
    titleEl.textContent = t('battle.title', '⚔ {a} against {b}', { a: s[0].name, b: s.slice(1).map((x) => x.name).join(', ') });
    log(t('battle.begins', 'A fight breaks out: {a} against {b}.', { a: s[0].name, b: s.slice(1).map((x) => x.name).join(', ') }), 'info');
    root.hidden = false;
    draw();
    void run();
  }

  function resume(h: BattleHandover): void {
    fight = h.fight;
    sides = h.sides;
    styles.clear();
    names.clear();
    for (const [k, v] of h.styles) styles.set(k, v);
    for (const [k, v] of h.names) names.set(k, v);
    over = false;
    paused = false;
    joining = null;
    world().fights.beginBattle(sides.map((x) => x.ids));
    log(t('battle.youleave', 'You get away; the fight goes on without you.'), 'info');
    root.hidden = false;
    draw();
    void run();
  }

  const api: BattleUI = {
    begin,
    get on() { return fight !== null; },
    has: (id) => !!fight?.fighters.some((f) => f.id === id),
    sideOf: (id) => { const f = fight?.fighters.find((x) => x.id === id); return f ? sides[f.side]?.name ?? null : null; },
    join: (side) => { joining = side; paused = false; draw(); },
    onJoin: () => {},
    resume,
  };
  return api;
}
