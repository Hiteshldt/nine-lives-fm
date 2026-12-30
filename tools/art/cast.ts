import { FOOT } from '../../src/shared/spriteSize.ts';
import type { Coat } from '../../src/sim/types.ts';
import { drawCat, type Fur } from './cat.ts';
import { Ink } from './ink.ts';
import { Pixels } from './pixels.ts';

// Everybody in the story who isn't a monster, a boss or Tuna.

const K = '#1a1230';
const wave = (i: number, n: number, off = 0): number => Math.sin((i / n + off) * Math.PI * 2);

const COATS: Record<Coat, [main: string, dark: string, light: string, patch: string]> = {
  ginger: ['#f09a4a', '#c0642c', '#ffc88a', '#fff0d8'], black: ['#463c62', '#2a2242', '#6f6396', '#8f84b8'], grey: ['#9aa0b8', '#666c88', '#c8cee0', '#f0f2fa'],
  cream: ['#f4e0bc', '#cda880', '#fff6e0', '#ffffff'], brown: ['#a56e4a', '#6f4430', '#d09a6c', '#f4dcc0'],
};

/** Mostly head. */
function kitten(coat: Coat, act: 'sit' | 'run' | 'nap', i: number): Ink {
  const p = new Ink(26, 24), [m, d, l, w] = COATS[coat], g = 21;
  if (act === 'nap') {
    p.oval(13, g - 4 - i * 0.5, 9, 4.6 + i * 0.5, d).oval(12, g - 5 - i * 0.5, 8.4, 4 + i * 0.5, m).oval(10, g - 7 - i * 0.5, 4, 1.8, l).oval(7, g - 4, 4.6, 4, m).shape(m, [3, g - 5], [3, g - 10], [7, g - 7]).shape(m, [7, g - 7], [11, g - 10], [11, g - 5]).rect(4, g - 4, 2, 1, K).rect(8, g - 4, 2, 1, K).curve(d, 1.2, [20, g - 3], [24, g], [14, g + 1], [9, g]);
    return p.outline(K) as Ink;
  }
  const run = act === 'run', y = g - 12 - (run ? Math.round(Math.abs(wave(i, 4)) * 2) : 0), x = run ? 15 : 13;
  const s = run ? Math.round(wave(i, 4) * 3) : 0;
  p.curve(d, 1.3, [8, g - 4], [2, g - 4], [2 + i, g - 9], [4, g - 12]).oval(run ? 10 : 12, g - 4, run ? 6.4 : 5, run ? 3.4 : 4.4, m).oval(run ? 12 : 12, g - 3, 3, 2.4, w);
  if (run) for (const [q, k] of [[6, s], [8, -s], [13, -s], [15, s]] as const) p.rect(q + k, g - 2, 2, 3, q % 4 ? m : d);
  else p.rect(9, g - 1, 3, 2, w).rect(14, g - 1, 3, 2, w);
  p.shape(m, [x - 7, y - 1], [x - 6, y - 8], [x - 1, y - 4]).shape(m, [x + 1, y - 4], [x + 6, y - 8], [x + 7, y - 1]).set(x - 5, y - 5, '#ffa0b0').set(x + 5, y - 5, '#ffa0b0');
  p.oval(x, y + 1, 7.6, 6, d).oval(x, y, 7.4, 5.6, m).oval(x - 2, y - 2, 4, 2, l).oval(x, y + 3, 3.6, 2.4, w);
  p.rect(x - 4, y, 2, i % 8 === 7 ? 1 : 3, K).rect(x + 3, y, 2, i % 8 === 7 ? 1 : 3, K).set(x - 4, y, '#ffffff').set(x + 3, y, '#ffffff').set(x, y + 2, '#ff7a8a');
  if (coat === 'ginger' || coat === 'brown') p.rect(x - 1, y - 5, 1, 2, d).rect(x + 1, y - 5, 1, 2, d);
  return p.outline(K) as Ink;
}

