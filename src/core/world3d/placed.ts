import { CHUNK, chunkKey } from './chunks';
import type { FSource } from './filaments3d';
import { type Layout, type PlacedTree, treeProp } from './layout';
import type { PlacedProp } from './props';
import type { Shape, ShapeSource } from './space';
import type { Things } from './things';

/**
 * The things placed out in the world (trees and props, torch posts among them) by chunk, so a
 * map of any size is asked only about the ground that is looked at. A chunk's
 * content is the authored things that stand in it plus, for a map that has a
 * generator, what the generator makes for it (the same every time it is asked,
 * from the chunk's address and the map's seed). The renderer builds a chunk's
 * things when the chunk streams in; walking and the filament field ask for the
 * shapes and sources near a point and never see the rest.
 *
 * Houses are not here (yet): they are few enough to hold whole. See
 * `director/design/world3d-scale.md`.
 */

export interface ChunkContent {
  trees: PlacedTree[];
  props: PlacedProp[];
}

/** Makes the content of chunk (i, j): deterministic, and independent of the order chunks are asked in. */
export type ChunkGenerator = (i: number, j: number) => Partial<ChunkContent>;

const EMPTY: ChunkContent = { trees: [], props: [] };

/** Radius of the leafy shade a generated tree casts on the ground (the same as authored trees get). */
export const SHADE_R = 5;

export class PlacedIndex implements ShapeSource {
  private readonly authored = new Map<string, ChunkContent>();
  private readonly made = new Map<string, ChunkContent>();
  private readonly shapes = new Map<string, Shape[]>();
  private readonly sights = new Map<string, Shape[]>();
  private readonly covers = new Map<string, { shape: Shape; cover: number }[]>();

  constructor(layout: Pick<Layout, 'trees' | 'props'>, private readonly things: Things, private readonly generator?: ChunkGenerator) {
    const at = (x: number, z: number): ChunkContent => {
      const k = chunkKey(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
      let c = this.authored.get(k);
      if (!c) this.authored.set(k, (c = { trees: [], props: [] }));
      return c;
    };
    for (const t of layout.trees) at(t.x, t.z).trees.push(t);
    for (const p of layout.props) at(p.x, p.z).props.push(p);
  }

  /** What stands in chunk (i, j): authored things first, then generated ones. */
  chunk(i: number, j: number): ChunkContent {
    const k = chunkKey(i, j);
    const a = this.authored.get(k);
    let g = this.made.get(k);
    if (!g && this.generator) {
      const m = this.generator(i, j);
      this.made.set(k, (g = { trees: m.trees ?? [], props: m.props ?? [] }));
    }
    if (!g) return a ?? EMPTY;
    if (!a) return g;
    return { trees: [...a.trees, ...g.trees], props: [...a.props, ...g.props] };
  }

  /** Chunks the rectangle touches, as [i, j] pairs. */
  private chunksIn(x0: number, z0: number, x1: number, z1: number): [number, number][] {
    const out: [number, number][] = [];
    for (let j = Math.floor(z0 / CHUNK); j <= Math.floor(z1 / CHUNK); j++) for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++) out.push([i, j]);
    return out;
  }

  /** What blocks feet in chunk (i, j). */
  private shapesOf(i: number, j: number): Shape[] {
    const k = chunkKey(i, j);
    let s = this.shapes.get(k);
    if (!s) {
      const c = this.chunk(i, j);
      const th = this.things;
      s = [...c.trees.flatMap((t) => th.shapes(treeProp(t))), ...c.props.flatMap((p) => th.shapes(p))];
      this.shapes.set(k, s);
    }
    return s;
  }

  /** The obstacles (trunks, posts, props) that may touch a rectangle: whole chunks' worth, each once. */
  near(x0: number, z0: number, x1: number, z1: number): readonly Shape[] {
    // A prop can reach a little past its chunk's edge; ask one metre wider.
    const out = new Set<Shape>();
    for (const [i, j] of this.chunksIn(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5)) for (const s of this.shapesOf(i, j)) out.add(s);
    return [...out];
  }

