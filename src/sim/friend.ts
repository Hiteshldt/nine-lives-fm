import { along, angleTo, dist } from './geometry.ts';
import { slide } from './terrain.ts';
import { DT } from './tuning.ts';
import type { Vec } from './types.ts';
import { standing } from './hero.ts';
import type { World } from './world.ts';

/** Crumb, a mouse. Carries the spare sardines, and a small pair of cymbals. */
export interface Friend {
  at: Vec;
  prev: Vec;
  heading: number;
  moving: boolean;
  /** Seconds until the next clash. */
  cool: number;
  /** Counts down while he's making a noise. */
  clash: number;
}

export const newFriend = (at: Vec): Friend => ({ at: { x: at.x - 1, y: at.y + 0.6 }, prev: { ...at }, heading: 0, moving: false, cool: 3, clash: 0 });

const EVERY = 5.5;
const REACH = 3.2;

/**
 * Trots along behind, fetches sardines, and startles whatever is about to hit his friend. Nothing can hurt him. He is
 * very small and very quick, and he has thought about this.
 */
export function stepFriend(w: World, f: Friend): void {
  const hero = w.heroes.find(standing) ?? w.hero;
  f.prev = { ...f.at };
  f.cool -= DT;
  f.clash = Math.max(0, f.clash - DT);
  if (dist(f.at, hero.at) > 14) f.at = { ...hero.at };

  const fish = w.pickups.filter((p) => dist(p.at, hero.at) < 6).sort((a, b) => dist(a.at, f.at) - dist(b.at, f.at))[0];
  const trouble = f.cool <= 0 ? w.foes.filter((e) => e.awake && e.hp > 0 && e.room !== 99 && e.kind !== 'duchess' && dist(e.at, hero.at) < 5).sort((a, b) => dist(a.at, hero.at) - dist(b.at, hero.at))[0] : undefined;
  const behind = along(hero.at, hero.heading + Math.PI * 0.85, 1.5);
  const to = trouble?.at ?? fish?.at ?? behind;
  const d = dist(f.at, to);
  f.moving = d > (trouble ? REACH * 0.6 : fish ? 0.3 : 0.7);
  if (f.moving) {
    f.heading = angleTo(f.at, to);
    f.at = slide(w.terrain, along(f.at, f.heading, Math.min(d, (trouble || d > 4 ? 8.5 : 5.4) * DT)), 0.18, true);
  }
  // Brings the fish the rest of the way.
  if (fish && dist(f.at, fish.at) < 0.8 && !trouble) fish.at = along(fish.at, angleTo(fish.at, hero.at), 7 * DT);
  if (!trouble || dist(f.at, trouble.at) > REACH) return;
  f.cool = EVERY;
  f.clash = 0.5;
  w.events.push({ type: 'clash', at: { ...f.at } });
  for (const e of w.foes) {
    if (!e.awake || e.hp <= 0 || e.room === 99 || e.kind === 'duchess' || dist(e.at, f.at) > REACH) continue;
    e.mode = 'stun';
    e.t = e.champion ? 0.7 : 1.3;
    e.z = 0;
  }
}
