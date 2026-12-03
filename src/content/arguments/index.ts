import type { ArgueDef } from '../../core/world3d/argue';

/**
 * Social conflicts in a talk (plan B3d), one file each, found by themselves: which talk offer each settles over three
 * rounds against the other person's sheet (rules: `core/world3d/argue.ts`). (A vitest run that misses a brand-new file
 * has a stale glob: edit this file once.)
 */
const files = import.meta.glob<{ default: ArgueDef }>('./*.ts', { eager: true });

/** By the talk offer they settle. */
export const ARGUMENTS: Record<string, ArgueDef> = {};
for (const [path, m] of Object.entries(files)) {
  if (path === './index.ts') continue;
  const d = m.default;
  if (ARGUMENTS[d.offer]) throw new Error(`two arguments settle ${d.offer}`);
  ARGUMENTS[d.offer] = d;
}
