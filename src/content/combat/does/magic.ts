import { type Fighter, canAct, castWhy, castable, foesOf, meleeFoes } from '../../../core/combat';
import { type FightDoing, orderedFoe } from '../../../core/fightmind';

/**
 * Casting in a fight (plan B9): { "do": "cast" } (main). Does nothing for someone who knows no spell that can be cast
 * in a fight, so the line can stand at the top of any style. They cast at a foe in their melee if they are in one,
 * else at the nearest foe in reach and in sight; never where the flow is dead.
 */
const far = (a: Fighter, b: Fighter) => Math.hypot(a.x - b.x, a.z - b.z);

const doings: FightDoing[] = [
  {
    id: 'cast',
    about: 'Cast a spell that can be cast in a fight at a foe: one in their melee first, else the nearest in reach and in sight. "at": "target": only at the foe an order names.',
    keys: ['at'],
    fills: 'main',
    choose: (line, view) => {
      const { fight, me, rules } = view;
      if (!me.spells?.length || !rules?.spells) return null;
      const named = orderedFoe(view, line);
      if (line.at === 'target' && !named) return null;
      const foes = named ? [named] : [...meleeFoes(fight, me), ...foesOf(fight, me).filter(canAct).sort((a, b) => far(me, a) - far(me, b))];
      for (const t of foes) {
        const spell = castable(me, t, rules).find((id) => castWhy(me, rules.spells![id], rules));
        if (spell) return { cast: { spell, target: t.id } };
      }
      return null;
    },
  },
];

export default doings;
