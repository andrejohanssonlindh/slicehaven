import type { Dice } from './checks';

/**
 * What a hero can roll outside combat: attributes (ids "attr:Intryck") and
 * skills (ids as in the character creator, e.g. "Klättra", "E:Muta").
 * Anything missing rolls nothing.
 */
export interface Hero {
  name: string;
  /** Where the hero came from ("Default shepherd", "Character creator"). */
  from: string;
  dice: Record<string, Dice>;
  /** Kind of people ('human', 'elf', 'dwarf', 'tirak', 'missla'): how others see you. */
  kind?: string;
  /** The specific people (creator id, e.g. 'asharier'). */
  people?: string;
  /** What the creator's gender field says, as written (free text): read for the body's look. */
  gender?: string;
  /** Own facets (people library): homeland, faith, calling, people. Sharing one with someone can help. */
  tags?: string[];
  /** Load points from the build (a dwarf's −8): each taken off is a kilogram more carried (plan B6). */
  load?: number;
  /** The weapons and shields they own, by their row in the weapon and shield tables (`Stridssvärd`): their gear from the creator. */
  gear?: string[];
  /** Their silver at the start (plan B6): the creator's, less what they bought there. Put in their purse. */
  silver?: number;
  /** Their equipment packages from the creator, by Swedish key (`Tjuvutrustning`): each a bundle in their pack (plan B6). */
  packages?: string[];
  /** The scripts they read and write (the creator's written languages, `Jargisk skrift`); none, they can't read (plan B11). */
  scripts?: string[];
  /** Their special rules from the creator, as its text (plan B15; those the game reads: `content/chargen/specialrules.ts`). */
  rules?: string[];
  /** The mysteries they have learned (plan B9), as the creator names them: the spells they know come from these. */
  mysteries?: string[];
}

export const NO_DICE: Dice = { n: 0, mod: 0 };

export const diceOf = (h: Hero, id: string): Dice => h.dice[id] ?? NO_DICE;

export const canRoll = (h: Hero, id: string): boolean => diceOf(h, id).n > 0;

export const isAttr = (id: string): boolean => id.startsWith('attr:');
