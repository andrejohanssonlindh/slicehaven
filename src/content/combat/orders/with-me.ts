import type { FightOrder } from '../../../core/fightmind';

/** An order to one's side (B8f): Keep by me and fight whoever comes at me; shoot from there. */
const order: FightOrder = {
  id: 'with-me',
  label: 'With me',
  about: 'Keep by me and fight whoever comes at me; shoot from there.',
  lines: [
    { do: 'guard', within: 6 },
    { do: 'stayNear', within: 4 },
    { do: 'drawSidearm' },
    { do: 'ready' },
    { do: 'holdGround' },
  ],
};

export default order;
