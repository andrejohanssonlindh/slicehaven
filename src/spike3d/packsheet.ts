import { THINGS } from '../content/things';
import { type ActTarget, thingName } from '../core/world3d/actions';
import { kgText } from '../core/world3d/carry';
import { silverText } from '../core/world3d/trade';
import { isWater } from '../core/world3d/water';
import { WATER } from '../content/effects/water';
import { type Grid, type PackItem, type PackSpot, type Side, BOX, PACK, SIDE, SIDES, coverOf, extent, inBox, turned } from '../core/world3d/inventory';
import type { SpikeWorld } from '../engine3d/world';
import { t } from '../i18n';

/**
 * The pack sheet (plan B6; rules `core/world3d/inventory.ts`, the world's part `engine3d/world/pack.ts`): the hero's
 * pockets, and the pack with a column on each side for an add-on. Phone first, no dragging: **tap a thing** to pick it,
 * **tap a cell** to lay it there (its top left), *Turn* it, *Take out* into a hand, *Put down* on the ground, *Fit* an
 * add-on on a side, or *Auto-pack* everything. What you hold can be put in from here too.
 */
export interface PackSheet {
  open(): void;
  /** Draw it again if it is open (something was packed or taken out elsewhere). */
  refresh(): void;
}

/** A colour for a kind of thing (its hue from its id): the art waits for the game's style. */
function hueOf(kind: string): number {
  let h = 0;
  for (const ch of kind) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

const nameOf = (kind: string): string => (THINGS.has(kind) ? t(`thing.${kind}.name`, thingName(THINGS.get(kind))) : kind);

/**
 * `act`: do an offer on something you carry, through the action sheet (its lines): read a letter (plan B11), drink from
 * a waterskin (B14).
 */
export function makePackSheet(world: () => SpikeWorld, capacity: () => number, notify: (s: string) => void, save: () => void, act: (offer: string, t: ActTarget) => void = () => {}): PackSheet {
  const el = document.getElementById('pack')!, body = el.querySelector<HTMLElement>('.body')!;
  const openBtn = document.getElementById('pack-open')!;
  let picked: string | null = null;

  const close = (): void => {
    el.hidden = true;
    picked = null;
    // (An open chest closes with the sheet.)
    world().pack.closeBox();
  };
  el.querySelector('.close')!.addEventListener('click', close);
  openBtn.addEventListener('click', () => (el.hidden ? open() : close()));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) close(); });

  /** After a change: draw again and save. */
  const changed = (ok: boolean, no?: string): void => {
    if (!ok && no) notify(no);
    if (ok) save();
    render();
  };

  /** What can be done with a thing where it lies on you: *Read* something written, *Drink* from a waterskin. */
  function useButtons(id: string, kind: string): HTMLButtonElement[] {
    const k = THINGS.get(kind), out: HTMLButtonElement[] = [];
    const use = (label: string, offer: string): HTMLButtonElement => button(label, () => {
      const h = world().hero;
      act(offer, { id, kind, x: h.x, z: h.z, level: h.level, house: h.house });
      render();
    });
    if (k.writing) out.push(use(t('pack.read', 'Read'), 'verb:read'));
    if (k.liquid) out.push(use(t('pack.drink', 'Drink'), 'verb:drink-from'));
    return out;
  }

  /** The cell size that lets the pack and both sides fit the sheet's width. */
  const cellPx = (cols: number): number => Math.max(26, Math.min(44, Math.floor((el.clientWidth - 40) / cols)));

  /** One grid, its cells and the things lying in it. */
  function gridEl(g: Grid, items: readonly PackItem[], px: number): HTMLElement {
    const box = document.createElement('div');
    box.className = 'grid';
    box.dataset.grid = g.id;
    box.style.width = `${g.w * px}px`;
    box.style.height = `${g.h * px}px`;
    box.style.setProperty('--cell', `${px}px`);
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'cell';
        c.style.left = `${x * px}px`;
        c.style.top = `${y * px}px`;
        c.setAttribute('aria-label', t('pack.cell', 'Cell {x},{y}', { x: x + 1, y: y + 1 }));
        c.addEventListener('click', () => tapCell(g, x, y));
        box.appendChild(c);
      }
    }
    const loose = world().carry.loose;
    for (const it of items) {
      if (it.at?.grid !== g.id) continue;
      const kind = loose[it.id]?.kind ?? '?', hue = hueOf(kind);
      const cover = coverOf(it.cells, it.at);
      const has = new Set(cover.map(([x, y]) => `${x},${y}`));
      // (Borders only on the shape's outer edges, so it reads as one thing.)
      const edge = (x: number, y: number): string => (has.has(`${x},${y}`) ? '0' : '1px');
      for (const [x, y] of cover) {
        const p = document.createElement('button');
        p.type = 'button';
        p.className = `item${picked === it.id ? ' picked' : ''}`;
        p.dataset.id = it.id;
        p.style.left = `${x * px}px`;
        p.style.top = `${y * px}px`;
        p.style.background = `hsl(${hue} 35% 32%)`;
        p.style.borderColor = `hsl(${hue} 40% 55%)`;
        p.style.borderWidth = `${edge(x, y - 1)} ${edge(x + 1, y)} ${edge(x, y + 1)} ${edge(x - 1, y)}`;
        p.setAttribute('aria-label', nameOf(kind));
        p.addEventListener('click', () => tapItem(it.id, g, x, y));
        box.appendChild(p);
      }
      // The name, across the first row of the shape.
      const first = [...cover].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
      let run = 1;
      while (has.has(`${first[0] + run},${first[1]}`)) run++;
      const label = document.createElement('span');
      label.className = 'label';
      label.style.left = `${first[0] * px}px`;
      label.style.top = `${first[1] * px}px`;
      label.style.width = `${run * px}px`;
      label.textContent = nameOf(kind);
      box.appendChild(label);
    }
    return box;
  }

  /** A side of the pack: the add-on's grid, or an empty slot. */
  function sideEl(side: Side, sides: number, grids: readonly Grid[], items: readonly PackItem[], px: number): HTMLElement {
    const col = document.createElement('div');
    col.className = `side ${side}`;
    const g = grids.find((x) => x.id === SIDE(side));
    if (g) {
      col.appendChild(gridEl(g, items, px));
      const off = document.createElement('button');
      off.type = 'button';
      off.className = 'off';
      off.textContent = t('pack.takeoff', 'Take off');
      off.addEventListener('click', () => changed(world().pack.unfit(side), t('pack.notempty', 'Empty it first.')));
      col.appendChild(off);
    } else if (SIDES.indexOf(side) < sides) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.style.width = `${2 * px}px`;
      slot.textContent = t('pack.noaddon', 'no add-on');
      col.appendChild(slot);
    }
    return col;
  }

  function tapItem(id: string, g: Grid, x: number, y: number): void {
    if (picked === id) picked = null;
    else if (picked) return tapCell(g, x, y);
    else picked = id;
    render();
  }

  /** With a thing picked, a tapped cell is where its top left goes (kept inside the grid). */
  function tapCell(g: Grid, x: number, y: number): void {
    if (!picked) return;
    const w = world(), l = w.carry.loose[picked];
    const it = w.pack.items.find((i) => i.id === picked);
    if (!l?.in || !it) return;
    // (On another grid, it keeps its turn; it is moved back inside if it would hang over the edge.)
    const { w: sw, h: sh } = extent(turned(it.cells, l.in.turn));
    const at: PackSpot = { grid: g.id, x: Math.max(0, Math.min(x, g.w - sw)), y: Math.max(0, Math.min(y, g.h - sh)), turn: l.in.turn };
    const ok = w.pack.move(picked, at);
    if (ok) picked = null;
    changed(ok, t('pack.nofit', "It doesn't fit there."));
  }

  function button(label: string, on: () => void, cls = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (cls) b.className = cls;
    b.addEventListener('click', on);
    return b;
  }

  function render(): void {
    const w = world(), pack = w.pack, loose = w.carry.loose;
    const grids = pack.grids, items = pack.items;
    if (picked && !loose[picked]?.in) picked = null;
    body.replaceChildren();

    const weight = document.createElement('p');
    weight.className = 'weight';
    const have = pack.carriedKg, can = capacity();
    weight.textContent = `${t('pack.weight', 'You carry {have} of {can}.', { have: kgText(have), can: kgText(can) })} ${t('pack.silver', 'Silver: {s}.', { s: silverText(pack.money) })}`;
    if (have > can) weight.classList.add('over');
    body.appendChild(weight);

    // What is in hand, to put in from here.
    const heldId = w.carry.held ?? w.carry.left, held = heldId ? loose[heldId] : null;
    if (held && heldId) {
      const row = document.createElement('div');
      row.className = 'hand';
      const s = document.createElement('span');
      s.textContent = t('pack.inhand', 'In hand: {name}', { name: nameOf(held.kind) });
      row.appendChild(s);
      if (pack.spotFor(held.kind, heldId)) row.appendChild(button(t('pack.putin', 'Put in pack'), () => changed(pack.stashHeld(heldId))));
      for (const b of useButtons(heldId, held.kind)) row.appendChild(b);
      body.appendChild(row);
    }

    const pockets = grids.filter((g) => g.id.startsWith('pocket:'));
    const px = cellPx(9);
    if (pockets.length) {
      const h = document.createElement('h3');
      h.textContent = t('pack.pockets', 'Pockets');
      body.appendChild(h);
      const row = document.createElement('div');
      row.className = 'row pockets';
      for (const g of pockets) row.appendChild(gridEl(g, items, px));
      body.appendChild(row);
    }
    const main = grids.find((g) => g.id === PACK), worn = pack.worn;
    if (main && worn) {
      const h = document.createElement('h3');
      h.textContent = nameOf(worn.l.kind);
      body.appendChild(h);
      const sides = THINGS.get(worn.l.kind).bag?.sides ?? 0;
      const row = document.createElement('div');
      row.className = 'row packrow';
      row.appendChild(sideEl('left', sides, grids, items, px));
      row.appendChild(gridEl(main, items, px));
      row.appendChild(sideEl('right', sides, grids, items, px));
      body.appendChild(row);
    } else {
      const p = document.createElement('p');
      p.className = 'none';
      p.textContent = t('pack.nopack', 'You wear no pack.');
      body.appendChild(p);
    }

    // An open container (plan B6): its grid, to take from and put in.
    const box = pack.box, boxGrid = box ? grids.find((g) => g.id === BOX(box.id)) : null;
    if (box && boxGrid) {
      const h = document.createElement('h3');
      h.textContent = t('pack.box', 'In the {name}', { name: nameOf(box.kind) });
      body.appendChild(h);
      const row = document.createElement('div');
      row.className = 'row boxrow';
      row.appendChild(gridEl(boxGrid, items, px));
      body.appendChild(row);
    }

    // The picked thing: what it is and what can be done with it.
    const bar = document.createElement('div');
    bar.className = 'bar';
    if (picked) {
      const l = loose[picked], def = THINGS.get(l.kind);
      const what = document.createElement('p');
      what.className = 'what';
      const worth = def.purse ? t('pack.holds', 'holds {s}', { s: silverText(l.coins ?? 0) }) : t('pack.worth', 'worth {s}', { s: silverText(def.value ?? 0) });
      // (A waterskin says what is in it, plan B14.)
      const water = def.liquid ? w.states.get(picked, l.kind, 'water') : null;
      const holds = isWater(water) ? ` ${t('pack.water', 'Holds {w}.', { w: WATER[water].name })}` : '';
      what.textContent = `${nameOf(l.kind)}, ${kgText(def.weight ?? 0)}, ${worth}.${holds} ${t('pack.tapcell', 'Tap a cell to move it.')}`;
      bar.appendChild(what);
      const id = picked;
      // Out of the open chest, or into it.
      if (box && inBox(l.in)) bar.appendChild(button(t('pack.take', 'Take'), () => {
        const ok = pack.fromBox(id);
        if (ok) picked = null;
        changed(ok, t('pack.noroom', 'No room for it in your pockets or pack.'));
      }));
      else if (box) bar.appendChild(button(t('pack.putbox', 'Put in the {name}', { name: nameOf(box.kind) }), () => {
        const ok = pack.toBox(id);
        if (ok) picked = null;
        changed(ok, t('pack.boxfull', 'There is no room for it in there.'));
      }));
      for (const b of useButtons(id, l.kind)) bar.appendChild(b);
      bar.appendChild(button(t('pack.turn', 'Turn'), () => changed(pack.turn(id), t('pack.noturn', 'No room to turn it here.'))));
      bar.appendChild(button(t('pack.takeout', 'Take out'), () => {
        const ok = pack.takeOut(id);
        if (ok) picked = null;
        changed(ok, t('pack.handsfull', 'Your hands are full.'));
      }));
      bar.appendChild(button(t('pack.drop', 'Put down'), () => {
        const ok = pack.drop(id);
        if (ok) picked = null;
        changed(ok);
      }));
      if (def.addon) bar.appendChild(button(t('pack.fit', 'Fit on the side'), () => {
        const ok = pack.fit(id);
        if (ok) picked = null;
        changed(ok, t('pack.nosides', 'No free side on your pack.'));
      }));
    } else {
      const what = document.createElement('p');
      what.className = 'what';
      what.textContent = items.length ? t('pack.tapthing', 'Tap a thing to pick it.') : t('pack.empty', 'Nothing in your pockets or pack.');
      bar.appendChild(what);
    }
    bar.appendChild(button(t('pack.auto', 'Auto-pack'), () => changed(pack.autoPack(), t('pack.noauto', "It won't all fit any better.")), 'auto'));
    body.appendChild(bar);
  }

  function open(): void {
    el.hidden = false;
    render();
  }

  return { open, refresh: () => { if (!el.hidden) render(); } };
}
