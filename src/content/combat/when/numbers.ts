import { canAct, foesOf, meleeFoes, outnumbers, meleeOf } from '../../../core/combat';
import type { FightCondition } from '../../../core/fightmind';

/**
 * How the numbers stand (B8c, several fighters): outnumbered in their sub-fight (alone against two or more),
 * outnumbering there, the last one left standing on their side, their side fewer than the foes'.
 * { "when": { "outnumbered": true }, "do": "defend", "weights": { "defensive": 3 } }, { "when": { "alone": true }, "do": "offerYield" }.
 */
const flag = (v: unknown): string | null => (typeof v === 'boolean' ? null : 'give true or false');

const conditions: FightCondition[] = [
  {
    id: 'outnumbered',
    about: 'Alone in their sub-fight against two or more.',
    check: flag,
    holds: (v, view) => (meleeFoes(view.fight, view.me).length >= 2) === v,
  },
  {
    id: 'outnumbering',
    about: 'Two or more of their side against one in their sub-fight (+1D6 on their rolls).',
    check: flag,
    holds: (v, view) => {
      const m = meleeOf(view.fight, view.me.id);
      return (!!m && outnumbers(view.fight, m, view.me.side)) === v;
    },
  },
  {
    id: 'alone',
    about: 'The last on their side still able to fight, with foes still standing.',
    check: flag,
    holds: (v, view) => {
      const friends = view.fight.fighters.filter((f) => f.side === view.me.side && f.id !== view.me.id && canAct(f)).length;
      return (friends === 0 && foesOf(view.fight, view.me).some(canAct)) === v;
    },
  },
  {
    id: 'fewer',
    about: 'Their side has fewer still fighting than the foes have.',
    check: flag,
    holds: (v, view) => {
      const ours = view.fight.fighters.filter((f) => f.side === view.me.side && canAct(f)).length;
      const theirs = foesOf(view.fight, view.me).filter(canAct).length;
      return (ours < theirs) === v;
    },
  },
];

export default conditions;
