import { ModelBuilder, addBox } from '../../../core/world3d/modelkit';
import type { FurnitureModel } from '../../../core/world3d/things';

/**
 * Hand weapons as models (plan B8a), shared shapes for the weapon files beside this one. A weapon lies flat on the
 * ground, its length along x, the hilt at the −x end; `grip` says where a hand holds it (along x), so the same model
 * is drawn lying on the sand and in a fist.
 */

const STEEL = 0xb4b8bc, LEATHER = 0x5a3a22, BRASS = 0x9a7a3a;

/** A sword `len` long with a blade `blade` wide: pommel, grip, cross-guard, blade, flat on the ground. */
export function sword(len: number, blade: number, guard: number): FurnitureModel {
  const hilt = Math.min(0.2, len * 0.22);
  const x0 = -len / 2, xg = x0 + hilt;
  return {
    w: len,
    d: guard,
    // One hand in the middle of the hilt; in two hands, the right up under the guard and the left at the pommel.
    grip: x0 + hilt * (len > 1.3 ? 0.72 : 0.5),
    grip2: x0 + hilt * 0.2,
    draw() {
      const m = new ModelBuilder();
      const steel = m.mesh('iron', STEEL), grip = m.mesh('cloth', LEATHER), fit = m.mesh('iron', BRASS);
      addBox(fit, [x0, 0, -0.022], [x0 + 0.035, 0.04, 0.022]);
      addBox(grip, [x0 + 0.035, 0.006, -0.015], [xg - 0.012, 0.034, 0.015]);
      addBox(fit, [xg - 0.012, 0, -guard / 2], [xg + 0.012, 0.03, guard / 2]);
      addBox(steel, [xg + 0.012, 0.012, -blade / 2], [len / 2 - 0.05, 0.022, blade / 2]);
      // The point narrows.
      addBox(steel, [len / 2 - 0.05, 0.013, -blade / 4], [len / 2, 0.021, blade / 4]);
      return m.done();
    },
  };
}

/** A hand axe: a wooden haft `len` long, an iron head at the far end. */
export function axe(len: number, head: number): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: head,
    grip: x0 + 0.08,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank'), iron = m.mesh('iron');
      addBox(wood, [x0, 0, -0.018], [len / 2 - 0.02, 0.034, 0.018]);
      addBox(iron, [len / 2 - 0.09, 0, -0.03], [len / 2, 0.036, head / 2]);
      addBox(iron, [len / 2 - 0.07, 0.004, -head / 2], [len / 2 - 0.02, 0.032, -0.03]);
      return m.done();
    },
  };
}

/** A two-handed axe or a broad one: a long haft, a deep head (two bits, for a double axe). */
export function bigAxe(len: number, head: number, double = false): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: head * (double ? 2 : 1),
    // In two hands: the right near the end of the haft, the left well up it.
    grip: x0 + 0.12,
    grip2: x0 + Math.min(0.6, len * 0.45),
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank'), iron = m.mesh('iron');
      addBox(wood, [x0, 0, -0.02], [len / 2 - 0.02, 0.038, 0.02]);
      addBox(iron, [len / 2 - 0.16, 0, -0.035], [len / 2, 0.04, head]);
      if (double) addBox(iron, [len / 2 - 0.16, 0, -head], [len / 2, 0.04, 0.035]);
      return m.done();
    },
  };
}

/** A spear: a long ash shaft and a leaf-shaped iron head. */
export function spear(len: number, head: number): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: 0.06,
    // The right hand a third of the way up the shaft, the left a forearm further toward the head.
    grip: x0 + len * 0.32,
    grip2: x0 + len * 0.32 + 0.32,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank'), iron = m.mesh('iron', STEEL);
      addBox(wood, [x0, 0, -0.016], [len / 2 - head, 0.032, 0.016]);
      addBox(iron, [len / 2 - head, 0.004, -0.028], [len / 2 - head * 0.3, 0.028, 0.028]);
      addBox(iron, [len / 2 - head * 0.3, 0.008, -0.014], [len / 2, 0.024, 0.014]);
      return m.done();
    },
  };
}