/** The gods' own cat. Has never been outside in the rain. */
const SILK: Fur = { k: '#2a2048', w: '#ffffff', s: '#d8cdea', n: '#f0e8fa', v: '#ffffff', r: '#b06ae0', b: '#7a3fb0', h: '#d8a4ff', y: '#ffd76a', J: '#c98d3b' };
function duchess(pose: Parameters<typeof drawCat>[1], act = ''): Ink {
  const { w, h } = FOOT['duchess']!;
  const p = new Ink(w, h), cat = drawCat('side', pose, SILK, false);
  const y = 10;
  // A great deal of tail.
  const s = Math.round(pose.tail * 2);
  for (const [r, c] of [[6, '#cbbde6'], [4.8, '#ffffff']] as const) p.curve(c, r, [15, 30], [6, 32], [3 + s, 24], [6 + s, 15]);
  p.blit(cat, 4, y);
  for (const [a, b] of [[17, 29], [20, 31], [23, 30], [26, 31]] as const) p.oval(a + 1, b - (act === 'leap' ? 1 : 0), 3, 2.4, '#ffffff');
  // The crown goes wherever her head has got to.
  let top = 0;
  while (top < h - 1 && !p.filled(28, top)) top++;
  p.rect(24, top - 1, 9, 2, '#ffd76a').rect(24, top - 3, 1, 2, '#ffd76a').rect(28, top - 4, 1, 3, '#ffd76a').rect(32, top - 3, 1, 2, '#ffd76a').set(28, top - 1, '#ff6aa0');
  return p.outline(SILK.k) as Ink;
}

/** Crumb. Squire. Has a thimble for a helmet and a lot of opinions about cheese. */
function crumb(act: 'idle' | 'run' | 'clash', i: number): Ink {
  const p = new Ink(28, 24), g = 21, m = '#a8866c', d = '#7a5c4c', l = '#d8b898';
  const run = act === 'run', y = g - 7 - (run ? Math.round(Math.abs(wave(i, 4)) * 2) : act === 'idle' ? i % 2 : 0), s = run ? Math.round(wave(i, 4) * 2) : 0;
  p.curve('#e8a0a0', 0.6, [8, g - 2], [2, g - 1], [1, g - 7], [5, g - 9]).oval(11, y + 3, 5, 4.4, d).oval(11, y + 2, 4.6, 4, m).oval(12, y + 4, 2.6, 2.4, l);
  p.rect(8 + s, g - 1, 3, 2, d).rect(13 - s, g - 1, 3, 2, d);
  p.oval(11, y - 7, 3.6, 3.6, d).oval(11, y - 7, 2.2, 2.2, '#f0a8a8').oval(18, y - 7, 3.6, 3.6, d).oval(18, y - 7, 2.2, 2.2, '#f0a8a8');
  p.oval(15, y - 3, 5, 4, m).oval(19, y - 2, 2.6, 2, l).set(21, y - 2, K).rect(16, y - 4, 1, 2, K).rect(13, y - 4, 1, 2, K);
  p.shape('#c8ccdc', [12, y - 6], [13, y - 11], [17, y - 11], [18, y - 6]).rect(11, y - 7, 8, 1, '#8d91ac').set(14, y - 9, '#8d91ac').set(16, y - 10, '#8d91ac').set(13, y - 8, '#ffffff');
  if (act === 'clash') p.oval(6, y, 1.6, 4.4, '#f4c468').oval(24, y, 1.6, 4.4, '#f4c468').line(9, y + 1, 6, y, m).line(16, y + 2, 23, y, m);
  else p.oval(8, y + 1, 1.4, 3, '#c8843c').oval(7, y + 1, 1.2, 3, '#f4c468');
  return p.outline(K) as Ink;
}

