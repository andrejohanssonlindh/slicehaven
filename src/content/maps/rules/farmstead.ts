import type { MapRule } from '../../../core/world3d/mapgen';

/**
 * A farmstead (plan C1): a farmhouse at the back of a yard, a barn on one side and a shed on the other, all facing in,
 * the yard trodden bare; open on the fourth side (`opens`, degrees: 0 east, 90 south, the way +z runs; toward the road,
 * as a rule). `yard` is its width in metres. The houses are `<id>` (the farmhouse: a home, or `room`), `<id>-barn` and
 * `<id>-shed`; people live in `<id>`. `well` puts a well in the yard; `mirror` swaps the barn and the shed.
 * { "rule": "farmstead", "id": "farm", "at": [60, -30], "opens": 90, "yard": 14, "well": true }
 */
const farmstead: MapRule = {
  id: 'farmstead',
  about: 'A farm: a farmhouse, a barn and a shed round a trodden yard, open on one side.',
  phase: 'houses',
  keys: ['id', 'at', 'opens', 'yard', 'room', 'roof', 'well', 'mirror', 'seed'],
  expand(use, ctx) {
    const u = use as unknown as { id?: string; at?: [number, number]; opens?: number; yard?: number; room?: string; roof?: string; well?: boolean; mirror?: boolean; seed?: number };
    if (!u.id) return ctx.problem('farmstead: needs an "id"');
    if (!Array.isArray(u.at) || u.at.length !== 2) return ctx.problem(`farmstead ${u.id}: needs "at": [x, z]`);
    const yard = u.yard ?? 14;
    if (!(yard >= 8)) return ctx.problem(`farmstead ${u.id}: "yard" must be 8 metres or more`);
    const [cx, cz] = u.at;
    const a = ((u.opens ?? 90) * Math.PI) / 180;
    // `o` points out of the open side; `p` across the yard (the barn's side).
    const ox = Math.cos(a), oz = Math.sin(a);
    const flip = u.mirror ? -1 : 1;
    const px = -oz * flip, pz = ox * flip;
    // A house's front is its local +z, turned by `rot` to face (fx, fz).
    const facing = (fx: number, fz: number): number => Math.atan2(fx, fz);
    const half = yard / 2, porch = 0.6;
    const seed = u.seed ?? 1;
    const roof = (u.roof ?? 'thatch') as never;
    // The farmhouse: at the back, facing out across the yard.
    const hd = 4.6;
    ctx.houses.push({ id: u.id, size: 'medium', roof, seed, ...(u.room ? { room: u.room } : {}), at: { x: cx - ox * (half + hd / 2 + porch), z: cz - oz * (half + hd / 2 + porch), rot: facing(ox, oz) } });
    // The barn and the shed: on the sides, facing in, a little toward the back.
    const back = yard * 0.1;
    const side = (id: string, plan: string, depth: number, s: number, room: string, walls: string): void => {
      const d = half + depth / 2 + porch;
      ctx.houses.push({ id, plan, room, walls: walls as never, roof: 'shingle', seed: seed + id.length, at: { x: cx + px * s * d - ox * back, z: cz + pz * s * d - oz * back, rot: facing(-px * s, -pz * s) } });
    };
    side(`${u.id}-barn`, 'barn', 6, 1, 'barnfloor', 'plank');
    side(`${u.id}-shed`, 'shed', 3.2, -1, 'woodshed', 'plank');
    // The yard: trodden earth.
    for (let i = -half; i <= half; i += 2.2) for (let j = -half; j <= half; j += 2.2) {
      ctx.mud.push({ x: cx + ox * i + px * j, z: cz + oz * i + pz * j, r: 2.3 });
    }
    // A well, off to the shed's side of the yard.
    if (u.well) ctx.layout.props.push({ kind: 'well', x: cx - px * half * 0.45 + ox * half * 0.2, z: cz - pz * half * 0.45 + oz * half * 0.2, rot: 0, seed });
  },
};

export default farmstead;
