import type { FightOrder } from '../../../core/fightmind';

/** An order to one's side (B8f): Stay where you stand: fight whoever comes, shoot from there, don't chase. */
const order: FightOrder = {
  id: 'hold',
  label: 'Hold here',
  about: 'Stay where you stand: fight whoever comes, shoot from there, don’t chase.',
  lines: [
    { do: 'drawSidearm' },
    { do: 'ready' },
    { do: 'holdGround' },
  ],
};

export default order;
