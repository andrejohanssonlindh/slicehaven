import type { SpellDef } from '../../../core/world3d/actions';

/** Shadow grip (plan B9, ours): Shadows close on someone within 10 m unless they tear free: −1D6 to fight and move for two rounds. */
const spell: SpellDef = {
  id: 'shadow-grip',
  name: 'Shadow grip',
  label: 'Shadow grip',
  about: 'Shadows close on someone within 10 m unless they tear free: −1D6 to fight and move for two rounds.',
  aspect: 'skoto',
  skill: 'Skototropi',
  difficulty: 10,
  fight: { on: 'foe', reach: 10, resist: 'attr:Kroppsbyggnad', does: [{ k: 'lasting', lasting: { id: 'gripped', label: 'gripped by shadows', minus: 1, uses: ['combat', 'movement'] }, seconds: 12, perAdv: 6 }] },
};

export default spell;
