import { FOOT } from '../../src/shared/spriteSize.ts';
import type { Pose } from './foesNew.ts';
import { Ink } from './ink.ts';

// Small things that come in numbers. Every one faces right.

const K = '#1a1230';
const wave = (i: number, n: number, off = 0): number => Math.sin((i / n + off) * Math.PI * 2);
const sheet = (kind: string): { p: Ink; g: number; c: number } => ({ p: new Ink(FOOT[kind]!.w, FOOT[kind]!.h), g: FOOT[kind]!.ground, c: FOOT[kind]!.cx });

/** Will not be approached from the front. */
export function crab({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('crab');
  const lo = '#a8322c', mid = '#e0563c', hi = '#ff8f5c', up = act === 'windup' ? 5 : act === 'strike' ? -3 : 0, y = g - 9;
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const lift = act === 'move' ? Math.round(Math.max(0, wave(i, 4, k * 0.3 + (s > 0 ? 0.5 : 0))) * 2) : 0; p.curve(lo, 1, [c + s * (5 + k * 2), y + 3], [c + s * (11 + k * 2), y - 1], [c + s * (13 + k * 2), y + 4], [c + s * (11 + k * 3), g - lift]); }
  for (const s of [-1, 1]) {
    const [x, yy] = [c + s * (13 + (act === 'strike' ? 4 : 0)), y - 6 - up];
    p.curve(mid, 1.6, [c + s * 8, y], [c + s * 14, y + 1], [x + s * 3, yy + 7], [x, yy + 3]).oval(x, yy, 5, 4.4, lo).oval(x, yy - 1, 4.2, 3.4, mid).oval(x - 1, yy - 2, 2, 1.4, hi).shape('#00000000', [x - 1, yy - 6], [x + 2, yy - 6], [x, yy]);
    p.line(x - 1, yy - 4, x, yy, K).line(x + 1, yy - 4, x, yy, K);
  }
  p.oval(c, y + 1, 11, 7, lo).oval(c, y - 1, 10.4, 6, mid).oval(c - 3, y - 3, 6, 3, hi);
  for (const [a, b] of [[-5, 1], [0, 2], [5, 1], [2, -3]] as const) p.set(c + a, y + b, lo).set(c + a + 1, y + b, lo);
  for (const s of [-3, 4]) p.rect(c + s, y - 9, 1, 4, lo).oval(c + s, y - 10, 2, 2, '#ffffff').set(c + s + 1, y - 10, K).set(c + s + 1, y - 9, K);
  return p.outline(K) as Ink;
}

/** Works for Maureen. Paid in roses. */
export function bee({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('bee');
  const y = g - 9 + Math.round(wave(i, 4)), flap = i % 2 ? 4 : -1;
  p.oval(c - 3, y - 6 - flap * 0.5, 4, 3 + flap * 0.4, '#dff4ff').oval(c + 2, y - 7 - flap * 0.5, 4, 3 + flap * 0.4, '#ffffff');
  p.oval(c, y, 7.4, 5.4, '#d98a1f').oval(c, y - 1, 7, 4.6, '#ffc83c').oval(c - 1, y - 2, 4, 2, '#ffe894');
  for (const x of [-3, 1]) p.rect(c + x, y - 5, 2, 10, K);
  p.rect(c + 4, y - 2, 2, 3, K).line(c + 5, y - 5, c + 8, y - 8, K).line(c + 3, y - 5, c + 4, y - 9, K).line(c + 3, y - 4, c + 6, y - 3, K);
  const sting = act === 'strike' || act === 'windup' ? 4 : 2;
  p.shape('#fff3d4', [c - 7, y - 1], [c - 7 - sting, y + 1], [c - 7, y + 2]);
  return p.outline(K) as Ink;
}

/** Sleeps upside down, wakes up wrong side up. */
export function bat({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('bat');
  const y = g - 11, f = act === 'strike' ? 5 : Math.round(wave(i, 4) * 6);
  for (const s of [-1, 1]) p.shape('#4a2f7a', [c + s * 3, y - 2], [c + s * 9, y - 7 - f], [c + s * 17, y - 4 - f], [c + s * 14, y + 1 - f * 0.4], [c + s * 11, y + 1], [c + s * 8, y + 4], [c + s * 3, y + 4]).shape('#7a55b4', [c + s * 3, y - 2], [c + s * 9, y - 6 - f], [c + s * 15, y - 4 - f], [c + s * 8, y - 1]);
  p.oval(c, y + 1, 5.6, 6, '#38245e').oval(c, y, 5, 5, '#6a48a0').shape('#6a48a0', [c - 5, y - 3], [c - 5, y - 10], [c - 1, y - 5]).shape('#6a48a0', [c + 1, y - 5], [c + 5, y - 10], [c + 5, y - 3]);
  p.rect(c - 2, y - 2, 2, 2, '#ff6a5a').rect(c + 2, y - 2, 2, 2, '#ff6a5a').rect(c - 1, y + 2, 4, 1, K).set(c - 1, y + 3, '#ffffff').set(c + 2, y + 3, '#ffffff');
  if (act !== 'move') p.oval(c + 1, y + 3, 2, 2, '#7a1f3a').set(c, y + 2, '#ffffff').set(c + 2, y + 2, '#ffffff');
  return p.outline(K) as Ink;
}

/** Overdue. */
export function book({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('book');
  const lo = '#7a2438', mid = '#b83a4c', page = '#fff6dc', ink = '#8a7a9a';
  const open = act === 'strike' ? 13 : act === 'windup' ? 4 : 9 + Math.round(wave(i, 4) * 3), y = g - 17;
  for (const s of [-1, 1]) {
    p.shape(s < 0 ? lo : mid, [c, y - 9], [c + s * 20, y - 9 - open * 0.7], [c + s * 20, y + 12 - open * 0.7], [c, y + 13]);
    p.shape(page, [c, y - 7], [c + s * 18, y - 9 - open * 0.6], [c + s * 18, y + 9 - open * 0.6], [c, y + 10]);
    for (let k = 0; k < 4; k++) p.line(c + s * 4, y - 3 + k * 4, c + s * 15, y - 4 + k * 4 - open * 0.45, ink);
  }
  p.rect(c - 1, y - 8, 2, 20, '#e8d0a0');
  p.rect(c - 7, y - 2, 4, 5, K).rect(c + 4, y - 2, 4, 5, K).set(c - 6, y - 1, '#ff6a5a').set(c + 6, y - 1, '#ff6a5a').line(c - 9, y - 5, c - 3, y - 3, K).line(c + 10, y - 5, c + 4, y - 3, K);
  if (act !== 'move') { p.shape('#7a1f3a', [c - 5, y + 5], [c + 6, y + 5], [c + 4, y + 11], [c - 3, y + 11]); for (let k = -4; k < 6; k += 3) p.rect(c + k, y + 5, 2, 2, '#ffffff'); }
  p.shape('#ffd04a', [c + 2, y + 10], [c + 6, y + 10], [c + 6, y + 20], [c + 4, y + 17], [c + 2, y + 20]);
  return p.outline(K) as Ink;
}
