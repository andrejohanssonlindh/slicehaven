import type { SpellDef } from '../../../core/world3d/actions';

/** Heavy eyelids (plan B9, ours): Someone within 10 m grows drowsy unless their self-control holds: −1D6 on everything for 30 s (+12 s an advantage). */
const spell: SpellDef = {
  id: 'heavy-eyes',
  name: 'Heavy eyelids',
  label: 'Heavy eyelids',
  about: 'Someone within 10 m grows drowsy unless their self-control holds: −1D6 on everything for 30 s (+12 s an advantage).',
  aspect: 'selene',
  skill: 'Selenotropi',
  difficulty: 8,
  fight: { on: 'foe', reach: 10, resist: 'attr:Självkontroll', does: [{ k: 'lasting', lasting: { id: 'drowsy', label: 'drowsy', minus: 1 }, seconds: 30, perAdv: 12 }] },
};

export default spell;
