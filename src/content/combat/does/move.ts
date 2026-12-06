import { ADJACENT, MAX_AGAINST, PICKUP_REACH, WALK, type Fight, type Fighter, canAct, foesOf, meleeOf } from '../../../core/combat';
import { type FightDoing, orderedFoe } from '../../../core/fightmind';

/** How a fighter picks whom to go for among several foes (B8c): `nearest`; `help` a friend already fighting (to outnumber); `free` a foe nobody is on. */
export const PICKS = ['nearest', 'help', 'free'] as const;
type Pick = (typeof PICKS)[number];

const far = (a: Fighter, b: Fighter) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * The foe to go for. `help`: of foes in a sub-fight with a friend, where fewer than four of us are, the nearest (a few
 * metres further is worth it); `free`: of foes in no sub-fight, the nearest. Else, or none such, the nearest.
 */
export function pickFoe(fight: Fight, me: Fighter, pick: Pick): Fighter | null {
  const foes = foesOf(fight, me).filter(canAct).sort((a, b) => far(me, a) - far(me, b));
  if (!foes.length) return null;
  const nearest = foes[0];
  const slack = (o: Fighter) => far(me, o) <= far(me, nearest) + 8;
  if (pick === 'help') {
    const helped = foes.find((o) => {
      const m = meleeOf(fight, o.id);
      if (!m || !slack(o)) return false;
      const ours = m.ids.filter((id) => fight.fighters.find((f) => f.id === id)?.side === me.side).length;
      const theirs = m.ids.length - ours;
      return theirs === 1 && ours < MAX_AGAINST;
    });
    if (helped) return helped;
  }
  if (pick === 'free' || pick === 'help') {
    const loose = foes.find((o) => !meleeOf(fight, o.id) && slack(o));
    if (loose) return loose;
  }
  return nearest;
}

/**
 * The side action: close in on the nearest foe (stopping just within reach), pick up a weapon lying near, or stand.
 * { "do": "closeIn", "run": true } runs when the foe is further than a walk; { "do": "pickUp", "within": 3 }.
 */
const doings: FightDoing[] = [
  {
    id: 'closeIn',
    about: 'Walk (or, with "run": true, run when far) towards a foe, stopping within reach: the nearest, or with "pick" one a friend is fighting ("help") or one nobody is on ("free"), or with "at": "target" the one an order names. Nothing if already in a melee.',
    keys: ['run', 'pick', 'at'],
    fills: 'side',
    choose: (line, view) => {
      const { fight, me } = view;
      const pick = (PICKS as readonly string[]).includes(String(line.pick)) ? (line.pick as Pick) : 'nearest';
      // ("at": "target": the foe an order names, or nothing.)
      const foe = line.at === 'target' ? orderedFoe(view, line) : pickFoe(fight, me, pick);
      if (!foe || meleeOf(fight, me.id)) return null;
      const d = Math.hypot(foe.x - me.x, foe.z - me.z);
      if (d <= ADJACENT) return null;
      const k = (d - ADJACENT * 0.75) / d;
      return { move: { x: me.x + (foe.x - me.x) * k, z: me.z + (foe.z - me.z) * k, run: line.run === true && d > WALK + ADJACENT } };
    },
  },
  {
    id: 'pickUp',
    about: 'Empty-handed, pick up the nearest weapon lying within reach (3 m, or "within" metres; further, they walk to it first).',
    keys: ['within'],
    fills: 'side',
    choose: (line, { fight, me }) => {
      if (me.weapon) return null;
      const reach = typeof line.within === 'number' ? line.within : PICKUP_REACH;
      const near = fight.ground.filter((g) => g.weapon && Math.hypot(g.x - me.x, g.z - me.z) <= reach).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
      if (!near) return null;
      return Math.hypot(near.x - me.x, near.z - me.z) <= PICKUP_REACH ? { pickUp: near.id } : { move: { x: near.x, z: near.z } };
    },
  },
  { id: 'holdGround', about: 'Stand where they are.', keys: [], fills: 'side', choose: () => ({}) },
];

export default doings;