/** Icarus. It's going to work this time. */
function icarus(act: 'fly' | 'fall' | 'sit' | 'run', i: number): Ink {
  const p = new Ink(60, 52), skin = '#f0b88c', hair = '#8a4a2c', tunic = '#7fd0e8', lo = '#4a9ac0', g = 46;
  const c = 30, y = act === 'sit' ? g - 14 : g - 22, flap = act === 'fly' ? Math.round(wave(i, 2) * 8) : act === 'fall' ? 9 : -4;
  for (const s of [-1, 1]) {
    p.shape('#d8c8e0', [c + s * 3, y - 3], [c + s * 14, y - 11 - flap], [c + s * 25, y - 6 - flap], [c + s * 20, y + 3 - flap * 0.4], [c + s * 5, y + 6]).shape('#ffffff', [c + s * 3, y - 3], [c + s * 14, y - 9 - flap], [c + s * 23, y - 6 - flap], [c + s * 13, y]);
    for (let k = 0; k < 3; k++) p.line(c + s * (8 + k * 4), y + 2 - flap * 0.3, c + s * (11 + k * 4), y - 6 - flap * 0.8, '#b8a4c8');
    if (act !== 'fly') p.oval(c + s * 18, y + 6 - flap * 0.4, 1.2, 2.4, '#ffd76a');
  }
  p.shape(tunic, [c - 6, y - 5], [c + 6, y - 5], [c + 8, y + 9], [c - 8, y + 9]).shape(lo, [c + 2, y - 5], [c + 6, y - 5], [c + 8, y + 9], [c + 3, y + 9]).rect(c - 6, y + 2, 13, 2, '#e8a23c');
  const step = act === 'run' ? Math.round(wave(i, 2, 0.25) * 5) : 0;
  if (act === 'sit') p.shape(skin, [c - 6, y + 8], [c + 12, y + 8], [c + 14, y + 12], [c - 4, y + 12]).rect(c + 12, y + 7, 4, 5, '#a5683a').rect(c + 15, y + 9, 3, 3, '#a5683a');
  else for (const s of [-1, 1]) p.curve(skin, 1.8, [c + s * 3, y + 9], [c + s * 3, y + 13], [c + s * (3 + step * 0.5), y + 16], [c + s * 3 + s * step, g - 3]).rect(c + s * 3 + s * step - 2, g - 3, 5, 3, '#a5683a');
  const arm = act === 'fly' ? -8 : act === 'fall' ? -12 : 4;
  for (const s of [-1, 1]) p.curve(skin, 1.6, [c + s * 6, y - 3], [c + s * 10, y], [c + s * 11, y + 3 + arm * 0.5], [c + s * 12, y + 5 + arm]);
  p.oval(c, y - 11, 7, 7, skin).shape(hair, [c - 8, y - 9], [c - 7, y - 17], [c, y - 20], [c + 7, y - 17], [c + 8, y - 11], [c + 3, y - 14], [c - 3, y - 14], [c - 6, y - 9]).rect(c - 7, y - 15, 15, 2, '#ffd76a');
  if (act === 'fall' || act === 'sit') { for (const e of [-3, 4]) p.line(c + e - 1, y - 11, c + e + 1, y - 9, K).line(c + e + 1, y - 11, c + e - 1, y - 9, K); p.oval(c + 1, y - 6, 2, act === 'fall' ? 2 : 1, '#8a2f3a'); } else p.rect(c - 3, y - 11, 2, 3, K).rect(c + 3, y - 11, 2, 3, K).rect(c - 1, y - 7, 5, 1, '#8a2f3a').rect(c, y - 6, 3, 1, '#ffffff');
  return p.outline(K) as Ink;
}

