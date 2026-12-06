import type { VerbDef } from '../../../core/world3d/actions';

/**
 * Blow a war horn (plan B8c): no roll, very loud. Anyone whose schedule listens for a horn (`"heard": "horn"`) answers
 * it: on the field, both bands march out, and when one sees the other a battle starts.
 */
const soundHorn: VerbDef = {
  id: 'sound-horn',
  label: 'Blow the {name}',
  on: { kind: 'war-horn' },
  noise: { loud: 150, kind: 'horn' },
  success: [{ say: 'The horn’s note rolls across the field. Both camps stir.' }],
};

export default soundHorn;
