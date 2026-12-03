import type { VerbDef } from '../../../core/world3d/actions';

/**
 * Open a container (plan B6, a chest): its grid shows in the pack sheet beside your pockets and pack, to take from and
 * put in. No roll (a lock comes later). In someone's house it is meddling with their things, for whoever sees it;
 * what you take out of it is yours to answer for as anything carried off.
 */
const openBox: VerbDef = {
  id: 'open-box',
  label: 'Open the {name}',
  on: { has: 'store' },
  gates: [{ gate: 'state', key: 'broken', is: false, optional: true }, { gate: 'owner', act: 'meddle' }],
  success: [{ choose: 'box' }],
};

export default openBox;
