import type { PersonKindDef } from '../../../core/persons';

/**
 * Kinds of person who work magic (plan B9): reshaped (Sensing), with an aspect's skill and the mysteries they learned
 * (`content/magic/mysteries/`). Their spells are offered to them as to the hero: they cast through the same action.
 */
const kinds: PersonKindDef[] = [
  {
    id: 'hedge-witch', is: ['job-apothecary'], about: 'A fire-touched hedge witch: herbs and remedies, and a hearth that never needs flint.',
    look: { style: 'kerchief', head: 'rust', garment: 'dress', top: 'brown', legs: 'brown', sleeves: 'long' },
    sheet: { skills: { Pyrotropi: 'main', Förnimma: 'side', Harmonisera: 'side' }, mysteries: ['hearth-fire', 'fire-lance'] },
  },
  {
    id: 'brigand-witch', is: ['job-brigand'], about: 'A brigand who throws fire: no blade worth the name, but darts of flame from the hand.',
    look: { style: 'kerchief', head: 'rust', garment: 'dress', top: 'wine', legs: 'brown', sleeves: 'rolled' },
    // (Nothing in her hands: anything held hinders a cast.)
    sheet: { skills: { Pyrotropi: 'main', Förnimma: 'side', Harmonisera: 'side' }, mysteries: ['fire-lance'], gear: { weapon: [''], sidearm: [], armour: ['Mjukt läder'] } },
  },
  {
    id: 'reeve-healer', is: ['job-guard'], about: 'A healer who marches with the Reeve’s men: stanches wounds, hardens skin to stone, and keeps out of the press.',
    look: { style: 'hood', head: 'brown', garment: 'robe', top: 'moss', legs: 'brown', sleeves: 'long' },
    sheet: { skills: { Biotropi: 'main', Läkekonst: 'main', Geotropi: 'side', Förnimma: 'side', Harmonisera: 'side' }, mysteries: ['mending-hand', 'mountain-skin'], gear: { weapon: [''], sidearm: [], armour: ['Mjukt läder'] } },
  },
];

export default kinds;
