import type { SpellDef } from '../../core/world3d/actions';
import type { MysteryDef } from '../../core/magic';
export { DISSIPATION } from './dissipation';

/**
 * Magic (plan B9; design `director/design/magic.md`): spells in `spells/` and mysteries in `mysteries/`, one file each,
 * found by themselves (`fire-dart`, `fire-lance`: B9 in fights; nine aspects so far, a mystery of three spells each). A spell is cast as an action (`core/world3d/actions.ts`, `spellVerb`); a new spell is a new file.
 */
const spellFiles = import.meta.glob<{ default: SpellDef }>('./spells/*.ts', { eager: true });
const mysteryFiles = import.meta.glob<{ default: MysteryDef }>('./mysteries/*.ts', { eager: true });

const byId = <T extends { id: string }>(xs: T[]): Record<string, T> => Object.fromEntries(xs.map((x) => [x.id, x]));

export const SPELLS: Record<string, SpellDef> = byId(Object.values(spellFiles).map((m) => m.default));
export const MYSTERIES: Record<string, MysteryDef> = byId(Object.values(mysteryFiles).map((m) => m.default));
