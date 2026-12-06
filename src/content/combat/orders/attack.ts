import type { FightOrder } from '../../../core/fightmind';

/** An order to one's side (B8f): Go at them: shoot or cast if you can, else run in and fight; how is your own. */
const order: FightOrder = {
  id: 'attack',
  label: 'Attack!',
  about: 'Go at them: shoot or cast if you can, else run in and fight; how is your own.',
  lines: [
    { do: 'shoot' },
    { do: 'cast' },
    { do: 'closeIn', run: true, pick: 'help' },
  ],
};

export default order;
