import { ORDER_LIST, FIGHT_ORDERS } from '../../content/combat';
import { type Fighter, canAct, meleeFoes } from '../../core/combat';
import { t } from '../../i18n';
import { moveButton } from './columns';
import type { Command, FightCtx } from './ctx';

/**
 * Leading your side in a battle you joined (plan B8f; design `director/design/battles.md`): the Allies group. Everyone
 * on your side is led one of three ways, set for all at once or for each:
 * - **Own lead**: their own fighting style, as when you watch.
 * - **Orders**: a standing order on top of their style (Attack!, At my foe, With me, Hold here, Fall back).
 * - **Steer**: you pick their moves on this panel, each in turn after yours.
 * Changing it takes no time: it holds from the next round.
 */

const MODES: Command['mode'][] = ['lead', 'orders', 'steer'];
const modeName = (m: Command['mode']): string =>
  m === 'lead' ? t('fight.allies.lead', 'Own lead') : m === 'orders' ? t('fight.allies.orders', 'Orders') : t('fight.allies.steer', 'Steer');
const orderName = (id: string): string => t(`fight.order.${id}`, FIGHT_ORDERS[id]?.label ?? id);

/** Your side, besides you. */
export const alliesOf = (ctx: FightCtx): Fighter[] => (ctx.s.fight?.fighters ?? []).filter((f) => f.side === 0 && f.id !== 'hero');

/** How this ally is led now (own lead unless you said otherwise). */
export const commandOf = (ctx: FightCtx, id: string): Command => ctx.s.battle?.command.get(id) ?? { mode: 'lead', order: 'attack' };

/** A few words on how they are: down, fighting someone, or free. */
function stateOf(ctx: FightCtx, f: Fighter): string {
  if (f.injuries.dead) return t('fight.allies.dead', 'dead');
  if (f.yielded) return t('fight.allies.yielded', 'yielded');
  if (!canAct(f)) return t('fight.allies.down', 'down');
  const foe = meleeFoes(ctx.s.fight!, f)[0];
  return foe ? t('fight.allies.fighting', 'fighting {who}', { who: ctx.Name(foe.id) }) : t('fight.allies.free', 'free');
}

export function alliesGroup(ctx: FightCtx, box: HTMLElement): void {
  const battle = ctx.s.battle;
  const allies = alliesOf(ctx);
  if (!battle || !allies.length) return;
  const g = document.createElement('div');
  g.className = 'group allies';
  const h = document.createElement('h4');
  h.textContent = t('fight.g.allies', 'Your side');
  g.appendChild(h);
  const set = (ids: string[], c: Partial<Command>) => {
    for (const id of ids) battle.command.set(id, { ...commandOf(ctx, id), ...c });
    ctx.refresh();
  };
  const ids = allies.map((f) => f.id);
  const all = (pick: (c: Command) => string) => { const v = new Set(ids.map((id) => pick(commandOf(ctx, id)))); return v.size === 1 ? [...v][0] : null; };

  // Everyone: how they are led, and the order for all.
  const row = (label: string) => {
    const r = document.createElement('div');
    r.className = 'row';
    const b = document.createElement('b');
    b.textContent = label;
    r.appendChild(b);
    g.appendChild(r);
    return r;
  };
  const everyone = row(t('fight.allies.everyone', 'Everyone'));
  const mode = all((c) => c.mode);
  for (const m of MODES) everyone.appendChild(moveButton(ctx, modeName(m), '', `allies:all:${m}`, () => set(ids, { mode: m }), { instant: true, lit: mode === m ? `allies:all:${m}` : null }));
  const orders = row(t('fight.allies.order', 'Order'));
  const order = all((c) => (c.mode === 'orders' ? c.order : ''));
  for (const o of ORDER_LIST) orders.appendChild(moveButton(ctx, orderName(o.id), '', `allies:all:order:${o.id}`, () => set(ids, { mode: 'orders', order: o.id }), { instant: true, lit: order === o.id ? `allies:all:order:${o.id}` : null }));

  // Each of them: their state, how they are led (a tap goes on to the next way), their order.
  for (const f of allies) {
    const c = commandOf(ctx, f.id);
    const r = row(`${ctx.Name(f.id)} · ${stateOf(ctx, f)}`);
    r.classList.add('ally');
    const next = MODES[(MODES.indexOf(c.mode) + 1) % MODES.length];
    r.appendChild(moveButton(ctx, `${modeName(c.mode)} ▸`, '', `allies:${f.id}:mode`, () => set([f.id], { mode: next }), { instant: true }));
    if (c.mode === 'orders') {
      const i = ORDER_LIST.findIndex((o) => o.id === c.order);
      const no = ORDER_LIST[(i + 1) % ORDER_LIST.length];
      r.appendChild(moveButton(ctx, `${orderName(c.order)} ▸`, '', `allies:${f.id}:order`, () => set([f.id], { order: no.id }), { instant: true }));
    }
  }
  const p = document.createElement('p');
  p.className = 'why note';
  p.textContent = t('fight.allies.how', 'Own lead: their own way. Orders: they follow yours. Steer: you pick their moves after yours. It holds from the next round.');
  g.appendChild(p);
  box.appendChild(g);
}
