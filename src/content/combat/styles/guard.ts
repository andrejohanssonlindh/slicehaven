import type { FightStyle } from '../../../core/fightmind';

/** A guard fights as a soldier does (B8c), a little easier to talk down: keeping the peace is their trade, not killing. */
const style: FightStyle = {
  id: 'job-guard',
  base: 'job-soldier',
  spare: 10,
  lines: [],
};

export default style;
