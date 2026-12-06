import { type AttackTactic, type DefenceTactic, beaten, meleeFoes } from '../../../core/combat';
import { ANSWER_ATTACK, ANSWER_DEFENCE, type FightDoing, type FightLine, lean, orderedFoe, usableAttack, weighted } from '../../../core/fightmind';

/**
 * The main action and the defence: strike with a tactic, defend with one, or break off. Tactics are picked by
 * weight; someone who knows the foe's tactic leans to the answer unless the line says "lean": false.
 * { "do": "strike", "weights": { "standard": 3, "quick": 2, "powerful": 2 } }.
 */
const weightsOf = <T extends string>(line: FightLine, all: readonly T[]): Record<T, number> => {
  const w = (line.weights ?? {}) as Partial<Record<T, number>>;
  return Object.fromEntries(all.map((t) => [t, w[t] ?? 0])) as Record<T, number>;
};
const anyWeight = (w: Record<string, number>) => Object.values(w).some((v) => v > 0);

const doings: FightDoing[] = [
  {
    id: 'strike',
    about: 'Strike, with a tactic picked by "weights" (standard, quick, powerful, group: at all of several); leans to the answer if they know the defence. Alone against several, the most beaten of them (with "at": "target", the foe an order names, if in reach).',
    keys: ['weights', 'lean', 'at'],
    fills: 'main',
    choose: (line, view) => {
      const { fight, me, known, rng } = view;
      const foes = meleeFoes(fight, me);
      let w = usableAttack(me, weightsOf<AttackTactic>(line, ['standard', 'quick', 'powerful', 'group']), foes.length);
      if (known?.defend && line.lean !== false) w = lean(w, ANSWER_ATTACK[known.defend]);
      if (!anyWeight(w)) return null;
      const attack = weighted(w, rng);
      // (Alone against several: the one closest to giving way.)
      // ("at": "target": the foe an order names, if they are one of those in reach.)
      const named = orderedFoe(view, line);
      const target = named && foes.some((f) => f.id === named.id) ? named.id
        : foes.length >= 2 && attack !== 'group' ? foes.slice().sort((a, b) => beaten(b) - beaten(a))[0].id : undefined;
      return { attack, ...(target ? { target } : {}) };
    },
  },
  {
    id: 'defend',
    about: 'Defend, with a tactic picked by "weights" (standard, defensive, counter); leans to the answer if they know the blow.',
    keys: ['weights', 'lean'],
    fills: 'defence',
    choose: (line, { known, rng }) => {
      let w = weightsOf<DefenceTactic>(line, ['standard', 'defensive', 'counter']);
      if (known?.attack && line.lean !== false) w = lean(w, ANSWER_DEFENCE[known.attack]);
      return anyWeight(w) ? { defend: weighted(w, rng) } : null;
    },
  },
  {
    id: 'retreat',
    about: 'As the attacker, break off: step back out of the melee instead of striking.',
    keys: [],
    fills: 'main',
    choose: (_line, { role }) => (role === 'attacker' ? { retreat: true } : null),
  },
];

export default doings;
