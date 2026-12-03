import type { ArgueDef } from '../../core/world3d/argue';
import { DEMAND } from '../../core/world3d/talk';
import { skillsWith } from '../skillweb/tags';

/** Threatening someone into letting you keep a thing of theirs: fear, size and a hard voice, against their nerve. */
const demand: ArgueDef = {
  id: 'demand',
  offer: DEMAND,
  label: 'Threaten them into letting you keep it',
  effort: 'threaten',
  skills: skillsWith('threaten'),
  locked: 'attr:Kroppsbyggnad',
  aggressive: true,
  situation: 0,
  answers: ['attr:Självkontroll', 'Injaga fruktan', 'attr:Kroppsbyggnad'],
  moves: ['Injaga fruktan', 'attr:Kroppsbyggnad', 'attr:Vaksamhet'],
  pitch: 'You step in close. "I\'m keeping the {thing}. Unless you want trouble."',
  retorts: [
    '"Is that so."',
    '{Name} doesn\'t look away.',
    '"Say that again."',
  ],
  won: '{Name} backs away. "Take it. Just go."',
  lost: '{Name} is not frightened of you.',
  cost: 2,
  liking: false,
  mood: { won: -1, lost: -2 },
  answered: true,
};

export default demand;
