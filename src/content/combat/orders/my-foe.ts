import type { FightOrder } from '../../../core/fightmind';

/** An order to one's side (B8f): Go for the foe I am facing: shoot or cast at them, else run at them. */
const order: FightOrder = {
  id: 'my-foe',
  label: 'At my foe',
  about: 'Go for the foe I am facing: shoot or cast at them, else run at them.',
  target: true,
  lines: [
    { do: 'shoot', at: 'target' },
    { do: 'cast', at: 'target' },
    { do: 'closeIn', run: true, at: 'target' },
    { do: 'strike', at: 'target', weights: { standard: 3, quick: 1, powerful: 2 } },
  ],
};

export default order;
