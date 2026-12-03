import type { ArgueDef } from '../../core/world3d/argue';
import { CLAIM } from '../../core/world3d/talk';
import { skillsWith } from '../skillweb/tags';

/** Arguing that a thing of their household's is yours to keep: reasons and standing, against a sharp eye and a cool head. */
const claim: ArgueDef = {
  id: 'claim',
  offer: CLAIM,
  label: 'Argue it is yours to keep',
  effort: 'persuade',
  skills: skillsWith('persuade'),
  locked: 'attr:Intryck',
  situation: 0,
  answers: ['Genomskåda', 'Argumentera', 'attr:Självkontroll'],
  moves: ['Argumentera', 'Genomskåda', 'attr:Vaksamhet'],
  pitch: '"This {thing}? It\'s mine, or as good as. Let me explain."',
  retorts: [
    '"That\'s not how I remember it."',
    '"And who told you that?"',
    '{Name} folds their arms and thinks it over.',
  ],
  won: '"...Fine. Keep the {thing}, then."',
  lost: '"It\'s ours, and you know it."',
  cost: 2,
  liking: true,
  mood: { won: 0, lost: -1 },
};

export default claim;