/** Stavros looked. Only got as far as the neck, luckily, or unluckily. */
function stavros(i: number): Ink {
  const p = new Ink(42, 64), [lo, mid, hi] = ['#7d7a8c', '#aaa6b6', '#d8d4de'];
  p.rect(8, 56, 26, 6, lo).rect(8, 56, 26, 2, mid).shape(lo, [14, 42], [20, 42], [19, 56], [13, 56]).shape(mid, [21, 42], [28, 42], [29, 56], [23, 56]).shape(mid, [12, 24], [29, 24], [27, 44], [14, 44]).shape(hi, [12, 24], [18, 24], [17, 43], [14, 43]).shape(lo, [13, 38], [28, 38], [31, 47], [11, 47]);
  p.curve(mid, 2.6, [28, 26], [36, 28], [37, 36], [31, 39]).curve(lo, 2.6, [13, 26], [5, 28], [5, 36], [10, 39]);
  p.oval(20, 16, 7.6, 7.8, '#c98468').oval(19, 15, 7, 7, '#f2b48c').shape('#4a2c34', [12, 15], [12, 8], [20, 4], [28, 8], [28, 14], [21, 11]).shape('#4a2c34', [14, 19], [27, 19], [24, 26], [17, 26]).rect(17, 14, 2, i ? 1 : 3, K).rect(23, 14, 2, i ? 1 : 3, K).oval(21, 18, 2.4, 2, '#e8705a').rect(18, 21, 6, i ? 2 : 1, '#8a2f3a');
  p.oval(14, 55, 4, 2, '#6fae52').oval(28, 31, 3, 2, '#5f9a4a');
  return p.outline(K) as Ink;
}

/** Bolt. Colin made it out of what was left. */
function bolt(i: number): Ink {
  const p = new Ink(32, 34), g = 31, y = g - 13 - i;
  p.rect(10, g - 4, 4, 4, '#8a5228').rect(18, g - 4, 4, 4, '#8a5228').oval(16, y + 3, 9, 8, '#8a5228').oval(15, y + 2, 8.4, 7.4, '#c8843c').oval(13, y - 1, 4, 3, '#f4c468').rect(10, y - 1, 14, 6, K).rect(12, y, 3, 4, '#7ff0e0').rect(19, y, 3, 4, '#7ff0e0').set(12, y, '#ffffff').set(19, y, '#ffffff');
  p.line(16, y - 5, 16 + i, y - 11, '#8a5228').oval(16 + i, y - 12, 2.2, 2.2, '#ff7a4a').curve('#8a5228', 1.2, [7, y + 3], [3, y + 5], [3, y + 8], [5, y + 9 - i]).curve('#8a5228', 1.2, [25, y + 3], [29, y + 4], [29, y + 1], [28, y - 1 - i]);
  return p.outline(K) as Ink;
}

export function castFrames(): Record<string, Pixels> {
  const out: Record<string, Pixels> = {};
  for (const coat of Object.keys(COATS) as Coat[]) {
    for (let i = 0; i < 2; i++) { out[`kit_${coat}_sit_${i}`] = kitten(coat, 'sit', i); out[`kit_${coat}_nap_${i}`] = kitten(coat, 'nap', i); }
    for (let i = 0; i < 4; i++) out[`kit_${coat}_run_${i}`] = kitten(coat, 'run', i);
  }
  const still = { phase: 0, swing: 0, stretch: 0, bob: 0, tail: 0 };
  for (let i = 0; i < 4; i++) out[`duchess_move_${i}`] = duchess({ ...still, phase: i / 4, swing: 2.6, bob: -Math.abs(wave(i, 4)), tail: wave(i, 4) });
  out['duchess_windup_0'] = duchess({ ...still, nod: 1.4, bob: 1, tail: 1.6 });
  for (let i = 0; i < 2; i++) {
    out[`duchess_strike_${i}`] = duchess({ ...still, leap: 1, tail: i ? 1 : -1, bob: -1 }, 'leap');
    out[`duchess_stun_${i}`] = duchess({ ...still, sit: true, nod: 1 + i, blink: true, tail: i });
    out[`duchess_sit_${i}`] = duchess({ ...still, sit: true, tail: i * 1.4, blink: false });
    out[`crumb_idle_${i}`] = crumb('idle', i);
    out[`icarus_fly_${i}`] = icarus('fly', i);
    out[`icarus_fall_${i}`] = icarus('fall', i);
    out[`icarus_run_${i}`] = icarus('run', i);
    out[`stavros_${i}`] = stavros(i);
    out[`bolt_${i}`] = bolt(i);
  }
  for (let i = 0; i < 4; i++) out[`crumb_run_${i}`] = crumb('run', i);
  out['crumb_clash_0'] = crumb('clash', 0);
  out['icarus_sit_0'] = icarus('sit', 0);
  return out;
}
