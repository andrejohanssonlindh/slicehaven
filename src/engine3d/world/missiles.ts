import * as THREE from 'three';
import type { SpikeWorld } from './index';

/**
 * Things flying through the air (plan B8d): an arrow, a bolt or a thrown weapon from one spot to another on a shallow
 * arc, at a pace the eye can follow (not the real one). Looks only: the rules decided the shot already
 * (`core/combat.ts`). An arrow that misses stays stuck in the ground a while.
 */

/** How fast it is shown flying, metres a second, and the shortest flight, seconds. */
const PACE = 28;
const SHORTEST = 0.25;
/** How long a spent arrow stays stuck in the ground, seconds. */
const STUCK = 30;
/** How high it flies over the shooter's shoulder, and the arc's rise per metre. */
const LOOSE_AT = 1.4;
const RISE = 0.05;

/** `fire`: a dart of flame (a spell, B9): a glowing core in a halo, flying straight. `spell`: the same in the aspect's colour. */
export type MissileKind = 'arrow' | 'bolt' | 'thrown' | 'fire' | 'spell';

/** Halos for spells, by colour (made once each). */
const HALOS = new Map<string, THREE.MeshBasicMaterial>();
const haloOf = (color: string) => {
  let m = HALOS.get(color);
  if (!m) HALOS.set(color, (m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.65, depthWrite: false })));
  return m;
};

interface Flight {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  seconds: number;
  arc: number;
  spin: boolean;
  done: () => void;
  stick: boolean;
}

const SHAFT = new THREE.MeshBasicMaterial({ color: 0x7a5a3a });
const FLETCH = new THREE.MeshBasicMaterial({ color: 0xd8d0c0 });

const FLAME_CORE = new THREE.MeshBasicMaterial({ color: 0xfff0a0 });
const FLAME_HALO = new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0.6, depthWrite: false });

function arrowMesh(kind: MissileKind, tint?: string): THREE.Object3D {
  const g = new THREE.Group();
  if (kind === 'fire' || kind === 'spell') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), FLAME_CORE));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.4), kind === 'spell' && tint ? haloOf(tint) : FLAME_HALO));
    return g;
  }
  const len = kind === 'bolt' ? 0.4 : kind === 'thrown' ? 0.5 : 0.75;
  const thick = kind === 'thrown' ? 0.04 : 0.015;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, len), SHAFT);
  g.add(shaft);
  if (kind !== 'thrown') {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.005, 0.1), FLETCH);
    f.position.z = -len / 2 + 0.06;
    g.add(f);
  }
  return g;
}

export class Missiles {
  private readonly group = new THREE.Group();
  private readonly flying: Flight[] = [];
  private readonly stuck: { mesh: THREE.Object3D; left: number }[] = [];

  constructor(private readonly w: SpikeWorld) {
    w.scene.add(this.group);
  }

  /** Something flies from `a` to `b` (ground spots); resolves when it lands. `stick`: an arrow left standing in the ground there. */
  fly(a: { x: number; z: number }, b: { x: number; z: number }, kind: MissileKind, speed = 1, stick = false, tint?: string): Promise<void> {
    const h = (x: number, z: number) => this.w.store.heightAt(x, z);
    const from = new THREE.Vector3(a.x, h(a.x, a.z) + LOOSE_AT, a.z);
    const to = new THREE.Vector3(b.x, h(b.x, b.z) + (stick ? 0.15 : 1.1), b.z);
    const d = from.distanceTo(to);
    const mesh = arrowMesh(kind, tint);
    this.group.add(mesh);
    return new Promise((done) => {
      this.flying.push({ mesh, from, to, t: 0, seconds: Math.max(SHORTEST, d / PACE) / speed, arc: kind === 'fire' || kind === 'spell' ? 0 : d * RISE, spin: kind === 'thrown', done, stick });
      this.place(this.flying[this.flying.length - 1]);
    });
  }

  private place(f: Flight): void {
    const k = Math.min(1, f.t / f.seconds);
    const p = new THREE.Vector3().lerpVectors(f.from, f.to, k);
    p.y += Math.sin(Math.PI * k) * f.arc;
    f.mesh.position.copy(p);
    // Point along the way it is going (the arc's slope), or tumble end over end.
    const ahead = new THREE.Vector3().lerpVectors(f.from, f.to, Math.min(1, k + 0.02));
    ahead.y += Math.sin(Math.PI * Math.min(1, k + 0.02)) * f.arc;
    f.mesh.lookAt(ahead);
    if (f.spin) f.mesh.rotateX(f.t * 18);
  }

  step(dt: number): void {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.t += dt;
      this.place(f);
      if (f.t < f.seconds) continue;
      this.flying.splice(i, 1);
      if (f.stick) this.stuck.push({ mesh: f.mesh, left: STUCK });
      else this.group.remove(f.mesh);
      f.done();
    }
    for (let i = this.stuck.length - 1; i >= 0; i--) {
      if ((this.stuck[i].left -= dt) > 0) continue;
      this.group.remove(this.stuck[i].mesh);
      this.stuck.splice(i, 1);
    }
  }
}
