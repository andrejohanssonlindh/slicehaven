import type { LeadDef } from '../../core/world3d/leads';

/** The first lead (B11): a statue by the road out of the Hamlet, found by looking at it. A TEST LEAD (director, 2026-11-03), with `hesma-well`: there to try the machinery, not part of any story. */
const lead: LeadDef = {
  id: 'statue-north',
  title: 'The statue by the west road',
  know: 'A weathered stone woman by the west road, holding out a key. Someone has left wildflowers at her feet.',
  ask: 'Ask {name} about the statue by the road',
  from: 'Looking at the statue at the west end of the Hamlet; or overheard from villagers standing together.',
  // (Overheard, B11: any of the Hamlet's humans may wonder about it to a neighbour.)
  overheard: [{ who: { is: 'human' }, say: '"Fresh wildflowers at the stone woman\'s feet again, out by the west road. Who keeps bringing them?"' }],
  cares: [{ person: 'keeper' }, { is: 'job-guard' }],
  answers: [
    {
      who: { person: 'keeper' },
      say: [
        '"That\'s Saint Hesma, or what the weather left of her. She kept a well here, back when this was only a crossing."',
        '"The key? The old folk said it opened the well-house. Nobody\'s seen a well-house in my lifetime."',
      ],
      next: 'hesma-well',
    },
    {
      who: { is: 'job-guard' },
      say: ['"Older than the road, that one. Nobody moves her, nobody touches her. The flowers? Not mine to ask about."'],
    },
  ],
  // (The director, 2026-11-03: occult or cultural knowledge can tell more, and it's fairly hard. A hidden read.)
  study: {
    label: 'Study the {name}',
    // (No attribute to fall back on: knowledge needs the skill. Wisdom is not a roll.)
    skills: ['Ockultism', 'Kulturkännedom', 'Teologi', 'Historia', 'E:Legender & myter'],
    difficulty: 14,
    know: [
      'The key is a well-key, the kind once hung on a well-cap to lock it in hard times: a keeper\'s sign, not a saint\'s.',
      'She was set to face something. Not the road: she looks west, along the old track into the brambles.',
    ],
    wrong: ['A key held out is the common sign of a saint who keeps a gate. The flowers will be a harvest custom. There is nothing here past the usual.'],
    next: 'hesma-well',
  },
};

export default lead;
