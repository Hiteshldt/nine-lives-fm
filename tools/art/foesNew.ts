import { FOOT } from '../../src/shared/spriteSize.ts';
import { Ink, mix } from './ink.ts';

// The residents of Maureen's garden and Colin's forge. Every one faces right.

const K = '#1a1230';
export type Pose = { i: number; act: 'move' | 'windup' | 'strike' | 'stun' | 'sleep' };
const wave = (i: number, n: number, off = 0): number => Math.sin((i / n + off) * Math.PI * 2);
const sheet = (kind: string): { p: Ink; g: number; c: number } => {
  const s = FOOT[kind]!;
  return { p: new Ink(s.w, s.h), g: s.ground, c: s.cx };
};

/** Half goat. The half with the horns makes the decisions. */
export function satyr({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('satyr');
  const skin = '#e0a070', lo = '#b57450', hi = '#f6c894', fur = '#7a4a34', furHi = '#a56a48', horn = '#f2e2bc';
  const run = act === 'strike', step = Math.round(wave(i, 4) * (run ? 7 : 3)), y = g - 26 + (act === 'windup' ? 3 : 0) - Math.round(Math.abs(wave(i, 4)) * 2);
  const lean = run ? 9 : act === 'windup' ? 5 : 0;
  for (const [s, col, h] of [[-1, fur, furHi], [1, furHi, '#c98a60']] as const) {
    const k = s * step;
    p.curve(col, 3, [c + s * 3, y + 10], [c + s * 5 + k * 0.4, y + 14], [c + s * 2 + k, y + 18], [c + s * 3 + k, g - 5]).curve(h, 1, [c + s * 3 - 1, y + 10], [c + s * 4 + k * 0.4, y + 14], [c + s * 1 + k, y + 18], [c + s * 2 + k, g - 6]);
    p.rect(c + s * 3 + k - 2, g - 3, 5, 3, '#3a2428');
  }
  p.oval(c, y + 8, 7, 5, fur).oval(c - 1, y + 7, 5, 3, furHi).curve(fur, 1.4, [c - 6, y + 7], [c - 12, y + 5], [c - 13, y], [c - 10, y - 1]);
  p.shape(skin, [c - 6 + lean * 0.5, y - 8], [c + 7 + lean, y - 8], [c + 6 + lean * 0.4, y + 6], [c - 5, y + 6]).shape(lo, [c + 3 + lean, y - 8], [c + 7 + lean, y - 8], [c + 6, y + 6], [c + 2, y + 6]);
  p.shape('#4f8a4a', [c - 7 + lean * 0.5, y - 8], [c - 2 + lean, y - 8], [c - 1, y + 6], [c - 6, y + 6]).shape('#7fb562', [c - 6 + lean * 0.5, y - 7], [c - 4 + lean, y - 7], [c - 3, y + 5], [c - 5, y + 5]);
  // Panpipes on his back, for afterwards.
  for (let k = 0; k < 4; k++) p.rect(c - 11 + k * 2 + lean * 0.4, y - 5 + k, 2, 9 - k * 2, k % 2 ? '#d9a860' : '#f0cf8a');
  const arm = run ? -9 : act === 'windup' ? -5 : Math.round(wave(i, 4) * 3);
  p.curve(skin, 2.4, [c + 5 + lean, y - 5], [c + 11 + lean, y], [c + 10 + lean + arm * 0.4, y + 4], [c + 12 + lean + arm, y + 5]).oval(c + 12 + lean + arm, y + 5, 2.6, 2.6, hi);
  const hx = c + 4 + lean * 1.5, hy = y - 15 + (run ? 6 : act === 'windup' ? 4 : 0);
  p.shape(horn, [hx - 4, hy - 4], [hx - 9, hy - 9], [hx - 9, hy - 17], [hx - 5, hy - 12], [hx, hy - 7]).shape(horn, [hx + 3, hy - 6], [hx + 3, hy - 14], [hx + 8, hy - 19], [hx + 8, hy - 11], [hx + 6, hy - 5]).line(hx - 8, hy - 12, hx - 5, hy - 10, '#c9a878').line(hx + 4, hy - 13, hx + 7, hy - 11, '#c9a878');
  p.oval(hx, hy, 7.5, 7, lo).oval(hx - 1, hy - 1, 6.5, 6, skin).oval(hx - 2, hy - 3, 4, 2.4, hi);
  p.shape('#8a3a2c', [hx - 8, hy + 1], [hx - 7, hy - 6], [hx - 1, hy - 8], [hx + 5, hy - 6], [hx, hy - 4], [hx - 4, hy - 1]).shape(skin, [hx - 7, hy], [hx - 14, hy - 3], [hx - 13, hy + 1], [hx - 7, hy + 3]);
  p.rect(hx + 1, hy - 2, 2, 3, K).rect(hx + 5, hy - 2, 2, 3, K).line(hx, hy - 5, hx + 3, hy - 3, K).line(hx + 8, hy - 5, hx + 5, hy - 3, K).oval(hx + 7, hy + 2, 2, 1.6, '#e8826a');
  p.shape('#8a3a2c', [hx + 1, hy + 5], [hx + 6, hy + 5], [hx + 4, hy + 12]);
  if (run) p.rect(hx + 1, hy + 4, 5, 2, '#ffffff');
  return p.outline(K) as Ink;
}

/** Clipped into the shape of a rabbit. Resents it. Looks like any other hedge until you're close. */
export function hedge({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('hedge');
  const lo = '#2c5a3a', mid = '#4a8a48', hi = '#86bf5a', tip = '#c6e07a';
  const awake = act !== 'sleep', open = act === 'strike' ? 6 : act === 'windup' ? 3 : awake ? 1 : 0;
  const hop = act === 'move' ? Math.round(Math.abs(wave(i, 4)) * 4) : 0, y = g - 18 - hop;
  p.shape('#a85a3a', [c - 10, g - 9], [c + 10, g - 9], [c + 8, g], [c - 8, g]).shape('#d07a4c', [c - 10, g - 9], [c + 2, g - 9], [c + 1, g], [c - 8, g]).rect(c - 12, g - 11, 24, 3, '#e8965e').rect(c + 4, g - 11, 8, 3, '#b8663f');
  if (hop) p.rect(c - 7, g - 11 - hop, 14, hop + 2, '#6b432f');
  const ball = (x: number, yy: number, r: number, h: number): void => { p.oval(x, yy + 1.5, r, h, lo).oval(x, yy, r - 0.6, h - 1, mid).oval(x - r * 0.25, yy - h * 0.3, r * 0.6, h * 0.45, hi); };
  ball(c - 4, y - 1, 15, 11);
  for (const [x, t] of [[c + 2, -1], [c + 11, 1]] as const) { p.curve(lo, 4.4, [x, y - 20], [x + t, y - 28], [x + t * 3, y - 32], [x + t * 3 + (awake ? 0 : 2), y - 36]).curve(mid, 3.2, [x - 1, y - 20], [x + t - 1, y - 28], [x + t * 3 - 1, y - 32], [x + t * 3 - 1, y - 35]).curve('#e08aa0', 1.2, [x, y - 22], [x + t, y - 27], [x + t * 2, y - 30], [x + t * 3, y - 32]); }
  ball(c + 7, y - 13 - open * 0.4, 11, 9);
  if (open > 0) {
    p.shape('#7a1f3a', [c + 5, y - 9], [c + 21, y - 12 - open], [c + 20, y - 5 + open], [c + 6, y - 5]);
    for (let k = 0; k < 4; k++) p.shape('#fff3d4', [c + 7 + k * 3.4, y - 10 - open * 0.6], [c + 10 + k * 3.4, y - 11 - open * 0.7], [c + 8.5 + k * 3.4, y - 7]).shape('#fff3d4', [c + 7 + k * 3.2, y - 5 + open * 0.4], [c + 10 + k * 3.2, y - 5 + open * 0.6], [c + 8.5 + k * 3.2, y - 8 + open * 0.4]);
    const eye = act === 'windup' ? '#fff0a0' : '#ff5a4a';
    p.oval(c + 6, y - 17 - open * 0.4, 2.6, 2.4, eye).oval(c + 13, y - 18 - open * 0.4, 2.6, 2.4, eye).rect(c + 6, y - 18 - open * 0.4, 2, 2, K).rect(c + 13, y - 19 - open * 0.4, 2, 2, K).line(c + 3, y - 22, c + 9, y - 19, K).line(c + 16, y - 23, c + 11, y - 20, K);
  }
  ball(c - 17, y - 4, 5, 4.6);
  for (let k = 0; k < 34; k++) {
    const a = k * 2.4, d = Math.sqrt(k / 34);
    p.set(c - 4 + Math.cos(a) * 13 * d, y - 2 + Math.sin(a) * 9 * d, k % 3 ? hi : tip).set(c - 3 + Math.cos(a) * 13 * d, y - 2 + Math.sin(a) * 9 * d, k % 2 ? mid : lo);
  }
  for (const [x, yy] of [[-14, 2], [-6, -8], [4, 4]] as const) p.oval(c + x, y + yy, 2, 2, '#e8486a').set(c + x, y + yy, '#ffb0c0');
  return p.outline(K) as Ink;
}

/** A spark with ambitions. */
export function ember({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('ember');
  const s = wave(i, 4), up = act === 'windup' ? 5 : act === 'strike' ? -3 : 0;
  const step = Math.round(s * 2);
  p.oval(c - 4 - step, g - 2, 3, 2, '#3a2428').oval(c + 4 + step, g - 2, 3, 2, '#4c2e30');
  const flame = (col: string, r: number, top: number, sway: number): void => { p.shape(col, [c - r, g - 8], [c - r - 1, g - 14], [c - r * 0.6 + sway * 0.4, g - 20 - top * 0.3], [c - r * 0.5 + sway, g - 26 - top], [c + sway * 0.4, g - 21 - top * 0.5], [c + r * 0.4 + sway * 1.4, g - 30 - top], [c + r * 0.6, g - 20], [c + r + 1, g - 14], [c + r, g - 8], [c + r * 0.6, g - 4], [c - r * 0.6, g - 4]); };
  flame('#e8402c', 10, 3 + up, s * 3); flame('#ff8a2c', 8, up, s * 2); flame('#ffd04a', 5.6, -4 + up * 0.6, s * 1.4);
  p.oval(c + 1, g - 11, 5, 5, '#fff2b0');
  p.rect(c, g - 14, 2, 4, K).rect(c + 5, g - 14, 2, 4, K).line(c - 2, g - 17, c + 1, g - 15, K).line(c + 8, g - 17, c + 5, g - 15, K);
  if (act === 'move') p.rect(c + 2, g - 8, 3, 1, K); else p.oval(c + 3, g - 7, 2, 1.6, '#8a1f1f');
  const hx = c + 10, hy = g - 12 - up * 1.6;
  p.curve('#ff8a2c', 1.4, [c + 7, g - 10], [c + 10, g - 9], [hx, hy + 5], [hx, hy + 2]);
  if (act !== 'strike') p.oval(hx + 1, hy - 1, 3.6, 3.4, '#4c2e30').oval(hx, hy - 2, 2, 1.8, '#ff9a3c').set(hx, hy - 2, '#fff2b0');
  return p.outline('#5a1420') as Ink;
}

/** Colin made it to help with the washing up. It is thorough. */
export function golem({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('golem');
  const lo = '#8a5228', mid = '#c8843c', hi = '#f4c468', dark = '#5a3420', glow = act === 'move' ? '#7ff0e0' : '#ff7a4a';
  const spin = act === 'strike', step = act === 'move' ? Math.round(wave(i, 4) * 3) : 0, y = g - 28 + (act === 'windup' ? 3 : 0) - (spin ? 3 : 0);
  if (spin) p.shape(lo, [c - 5, y + 16], [c + 5, y + 16], [c + 1, g], [c - 1, g]).rect(c - 7, y + 17, 14, 3, mid);
  else for (const s of [-1, 1]) p.rect(c + s * 8 - 4, y + 14 - Math.max(0, s * step), 7, g - y - 16, s < 0 ? lo : mid).rect(c + s * 8 - 6, g - 5 - Math.max(0, s * step), 11, 5, s < 0 ? dark : lo);
  p.oval(c, y + 2, 18, 17, lo).oval(c - 1, y, 17, 15.6, mid).oval(c - 5, y - 5, 9, 7, hi).oval(c - 7, y - 8, 3.4, 2.4, '#fff0c0');
  p.rect(c - 18, y + 3, 36, 3, dark).rect(c - 18, y + 3, 36, 1, hi);
  for (let k = -14; k <= 14; k += 7) p.oval(c + k, y + 11 - Math.abs(k) * 0.12, 1.4, 1.4, dark).set(c + k, y + 10 - Math.abs(k) * 0.12, hi);
  p.rect(c - 2, y - 6, 17, 7, K).rect(c + 2 + (spin ? (i % 2) * 5 : 2), y - 5, 6, 5, glow).rect(c + 3 + (spin ? (i % 2) * 5 : 2), y - 4, 2, 2, '#ffffff');
  p.rect(c - 4, y - 21, 8, 6, lo).rect(c - 6, y - 17, 12, 3, mid).rect(c - 1, y - 25, 2, 5, dark).oval(c, y - 26, 2.4, 2.4, glow);
  // Two arms, each ending in something from the kitchen.
  const pan = (x: number, yy: number, flat: boolean): void => { if (flat) p.oval(x, yy, 11, 4, dark).oval(x, yy - 1, 10, 3, '#7a7a90').oval(x - 2, yy - 2, 5, 1.2, '#c8c8dc'); else p.oval(x, yy, 7.6, 8.6, dark).oval(x, yy, 6.4, 7.4, '#7a7a90').oval(x - 1, yy - 2, 3.6, 4, '#a9a9c0'); };
  if (spin) {
    const w = i % 3 === 1 ? 1 : 0.55;
    for (const s of [-1, 1]) { p.line(c + s * 15, y + 2, c + s * 30 * w, y + 3, lo).line(c + s * 15, y + 3, c + s * 30 * w, y + 4, mid); pan(c + s * 31 * w, y + 3, true); }
  } else for (const s of [-1, 1]) {
    const lift = act === 'windup' ? -15 : Math.round(s * wave(i, 4) * 2);
    p.curve(s < 0 ? lo : mid, 2.6, [c + s * 16, y], [c + s * 23, y + 2], [c + s * 23, y + 8 + lift], [c + s * 23, y + 11 + lift]);
    pan(c + s * 24, y + 14 + lift, false);
  }
  return p.outline(K) as Ink;
}

/** Medusa. Maureen to her friends, who are all very still. */
export function maureen({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('maureen');
  const skin = '#8ec07a', skinLo = '#5f945c', skinHi = '#c2e49c', gown = '#e87aa4', gownLo = '#b84a7c', gownHi = '#ffb4cc', scale = '#4a9a6c', scaleLo = '#2f6f58';
  const sway = wave(i, 4) * 2, y = g - 50 + (act === 'windup' ? -3 : 0);
  // The tail does the walking.
  p.curve(scaleLo, 8, [c - 4, g - 22], [c + 24, g - 14], [c + 34, g - 4], [c + 4, g - 5]).curve(scale, 6.4, [c - 5, g - 23], [c + 22, g - 16], [c + 32, g - 7], [c + 4, g - 7]);
  p.curve(scaleLo, 7, [c + 4, g - 5], [c - 26, g - 2], [c - 40, g - 8], [c - 36 + sway, g - 18]).curve(scale, 5.4, [c + 4, g - 7], [c - 26, g - 4], [c - 39, g - 9], [c - 36 + sway, g - 18]).curve(scale, 2.6, [c - 36 + sway, g - 18], [c - 34 + sway, g - 26], [c - 42 + sway, g - 28], [c - 45 + sway * 2, g - 24]);
  for (let k = 0; k < 9; k++) p.oval(c - 32 + k * 7, g - 4 - Math.abs(4 - k) * 0.6, 2.4, 1.4, k % 2 ? '#d8e8a0' : '#b6d488');
  p.shape(gown, [c - 13, y - 4], [c + 13, y - 4], [c + 22, g - 14], [c + 4, g - 8], [c - 20, g - 13]).shape(gownLo, [c + 5, y - 4], [c + 13, y - 4], [c + 22, g - 14], [c + 8, g - 10]).shape(gownHi, [c - 12, y - 3], [c - 6, y - 3], [c - 11, g - 14], [c - 18, g - 14]);
  p.rect(c - 14, y + 12, 28, 4, '#fff0f6').rect(c - 14, y + 15, 28, 1, gownLo).oval(c + 5, y + 14, 4, 3, '#ffffff').line(c + 5, y + 16, c + 9, y + 26, '#ffffff').line(c + 3, y + 16, c + 1, y + 25, '#ffffff');
  for (let k = 0; k < 9; k++) p.oval(c - 14 + k * 3.4, y - 3 + Math.sin(k * 0.8) * 3, 3.4, 3, k > 5 ? '#e8d4ea' : '#ffffff');
  const admire = act === 'stun';
  // Left arm on a hip. Right arm with the mirror, which is the problem.
  p.curve(gownLo, 4.6, [c - 12, y + 1], [c - 25, y + 5], [c - 25, y + 14], [c - 14, y + 15]).oval(c - 14, y + 16, 3.4, 3.4, skinLo);
  const hand: [number, number] = admire ? [c + 27, y - 17] : act === 'windup' ? [c + 8, y - 21] : act === 'strike' ? [c + 28, y + 3] : [c + 24, y + 16];
  p.curve(gown, 5, [c + 12, y], [c + 24, y + 5], [hand[0] + 3, hand[1] + 12], [hand[0], hand[1] + 5]).oval(hand[0], hand[1] + 2, 3.8, 3.8, skin);
  if (act !== 'windup') p.rect(hand[0] - 1, hand[1] - 5, 3, 9, '#f0bb45').oval(hand[0], hand[1] - 13, 8, 9.4, '#c98d3b').oval(hand[0], hand[1] - 13, 6.4, 7.8, '#cfe8ff').oval(hand[0] - 2, hand[1] - 15, 2.4, 3.4, '#ffffff');
  const hx = c + 1, hy = y - 18;
  p.rect(hx - 4, hy + 10, 9, 8, skinLo);
  // Six snakes, five of them in rollers.
  const snakes: [number, number, number, number][] = [[-13, -2, -28, -7], [-11, -9, -26, -24], [-5, -13, -13, -33], [4, -14, 6, -36], [10, -10, 23, -28], [13, -3, 29, -12]];
  snakes.forEach(([ax, ay, bx, by], k) => {
    const w = Math.sin((i / 4) * 6.28 + k * 1.9) * 3, stare = act === 'strike' || act === 'windup' ? 0.85 : 1;
    const [ex, ey] = [hx + bx * stare + w, hy + by * stare + Math.abs(w) * 0.6];
    p.curve(scaleLo, 3.6, [hx + ax, hy + ay], [hx + ax * 1.7, hy + ay - 6], [ex - bx * 0.2, ey + 9], [ex, ey]).curve(k % 2 ? '#6fd08a' : '#58b878', 2.4, [hx + ax, hy + ay - 1], [hx + ax * 1.7, hy + ay - 7], [ex - bx * 0.2, ey + 8], [ex, ey]);
    if (k !== 3) { const [mx, my] = [hx + (ax * 1.4 + bx * stare) / 2 + w * 0.4, hy + (ay + by * stare) / 2]; p.oval(mx, my, 5, 4.4, '#d84a86').oval(mx, my - 1, 4.2, 3.2, '#ff8ab4').rect(mx - 3, my - 1, 7, 1, '#ffd0e0'); }
    p.oval(ex, ey, 4, 3.4, '#6fd08a').oval(ex, ey - 1, 3, 2, '#b4f0a8').rect(ex + (bx > 0 ? 1 : -2), ey - 1, 2, 2, K).rect(ex + (bx > 0 ? 4 : -7), ey + 1, 3, 1, '#ff5f6e');
  });
  p.oval(hx, hy, 15, 14, skinLo).oval(hx - 1, hy - 1, 14, 13, skin).oval(hx - 4, hy - 5, 8, 5, skinHi);
  p.shape(scale, [hx - 15, hy - 2], [hx - 12, hy - 11], [hx, hy - 15], [hx + 12, hy - 11], [hx + 15, hy - 2], [hx + 9, hy - 8], [hx, hy - 10], [hx - 10, hy - 7]);
  if (act === 'strike' || act === 'windup') {
    const hot = act === 'strike';
    for (const s of [-5, 6]) p.oval(hx + s, hy, 5, 4.4, hot ? '#ffffff' : '#ffe45c').oval(hx + s, hy, hot ? 3.4 : 2, hot ? 3 : 2, hot ? '#fff6b0' : '#c02a4a');
    p.line(hx - 11, hy - 7, hx - 2, hy - 4, K).line(hx + 12, hy - 7, hx + 3, hy - 4, K).oval(hx + 1, hy + 8, 4, hot ? 3 : 1.6, '#a01f4a');
  } else if (admire) {
    for (const s of [-5, 6]) p.oval(hx + s - 1.5, hy - 1, 2.4, 2.4, '#ff4a7a').oval(hx + s + 1.8, hy - 1, 2.4, 2.4, '#ff4a7a').shape('#ff4a7a', [hx + s - 4, hy], [hx + s + 4.6, hy], [hx + s, hy + 5]);
    p.curve('#a01f4a', 1, [hx - 4, hy + 7], [hx - 1, hy + 11], [hx + 4, hy + 11], [hx + 7, hy + 7]).oval(hx - 11, hy + 4, 3, 2, '#ff9ab0').oval(hx + 11, hy + 4, 3, 2, '#ff9ab0');
  } else {
    // Reading glasses, worn like a threat.
    p.shape('#c02a5a', [hx - 13, hy - 6], [hx - 1, hy - 4], [hx - 2, hy + 3], [hx - 10, hy + 3]).shape('#c02a5a', [hx + 14, hy - 6], [hx + 2, hy - 4], [hx + 3, hy + 3], [hx + 11, hy + 3]).oval(hx - 6, hy - 1, 3.4, 2.8, '#fff6d8').oval(hx + 7, hy - 1, 3.4, 2.8, '#fff6d8').rect(hx - 6, hy - 2, 2, 3, K).rect(hx + 8, hy - 2, 2, 3, K);
    p.rect(hx - 2, hy + 8, 7, 2, '#c02a5a').rect(hx - 1, hy + 7, 5, 1, '#ff6a8a').set(hx + 9, hy + 6, K);
  }
  return p.outline(K).outline(K) as Ink;
}

/** The Cyclops. Colin. Has lost his contact lens, which is all of them. */
export function colin({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('colin');
  const skin = '#e0935c', skinLo = '#b0633c', skinHi = '#f8bc84', apron = '#6a4a44', apronHi = '#8f6a5a', trouser = '#3c4a78', iron = '#6d7088', ironHi = '#b9bdd4';
  const look = act === 'stun', up = act === 'windup', down = act === 'strike';
  const step = act === 'move' ? Math.round(wave(i, 4) * 4) : 0, y = g - 62 + (look ? 16 : up ? -2 : down ? 5 : Math.round(Math.abs(wave(i, 4)) * 2)), lean = look ? 14 : down ? 9 : 0;
  p.shape(trouser, [c - 20, y + 34], [c - 1, y + 34], [c - 5 - step, g - 5], [c - 22 - step, g - 5]).shape('#2c3860', [c + 1, y + 34], [c + 19, y + 34], [c + 23 + step, g - 5], [c + 6 + step, g - 5]).rect(c - 26 - step, g - 8, 23, 9, '#3a2428').rect(c + 4 + step, g - 8, 24, 9, '#50323a').rect(c + 4 + step, g - 8, 24, 2, '#7a5060');
  p.shape(skin, [c - 27 + lean, y - 10], [c + 25 + lean, y - 10], [c + 27, y + 14], [c + 21, y + 38], [c - 22, y + 38], [c - 29, y + 14]).shape(skinLo, [c + 12 + lean, y - 10], [c + 25 + lean, y - 10], [c + 27, y + 14], [c + 21, y + 38], [c + 12, y + 38]).oval(c - 12 + lean, y - 3, 11, 6, skinHi);
  p.shape(apron, [c - 13 + lean * 0.7, y - 2], [c + 17 + lean * 0.7, y - 2], [c + 23, y + 20], [c + 20, y + 47], [c - 18, y + 47], [c - 21, y + 20]).shape(apronHi, [c - 12 + lean * 0.7, y - 1], [c - 5 + lean * 0.7, y - 1], [c - 11, y + 44], [c - 17, y + 44]).line(c - 13 + lean * 0.7, y - 2, c - 20 + lean, y - 11, apron).line(c + 17 + lean * 0.7, y - 2, c + 20 + lean, y - 11, apron).rect(c - 7, y + 24, 18, 11, '#543a38').rect(c - 7, y + 24, 18, 1, apronHi);
  // Spare tools, a pencil, and a biscuit.
  p.rect(c - 4, y + 17, 2, 9, ironHi).rect(c + 1, y + 18, 2, 8, '#ffd04a').oval(c + 7, y + 23, 3.4, 3.4, '#d9a860').set(c + 6, y + 22, '#7a4a34').set(c + 8, y + 23, '#7a4a34');
  const hammer = (x: number, yy: number, flat: boolean): void => {
    if (flat) p.rect(x - 11, yy - 8, 24, 17, iron).rect(x - 11, yy - 8, 24, 5, ironHi).rect(x - 11, yy - 8, 4, 17, '#ff8a3c').rect(x + 9, yy - 8, 4, 17, '#ff8a3c').rect(x - 10, yy - 7, 2, 15, '#ffe07a').rect(x + 10, yy - 7, 2, 15, '#ffe07a');
    else p.rect(x - 9, yy - 13, 18, 26, iron).rect(x - 9, yy - 13, 6, 26, ironHi).rect(x - 9, yy - 13, 18, 4, '#ff8a3c').rect(x - 9, yy + 9, 18, 4, '#ff8a3c').rect(x - 8, yy - 12, 16, 2, '#ffe07a').rect(x - 8, yy + 10, 16, 2, '#ffe07a');
  };
  if (look) {
    // Both hands out, patting the floor.
    for (const [s, h] of [[-1, 0], [1, 5]] as const) p.curve(s < 0 ? skin : skinLo, 7, [c + s * 24 + lean, y - 2], [c + s * 34 + lean, y + 14], [c + 34 + s * 14, y + 24], [c + 34 + s * 14, g - 14 - h + Math.round(wave(i, 4) * 3)]).oval(c + 34 + s * 14, g - 11 - h, 8, 5, s < 0 ? skinHi : skin);
  } else {
    p.curve(skinLo, 7.6, [c - 24, y - 3], [c - 40, y + 4], [c - 38, y + 18], [c - 32, y + 24]).oval(c - 31, y + 27, 7, 6.4, skin);
    const [hx, hy] = up ? [c + 16, y - 50] : down ? [c + 58, g - 14] : [c + 44, y + 2];
    const grip: [number, number] = up ? [c + 28, y - 26] : down ? [c + 44, y + 22] : [c + 36, y + 22];
    p.line(grip[0], grip[1], hx, hy, '#8a5a34').line(grip[0] + 1, grip[1], hx + 1, hy, '#a5733a').line(grip[0] + 2, grip[1] + 1, hx + 2, hy + 1, '#6b432f').line(grip[0], grip[1] + 1, hx, hy + 1, '#8a5a34');
    hammer(hx, hy, !down);
    p.curve(skin, 7.6, [c + 23 + lean, y - 3], [c + 38 + lean, y + (up ? -8 : 4)], [grip[0] + 6, grip[1] + (up ? 12 : -4)], grip).oval(grip[0], grip[1], 7, 6.4, skinHi);
  }
  const x = c + 2 + lean * 1.3, hy = y - 26 + (look ? 6 : 0);
  p.oval(x, hy, 21, 20, skinLo).oval(x - 1, hy - 1, 20, 19, skin).oval(x - 6, hy - 9, 10, 6, skinHi).oval(x - 20, hy + 2, 4, 5, skinLo);
  p.shape('#4a2c34', [x - 21, hy + 1], [x - 19, hy - 13], [x - 8, hy - 22], [x + 8, hy - 21], [x + 13, hy - 16], [x + 2, hy - 16], [x - 10, hy - 11], [x - 15, hy + 4]).shape('#4a2c34', [x - 12, hy + 10], [x + 15, hy + 10], [x + 12, hy + 20], [x + 2, hy + 24], [x - 9, hy + 20]).shape('#6b4048', [x - 9, hy + 12], [x + 3, hy + 12], [x, hy + 21], [x - 6, hy + 19]);
  if (look) p.shape(skinHi, [x - 9, hy - 6], [x + 14, hy - 6], [x + 13, hy + 2], [x - 8, hy + 2]).line(x - 8, hy - 1, x + 13, hy - 1, K).line(x - 7, hy, x + 12, hy, K).line(x - 6, hy + 1, x - 8, hy + 4, K).line(x + 2, hy + 1, x + 2, hy + 5, K).line(x + 10, hy + 1, x + 12, hy + 4, K).oval(x + 3, hy + 14, 4, 2.4, '#7a1f2c');
  else {
    // One eye. It is doing its best.
    const sq = up || down ? 1 : 0.62;
    p.oval(x + 3, hy - 3, 11.4, 9.4 * sq, '#fff8e8').oval(x + 6, hy - 3, 5.4, 6.2 * sq, '#3f9ab0').oval(x + 7, hy - 3, 2.8, 4 * sq, K).rect(x + 7, hy - 6 * sq - 1, 2, 2, '#ffffff');
    p.shape('#4a2c34', [x - 11, hy - 10 + (up ? -3 : 2)], [x + 4, hy - 13 + (up ? -2 : 4)], [x + 18, hy - 11 + (up ? -4 : 1)], [x + 17, hy - 7 + (up ? -4 : 1)], [x + 4, hy - 9 + (up ? -2 : 4)], [x - 10, hy - 6 + (up ? -3 : 2)]);
    if (up || down) p.oval(x + 3, hy + 14, 6, 3.6, '#7a1f2c').rect(x - 1, hy + 11, 9, 2, '#ffffff'); else p.rect(x - 1, hy + 13, 9, 2, '#7a1f2c');
  }
  p.oval(x + 13, hy + 4, 4, 3, '#ec8a6a').oval(x + 6, hy + 6, 4, 3, mix(skin, '#e8604a', 0.4));
  return p.outline(K).outline(K) as Ink;
}
