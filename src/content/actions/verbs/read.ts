import type { VerbDef } from '../../../core/world3d/actions';

/**
 * Read something written (plan B11, a letter): what it says, and the lead it gives ("carried" leads: you know it even
 * if the letter is lost). No roll: you read the script or you don't (the gate `reads`). Two minutes. On the ground, in
 * your hands or from the Pack sheet.
 */
const read: VerbDef = {
  id: 'read',
  label: 'Read the {name}',
  on: { has: 'writing' },
  gates: [{ gate: 'reads' }],
  takes: 2,
  success: [{ read: true }],
};

export default read;
