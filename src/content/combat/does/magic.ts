import { ADJACENT, WALK, type Fighter, type FightRules, canAct, castWhy, castable, foesOf, meleeFoes } from '../../../core/combat';
import { type SpellBase, caughtBy, helps } from '../../../core/magic';
import { tendNeed } from '../../../core/damage';
import { type FightDoing, orderedFoe } from '../../../core/fightmind';

/**
 * Casting in a fight (plan B9): { "do": "cast" } (main). Does nothing for someone who knows no spell that can be cast
 * in a fight, so the line can stand at the top of any style. They cast at a foe in their melee if they are in one,
 * else at the nearest foe in reach and in sight; never where the flow is dead. `mend` casts for friends; `tend` is its
 * twin without magic: Healing on a friend down (the rules' end-phase aid).
 */
/** How far a mender goes to someone who needs them, metres. */
const MEND_REACH = 30;
const far = (a: Fighter, b: Fighter) => Math.hypot(a.x - b.x, a.z - b.z);
/**
 * Worth trying: the flow lets them cast, and their dice come to at least the difficulty less one on average (about an
 * even chance); a caster doesn't keep trying what blows up in their face.
 */
const worth = (me: Fighter, spell: SpellBase, rules: Pick<FightRules, 'flowFor'>): boolean => {
  const why = castWhy(me, spell, rules);
  return !!why && 3.5 * why.dice.n + why.dice.mod >= spell.difficulty - 1;
};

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
        // (Of what they could cast at them, the one that catches the most: an area over a crowd.)
        const can = castable(me, t, rules).filter((id) => worth(me, rules.spells![id], rules));
        const caught = (id: string) => caughtBy(rules.spells![id].fight!, me, t, fight.fighters).length;
        const spell = can.reduce<string | undefined>((best, id) => (best === undefined || caught(id) > caught(best) ? id : best), undefined);
        if (spell) return { cast: { spell, target: t.id } };
      }
      return null;
    },
  },
  {
    id: 'mend',
    about: 'Cast a spell for a friend (themselves too) that would do something for them now: stanch bleeding, ease fatigue, ward them. With "urgent": true, only for one bleeding or dying. The worst off first; out of reach, they go to them (within 30 m, not out of a melee).',
    keys: ['urgent'],
    fills: 'main',
    choose: (line, { fight, me, rules }) => {
      if (!me.spells?.length || !rules?.spells) return null;
      const friends = fight.fighters.filter((f) => f.side === me.side && !f.injuries.dead && !f.gone && (!line.urgent || !!f.injuries.bleed || f.injuries.dying))
        .sort((a, b) => Number(b.injuries.dying) - Number(a.injuries.dying) || (b.injuries.bleed?.rate ?? 0) - (a.injuries.bleed?.rate ?? 0) || b.injuries.fatigue - a.injuries.fatigue);
      for (const t of friends) {
        const spell = (me.spells ?? []).find((id) => {
          const sp = rules.spells![id];
          return sp?.fight && (sp.fight.on === 'friend' || (sp.fight.on === 'self' && t.id === me.id)) && helps(sp.fight, t.injuries) && worth(me, sp, rules);
        });
        if (!spell) continue;
        const reach = Math.max(ADJACENT, rules.spells![spell].fight!.reach);
        const d = t.id === me.id ? 0 : far(me, t);
        // In reach: cast, and stay by them (a touch needs them there when the spell comes, after the moves).
        if (d <= reach && castable(me, t, rules).includes(spell)) return { cast: { spell, target: t.id }, move: { x: me.x, z: me.z } };
        if (meleeFoes(fight, me).length || d > MEND_REACH) continue;
        // A walk away: go to them and cast; further, run to them (the cast next round).
        const k = (d - reach * 0.6) / d;
        const to = { x: me.x + (t.x - me.x) * k, z: me.z + (t.z - me.z) * k };
        if (d - reach <= WALK) return { cast: { spell, target: t.id }, move: to };
        return { move: { ...to, run: true } };
      }
      return null;
    },
  },
  {
    id: 'tend',
    about: 'Tend a friend down and bleeding, dying, or (with "wake": true) knocked out: Healing at the end of the round, beside them (they walk over, or run when far; not out of a melee). Only for someone with Healing. The dying first.',
    keys: ['wake'],
    fills: 'main',
    choose: (line, { fight, me }) => {
      if ((me.pools['Läkekonst']?.n ?? 0) <= 0 || meleeFoes(fight, me).length) return null;
      const down = fight.fighters.filter((f) => f.side === me.side && f.id !== me.id && !f.gone && !canAct(f) && !!tendNeed(f.injuries) && (line.wake === true || f.injuries.dying || !!f.injuries.bleed) && far(me, f) <= MEND_REACH)
        .sort((a, b) => Number(b.injuries.dying) - Number(a.injuries.dying) || far(me, a) - far(me, b));
      const t = down[0];
      if (!t) return null;
      const d = far(me, t);
      if (d <= ADJACENT) return { tend: t.id, move: { x: me.x, z: me.z } };
      const k = (d - ADJACENT * 0.6) / d;
      const to = { x: me.x + (t.x - me.x) * k, z: me.z + (t.z - me.z) * k };
      return d - ADJACENT <= WALK ? { tend: t.id, move: to } : { move: { ...to, run: true } };
    },
  },
];

export default doings;
