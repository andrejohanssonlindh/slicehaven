import type { GateDef } from '../../../core/world3d/actions';

/**
 * The doer reads the script the thing is written in (plan B11, its `writing`): { "gate": "reads" }. The scripts are the
 * creator's written languages (`Jargisk skrift`; written as picked, so `Jargisk` or `jargisk skrift` match too). Offered
 * either way: who can't read it is told so (and still knows there is a letter).
 */
const norm = (s: string): string => s.toLowerCase().replace(/\s*skrift$/, '').trim();

export const readsScript = (scripts: readonly string[] | undefined, script: string): boolean => {
  const want = norm(script);
  return (scripts ?? []).some((s) => {
    const n = norm(s);
    return n === want || n.startsWith(want) || want.startsWith(n) && n.length >= 4;
  });
};

const reads: GateDef = {
  id: 'reads',
  about: 'The doer reads the script the thing is written in (the creator\'s written languages).',
  kind: 'requirement',
  check({ target, doer, world }) {
    const wr = target ? world.things.get(target.kind).writing : undefined;
    if (!wr) return 'There is nothing written here.';
    return readsScript(doer.scripts, wr.script) ? null : 'It is written in a script you can\'t read.';
  },
};

export default reads;
