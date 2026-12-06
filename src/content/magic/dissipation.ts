import type { DissipationTable } from '../../core/magic';

/**
 * What a failed cast does to the caster (plan B9): our own short general table, one row picked at random from the
 * band. Rows are what the body already knows (fatigue, dazed, pain, clothes alight) and a blaze round the caster. One
 * table per aspect can come later; this one leans to fire, the only aspect cast yet.
 */
export const DISSIPATION: DissipationTable = {
  none: 'The flow slips away with a spark and a smell of smoke.',
  mild: [
    { say: 'The flow snaps back: your head rings.', effects: [{ k: 'dazed' }] },
    { say: 'Heat runs up your arms and leaves you weak.', fatigue: 1 },
    { say: 'Sparks sting your hands.', effects: [{ k: 'pain', n: 1 }] },
  ],
  troublesome: [
    { say: 'The flow tears through you, and you stagger.', fatigue: 2, effects: [{ k: 'dazed' }] },
    { say: 'Fire bursts from your hands and licks your sleeves.', effects: [{ k: 'ignite', heat: 1, diff: 6 }] },
  ],
  dangerous: [
    { say: 'The flow breaks loose in a burst of flame round you.', fatigue: 2, blaze: 2, effects: [{ k: 'ignite', heat: 2, diff: 8 }] },
    { say: 'The flow burns through you and knocks you down.', fatigue: 4, effects: [{ k: 'fall' }, { k: 'pain', n: 2 }] },
  ],
  crippling: [
    { say: 'Fire roars out of you: everything round you catches.', fatigue: 4, blaze: 4, effects: [{ k: 'ignite', heat: 3, diff: 12 }, { k: 'pain', n: 2 }] },
  ],
};