/** A mace or hammer: a haft and an iron head, square (`flat`: a hammer's face and spike) or studded. */
export function mace(len: number, head: number, hammer = false): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: hammer ? head * 1.6 : head,
    // A long one is held in both hands: the right near the end of the haft, the left well up it.
    grip: x0 + 0.1,
    ...(len > 1.1 ? { grip2: x0 + Math.min(0.65, len * 0.45) } : {}),
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank'), iron = m.mesh('iron'), fit = m.mesh('iron', BRASS);
      addBox(wood, [x0, 0, -0.018], [len / 2 - head * 0.6, 0.034, 0.018]);
      if (hammer) {
        addBox(iron, [len / 2 - head * 0.7, 0, -head * 0.8], [len / 2, head * 0.7, -0.02]);
        addBox(iron, [len / 2 - head * 0.5, head * 0.15, 0.02], [len / 2 - head * 0.2, head * 0.45, head * 0.8]);
      } else {
        addBox(iron, [len / 2 - head, 0, -head / 2], [len / 2, head, head / 2]);
        for (const z of [-1, 1]) addBox(fit, [len / 2 - head * 0.7, head * 0.3, z * head * 0.5], [len / 2 - head * 0.3, head * 0.7, z * (head * 0.5 + 0.02)]);
      }
      return m.done();
    },
  };
}

/** A flail: a short haft, a chain, and an iron ball lying beside it. */
export function flail(len: number, ball: number): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: ball + 0.1,
    grip: x0 + 0.08,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank'), iron = m.mesh('iron');
      const haft = x0 + len * 0.55;
      addBox(wood, [x0, 0, -0.018], [haft, 0.034, 0.018]);
      for (let k = 0; k < 4; k++) {
        const a = haft + k * 0.045;
        addBox(iron, [a, 0.008, 0.01 + k * 0.012], [a + 0.035, 0.02, 0.022 + k * 0.012]);
      }
      addBox(iron, [len / 2 - ball, 0, 0.05], [len / 2, ball, 0.05 + ball]);
      return m.done();
    },
  };
}

/** A club: a stout stick thickening toward its end, lying on its side. */
export function club(len: number, end: number): FurnitureModel {
  return {
    w: len,
    d: end,
    grip: -len / 2 + 0.1,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('bark');
      const n = 4;
      for (let k = 0; k < n; k++) {
        const a = -len / 2 + (k / n) * len, b = -len / 2 + ((k + 1) / n) * len;
        const r = 0.02 + ((end / 2 - 0.02) * (k + 1)) / n;
        addBox(wood, [a, 0, -r], [b, r * 2, r]);
      }
      return m.done();
    },
  };
}

/**
 * A bow (plan B8d): a stave `len` long bent toward +z (`bend` deep at the middle), and its string straight along x.
 * Held at the middle of the stave.
 */
export function bow(len: number, bend: number, dark = false): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: bend + 0.04,
    grip: 0,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank', dark ? 0x5a3a20 : undefined), string = m.mesh('cloth', 0xd8d0b8), wrap = m.mesh('cloth', LEATHER);
      const pieces = 7;
      for (let k = 0; k < pieces; k++) {
        const a = x0 + (k / pieces) * len, b = x0 + ((k + 1) / pieces) * len, mid = (a + b) / 2;
        const z = bend * (1 - (mid / (len / 2)) ** 2);
        const thick = 0.012 + 0.01 * (1 - Math.abs(mid / (len / 2)));
        addBox(wood, [a, 0, z - thick], [b, 0.026, z + thick]);
      }
      addBox(wrap, [-0.05, 0, bend - 0.026], [0.05, 0.03, bend + 0.026]);
      addBox(string, [x0 + 0.02, 0.01, -0.003], [len / 2 - 0.02, 0.016, 0.003]);
      return m.done();
    },
  };
}

/** A crossbow (plan B8d): a stock `len` long along x, the bow (`span` wide) across its front end, a string drawn back. */
export function crossbow(len: number, span: number): FurnitureModel {
  const x0 = -len / 2;
  return {
    w: len,
    d: span,
    // The right at the trigger, the left under the stock ahead of it.
    grip: x0 + len * 0.25,
    grip2: x0 + len * 0.55,
    draw() {
      const m = new ModelBuilder();
      const wood = m.mesh('plank', 0x6a4a2a), iron = m.mesh('iron', STEEL), string = m.mesh('cloth', 0xd8d0b8);
      addBox(wood, [x0, 0, -0.025], [len / 2, 0.05, 0.025]);
      addBox(iron, [len / 2 - 0.09, 0.02, -span / 2], [len / 2 - 0.06, 0.04, span / 2]);
      for (const z of [-1, 1]) addBox(string, [len / 2 - 0.3, 0.035, z > 0 ? 0 : -span / 2 + 0.02], [len / 2 - 0.29, 0.04, z > 0 ? span / 2 - 0.02 : 0]);
      // The nut that holds the string, on top of the stock.
      addBox(iron, [x0 + len * 0.62, 0.05, -0.012], [x0 + len * 0.66, 0.07, 0.012]);
      return m.done();
    },
  };
}
