import type { Vec } from './types.ts';

export const TAU = Math.PI * 2;

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (from: Vec, to: Vec): number => Math.atan2(to.y - from.y, to.x - from.x);
export const copy = (v: Vec): Vec => ({ x: v.x, y: v.y });

/** The shortest signed turn from one angle to another. */
export function angleDelta(from: number, to: number): number {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function turnTowards(from: number, to: number, maxTurn: number): number {
  return from + clamp(angleDelta(from, to), -maxTurn, maxTurn);
}

/** Moves a value towards a target by at most `step`. */
export function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

export const along = (at: Vec, angle: number, d: number): Vec => ({ x: at.x + Math.cos(angle) * d, y: at.y + Math.sin(angle) * d });