  /** What stops the eye: trunks and boulders (not posts, crates, fences or bushes) that may touch a rectangle. */
  sightNear(x0: number, z0: number, x1: number, z1: number): readonly Shape[] {
    const out: Shape[] = [];
    for (const [i, j] of this.chunksIn(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5)) {
      const k = chunkKey(i, j);
      let s = this.sights.get(k);
      if (!s) {
        const c = this.chunk(i, j);
        const th = this.things;
        s = [...c.trees.map(treeProp), ...c.props].filter((p) => th.blocksSight(p)).flatMap((p) => th.shapes(p));
        this.sights.set(k, s);
      }
      out.push(...s);
    }
    return out;
  }

  /** What gives cover against shots (plan B8d: a kind's `cover`, things the eye sees over) that may touch a rectangle, with how much. */
  coverNear(x0: number, z0: number, x1: number, z1: number): readonly { shape: Shape; cover: number }[] {
    const out: { shape: Shape; cover: number }[] = [];
    for (const [i, j] of this.chunksIn(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5)) {
      const k = chunkKey(i, j);
      let s = this.covers.get(k);
      if (!s) {
        const c = this.chunk(i, j);
        const th = this.things;
        s = c.props.flatMap((p) => {
          const cover = th.get(p.kind).cover ?? 0;
          return cover > 0 && !th.blocksSight(p) ? th.shapes(p).map((shape) => ({ shape, cover })) : [];
        });
        this.covers.set(k, s);
      }
      out.push(...s);
    }
    return out;
  }

  /** The filament sources (trees, rocks, bushes, torches, wells) that stand in a rectangle. */
  sourcesIn(x0: number, z0: number, x1: number, z1: number): FSource[] {
    const out: FSource[] = [];
    const inside = (x: number, z: number): boolean => x >= x0 && x < x1 && z >= z0 && z < z1;
    for (const [i, j] of this.chunksIn(x0, z0, x1, z1)) {
      const c = this.chunk(i, j);
      const add = (p: PlacedProp): void => {
        const s = inside(p.x, p.z) ? this.things.source(p) : null;
        if (s) out.push(s);
      };
      c.trees.forEach((t) => add(treeProp(t)));
      c.props.forEach(add);
    }
    return out;
  }

  /** How much leafy shade the generated trees put on (x, z), 0..1 (what the ground paints under a forest). */
  shadeAt(x: number, z: number): number {
    if (!this.generator) return 0;
    let shade = 0;
    for (const [i, j] of this.chunksIn(x - SHADE_R, z - SHADE_R, x + SHADE_R, z + SHADE_R)) {
      this.chunk(i, j); // makes it if it has not been made yet
      for (const t of this.made.get(chunkKey(i, j))?.trees ?? []) {
        const d = Math.hypot(x - t.x, z - t.z) / SHADE_R;
        if (d >= 1) continue;
        // The same falloff the ground uses for authored shade (smooth from half the radius to the radius).
        const u = Math.max(0, Math.min(1, (d - 0.5) / 0.5));
        shade = Math.max(shade, 1 - u * u * (3 - 2 * u));
      }
    }
    return shade;
  }

  /** Let go of what was made for chunks `keep` says no to (the map's generator makes it again, the same, if it is asked for). Authored things stay. */
  forget(keep: (i: number, j: number) => boolean): number {
    let n = 0;
    const gone = (k: string): boolean => {
      const [i, j] = k.split(',').map(Number);
      return !keep(i, j);
    };
    for (const k of [...this.made.keys()]) if (gone(k)) { this.made.delete(k); n++; }
    for (const k of [...this.shapes.keys()]) if (gone(k)) this.shapes.delete(k);
    for (const k of [...this.sights.keys()]) if (gone(k)) this.sights.delete(k);
    return n;
  }

  /** Number of chunks whose generated content has been made (a measure of how much of the world has been looked at). */
  get generatedChunks(): number {
    return this.made.size;
  }
}
