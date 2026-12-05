import type { SpecialRule } from '../../core/specialrules';

/**
 * The creator's special rules the game reads (plan B15, `core/specialrules.ts`), keyed by the rule's text exactly as
 * the creator's data writes it (`regel:` in `content/chargen/`; `tests/specialrules.test.ts` checks every key is one of
 * them). Today: dice on the body's rolls the world makes outside a fight too (death rolls in a fire and for an
 * infection, shock rolls, the daily infection roll). Fear, break risk and the fighting rules come with B8f and B8;
 * magic's with B9.
 */
export const SPECIAL_RULES: Record<string, SpecialRule> = {
  '+1D6 on all bleeding and infection rolls': { dice: { on: ['bleeding', 'infection'], n: 1 } },
  '+1D6 on all death and infection rolls.': { dice: { on: ['death', 'infection'], n: 1 } },
  '+1D6 on all infection and disease rolls.': { dice: { on: ['infection'], n: 1 } },
  '+1D6 on rolls to shake off infections and disease and to resist poisons and drugs.': { dice: { on: ['infection'], n: 1 } },
  '+2D6 on all rolls to resist infections and disease.': { dice: { on: ['infection'], n: 2 } },
  '+1D6 on all shock rolls.': { dice: { on: ['shock'], n: 1 } },
  '−1D6 on all rolls to stop your bleeding.': { dice: { on: ['bleeding'], n: -1 } },
  '+1D6 on all fear rolls.': { dice: { on: ['fear'], n: 1 } },
  '+1D6 on fear rolls.': { dice: { on: ['fear'], n: 1 } },
  '+3D6 on all fear rolls.': { dice: { on: ['fear'], n: 3 } },
  '+2D6 on all amputation and break-risk rolls.': { dice: { on: ['breakrisk'], n: 2 } },
};
