import { ADJACENT, RUN, WALK, type Fight, type Fighter, canAct, foesOf, meleeOf, needsLoading, rangedOf, readyToShoot, shotNeed } from '../../../core/combat';
import { type FightDoing, type FightView, orderedFoe } from '../../../core/fightmind';

/**
 * Shooting and throwing (plan B8d). Each does nothing for someone without a ranged weapon in hand, so the lines can
 * stand at the top of any style: { "do": "shoot" } (main), { "do": "ready" } (nock, load or aim: side),
 * { "do": "keepAway", "within": 5 } (back off from a foe closing in: side), { "do": "drawSidearm", "within": 3 } (let
 * the bow fall and draw a blade when a foe is that close or blades have crossed: side).
 */

const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The foe easiest to hit from here (the lowest difficulty), if any can be shot at all. */
export function easiestShot(fight: Fight, me: Fighter, rules: FightView['rules']): Fighter | null {
  let best: { f: Fighter; need: number } | null = null;
  for (const o of foesOf(fight, me)) {
    if (!canAct(o)) continue;
    const need = shotNeed(fight, me, o, rules ?? {});
    if (need && (!best || need.total < best.need)) best = { f: o, need: need.total };
  }
  return best?.f ?? null;
}

/** The nearest foe who can fight and is in no melee (someone coming for you). */
const nearestLoose = (fight: Fight, me: Fighter): Fighter | null =>
  foesOf(fight, me).filter((o) => canAct(o) && !meleeOf(fight, o.id)).sort((a, b) => far(me, a) - far(me, b))[0] ?? null;

const doings: FightDoing[] = [
  {
    id: 'shoot',
    about: 'Shoot or throw at the foe easiest to hit (the lowest difficulty: near, in the open, not in a melee), if a ranged weapon is ready and they are free. "at": "target": the foe an order names, if there is a shot at them.',
    keys: ['at'],
    fills: 'main',
    choose: (line, view) => {
      const { fight, me, rules } = view;
      if (!readyToShoot(me) || meleeOf(fight, me.id)) return null;
      const named = orderedFoe(view, line);
      if (line.at === 'target') return named && shotNeed(fight, me, named, rules ?? {}) ? { shoot: named.id } : null;
      const t = easiestShot(fight, me, rules);
      return t ? { shoot: t.id } : null;
    },
  },
  {
    id: 'ready',
    about: 'With a ranged weapon, free: nock an arrow or load a bolt if it wants one, else aim (unless "aim": false) when someone can be shot at.',
    keys: ['aim'],
    fills: 'side',
    choose: (line, { fight, me, rules }) => {
      if (!rangedOf(me) || meleeOf(fight, me.id)) return null;
      if (needsLoading(me)) return { load: true };
      if (line.aim === false || !easiestShot(fight, me, rules)) return null;
      return { aim: true };
    },
  },
  {
    id: 'keepAway',
    about: 'With a ranged weapon (or a spell for a fight, B9), free: step (or run) back from a foe coming within "within" metres (5), straight away from them.',
    keys: ['within'],
    fills: 'side',
    choose: (line, { fight, me }) => {
      if ((!rangedOf(me) && !me.spells?.length) || meleeOf(fight, me.id)) return null;
      const within = typeof line.within === 'number' ? line.within : 5;
      const o = nearestLoose(fight, me);
      const d = o ? far(me, o) : Infinity;
      if (!o || d > within || d <= ADJACENT) return null;
      const step = d < within * 0.7 ? RUN : WALK;
      return { move: { x: me.x + ((me.x - o.x) / d) * step, z: me.z + ((me.z - o.z) / d) * step, run: step === RUN } };
    },
  },
  {
    id: 'drawSidearm',
    about: 'Holding a bow or crossbow (or nothing), with a blade carried: draw it when blades have crossed or a foe is within "within" metres (3); a bow in hand is let fall.',
    keys: ['within'],
    fills: 'side',
    choose: (line, { fight, me }) => {
      const r = rangedOf(me);
      if (me.weapon && !r) return null;
      const blade = (me.belt ?? []).find((b) => b.weapon && !b.weapon.ranged);
      if (!blade) return null;
      const within = typeof line.within === 'number' ? line.within : 3;
      const o = nearestLoose(fight, me);
      if (!meleeOf(fight, me.id) && !(o && far(me, o) <= within)) return null;
      return { draw: blade.id };
    },
  },
];

export default doings;
