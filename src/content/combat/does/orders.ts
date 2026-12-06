import { ADJACENT, RUN, WALK, type Fighter, canAct, foesOf, meleeOf } from '../../../core/combat';
import type { FightDoing } from '../../../core/fightmind';

/**
 * What standing orders use (plan B8f; the orders are in `../orders/`): keep by the leader, go for a foe who comes at
 * the leader, fall back to the leader. Each does nothing without a leader (`FightView.order.leader`), so they are
 * harmless in any style.
 * { "do": "guard", "within": 6 }, { "do": "stayNear", "within": 4 }, { "do": "fallBack" }.
 */
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** A step from `me` towards `to`, stopping `stop` metres short; run when further than a walk (and `run`). */
function stepTo(me: Fighter, to: { x: number; z: number }, stop: number, run: boolean) {
  const d = far(me, to);
  const k = Math.max(0, (d - stop) / d);
  return { move: { x: me.x + (to.x - me.x) * k, z: me.z + (to.z - me.z) * k, run: run && d - stop > WALK } };
}

const doings: FightDoing[] = [
  {
    id: 'guard',
    about: 'Free: go for a foe who is within "within" metres (6) of the leader and not yet in a melee, the nearest to the leader first.',
    keys: ['within'],
    fills: 'side',
    choose: (line, { fight, me, order }) => {
      const at = order?.leader;
      if (!at || meleeOf(fight, me.id)) return null;
      const within = typeof line.within === 'number' ? line.within : 6;
      const foe = foesOf(fight, me).filter((o) => canAct(o) && !meleeOf(fight, o.id) && far(o, at) <= within).sort((a, b) => far(a, at) - far(b, at))[0];
      if (!foe || far(me, foe) <= ADJACENT) return null;
      return stepTo(me, foe, ADJACENT * 0.75, true);
    },
  },
  {
    id: 'stayNear',
    about: 'Free: keep within "within" metres (4) of the leader, walking or running back to them; near enough, nothing (follow it with holdGround so they don’t chase off).',
    keys: ['within'],
    fills: 'side',
    choose: (line, { fight, me, order }) => {
      const at = order?.leader;
      if (!at || meleeOf(fight, me.id)) return null;
      const within = typeof line.within === 'number' ? line.within : 4;
      return far(me, at) <= within ? null : stepTo(me, at, within * 0.6, true);
    },
  },
  {
    id: 'fallBack',
    about: 'Free: go back to the leader (stopping 2 m off); there, or with no leader, step back from the nearest foe. (In a melee, the retreat line breaks off first.)',
    keys: [],
    fills: 'side',
    choose: (_line, { fight, me, order }) => {
      if (meleeOf(fight, me.id)) return null;
      const at = order?.leader;
      if (at && far(me, at) > 3) return stepTo(me, at, 2, true);
      const o = foesOf(fight, me).filter(canAct).sort((a, b) => far(me, a) - far(me, b))[0];
      if (!o) return {};
      const d = Math.max(0.1, far(me, o));
      return { move: { x: me.x + ((me.x - o.x) / d) * RUN, z: me.z + ((me.z - o.z) / d) * RUN, run: true } };
    },
  },
];

export default doings;
