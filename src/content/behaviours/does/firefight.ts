import { type Behaviour, idle, walkOn } from '../../../core/world3d/behave';

/**
 * Something is burning near them (plan B7; the world says what, and whether they fight it, in `mind.fire`). Who
 * fights it first fetches a bucket if the world found one near (`fire.bucket`: water at hand, the rules' +3D6), then
 * walks up to a metre from it and beats at the flames (*Put out the flames*, with their own sheet) every round until
 * it's out; who doesn't keeps a good way off and watches. Each looks again every second and a half: the world gives them
 * the burning thing nearest them, so when it spreads toward them they move off again (or, who fights it, up to it).
 * { "when": { "fire": true }, "do": "firefight" }, put at the
 * top of everyone's day by the world. (The bucket is set down where they stand once it's out: the world's part.)
 */
interface State {
  /** Seconds before the next try at the flames. */
  wait: number;
  /** On the way to the bucket. */
  fetching: boolean;
  /** Seconds before they look again where they stand against the fire (it may have spread). */
  again: number;
}

/** How near they stand to beat at it, metres (outside the half metre that burns), and how far off the rest keep. */
const NEAR = 1.1;
const AWAY = 8;
/** Close enough to take up the bucket, metres. */
const REACH = 1.3;
/** Seconds between tries: a round. */
const ROUND = 4;
/** Who keeps away moves off again when the fire is this near them (it spread toward them), metres. */
const TOO_NEAR = AWAY * 0.5;
/** Seconds between looks at where they stand. */
const LOOK = 1.5;

const firefight: Behaviour = {
  id: 'firefight',
  about: 'Put out what burns near them (theirs, or if they are bold), fetching a bucket near at hand first; or keep well away from it.',
  keys: [],
  start(_use, mind, ctx): State {
    const f = mind.fire, a = mind.actor;
    if (!f) return { wait: 0, fetching: false, again: LOOK };
    // A bucket first, if there's one near and their hands are free.
    if (f.fight && f.bucket && !ctx.acts?.holds?.(mind)) {
      if (ctx.walking.walkTo(a, f.bucket.x, f.bucket.z, f.bucket.house ? f.bucket.level : undefined) !== null) return { wait: 0, fetching: true, again: LOOK };
    }
    toFire(mind, ctx);
    return { wait: 0, fetching: false, again: LOOK };
  },
  step(_use, mind, ctx, dt) {
    const s = mind.state as State;
    const f = mind.fire;
    const going = walkOn(mind, ctx.walking, dt, f?.fight ? 1.6 : 1.8);
    if (going) return going;
    const a = mind.actor;
    if (s.fetching) {
      s.fetching = false;
      const b = f?.bucket;
      if (b && Math.hypot(b.x - a.x, b.z - a.z) <= REACH) ctx.acts?.fetch?.(mind, b);
      toFire(mind, ctx);
      return idle(mind, ctx.walking, dt);
    }
    if (f) {
      const dx = f.thing.x - a.x, dz = f.thing.z - a.z;
      // The fire they face may be another now (it spread, or one nearer caught): who fights it goes up to it again,
      // who keeps away moves off again if it came too near.
      s.again -= dt;
      if (s.again <= 0) {
        s.again = LOOK;
        const d = Math.hypot(dx, dz);
        if (f.fight ? d > NEAR + 0.6 : d < TOO_NEAR) {
          toFire(mind, ctx);
          if (a.legs.length) return idle(mind, ctx.walking, dt);
        }
      }
      if (f.fight && ctx.acts?.ablaze?.(f.thing)) {
        s.wait -= dt;
        if (s.wait <= 0 && Math.hypot(dx, dz) <= NEAR + 0.6) {
          ctx.acts.act(mind, 'verb:douse', f.thing);
          s.wait = ROUND;
        }
      }
      // Facing the fire, either way.
      const d = Math.hypot(dx, dz) || 1;
      idle(mind, ctx.walking, dt);
      return { dx: dx / d, dz: dz / d, moving: false };
    }
    return idle(mind, ctx.walking, dt);
  },
};

/** Walk toward the fire (who fights it) or away from it along the same line (shorter if the far spot can't be reached). */
function toFire(mind: Parameters<Behaviour['step']>[1], ctx: Parameters<Behaviour['step']>[2]): void {
  const f = mind.fire, a = mind.actor;
  if (!f) return;
  const dx = a.x - f.thing.x, dz = a.z - f.thing.z, d = Math.hypot(dx, dz) || 1;
  const k = f.fight ? NEAR : AWAY;
  for (const m of f.fight ? [k] : [k, k * 0.6, k * 0.35]) {
    if (ctx.walking.walkTo(a, f.thing.x + (dx / d) * m, f.thing.z + (dz / d) * m, f.thing.house ? f.thing.level : undefined) !== null) break;
  }
}

export default firefight;
