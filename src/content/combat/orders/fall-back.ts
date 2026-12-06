import type { FightOrder } from '../../../core/fightmind';

/** An order to one's side (B8f): Break off and come back to me; defend if you can't get away. */
const order: FightOrder = {
  id: 'fall-back',
  label: 'Fall back',
  about: 'Break off and come back to me; defend if you can’t get away.',
  lines: [
    { do: 'retreat' },
    { do: 'fallBack' },
  ],
};

export default order;
