import { ModelBuilder, addBox } from '../../../core/world3d/modelkit';
import type { FurnitureModel } from '../../../core/world3d/things';

/** A folded letter, sealed: a pale sheet with a dab of red wax. */
const letter: FurnitureModel = {
  w: 0.16,
  d: 0.11,
  draw() {
    const m = new ModelBuilder();
    const sheet = m.mesh('cloth', 0xe6dcc0);
    addBox(sheet, [-0.08, 0, -0.055], [0.08, 0.008, 0.055]);
    const seal = m.mesh('cloth', 0x9a2a22);
    addBox(seal, [-0.012, 0.008, -0.012], [0.012, 0.013, 0.012]);
    return m.done();
  },
};

export default letter;
