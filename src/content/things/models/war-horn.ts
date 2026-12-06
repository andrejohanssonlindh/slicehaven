import { ModelBuilder, addBox, addCylinder } from '../../../core/world3d/modelkit';
import type { FurnitureModel } from '../../../core/world3d/things';

/** A war horn on a post: a curved ox horn (three stepped cones) hung on a peg, 1.5 m tall. */
const W = 0.5, D = 0.3;

export default {
  w: W,
  d: D,
  draw() {
    const m = new ModelBuilder();
    const wood = m.mesh('plank'), horn = m.mesh('iron', 0xd8c8a0), rim = m.mesh('iron', 0x8a6a3a);
    addBox(wood, [-0.06, 0, -0.06], [0.06, 1.5, 0.06]);
    addBox(wood, [-0.2, 0, -0.12], [0.2, 0.06, 0.12]);
    addBox(wood, [-0.02, 1.25, -0.02], [0.14, 1.29, 0.02]);
    // The horn, curving down from the peg: wide mouth, narrow tip.
    addCylinder(horn, 0.16, 0, 1.0, 1.24, 0.09, 0.06, 8, { bottom: true });
    addCylinder(horn, 0.19, 0, 0.84, 1.0, 0.06, 0.04, 8);
    addCylinder(horn, 0.24, 0, 0.74, 0.84, 0.04, 0.015, 6);
    addCylinder(rim, 0.16, 0, 1.22, 1.26, 0.1, 0.1, 8, { top: true });
    return m.done();
  },
} satisfies FurnitureModel;
