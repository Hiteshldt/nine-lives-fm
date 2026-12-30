import { FOOT } from '../../src/shared/spriteSize.ts';
import { bat, bee, book, crab } from './foesSmall.ts';
import { colin, ember, golem, hedge, maureen, satyr, type Pose } from './foesNew.ts';
import { Ink } from './ink.ts';

// Every monster faces right. The game flips them.

const K = '#1a1230';
const wave = (i: number, n: number, off = 0): number => Math.sin(((i / n) + off) * Math.PI * 2);
const sheet = (kind: string): { p: Ink; g: number; c: number } => {
  const s = FOOT[kind]!;
  return { p: new Ink(s.w, s.h), g: s.ground, c: Math.floor(s.w / 2) };
};

/** An amphora that has had enough. */
function pot({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('pot');
  const clay = '#c86a3c', dark = '#9a4630', light = '#ec9558', black = '#2a1a2e';
  const squash = act === 'windup' ? 3 : act === 'strike' ? -2 : 0;
  const step = act === 'move' ? Math.round(wave(i, 4) * 2) : 0;
  for (const s of [-1, 1]) p.rect(c - 1 + s * 4, g - 5, 2, 4 - Math.max(0, s * step), dark).rect(c - 2 + s * 4 + (s > 0 ? 1 : 0), g - 1 - Math.max(0, s * step), 4, 2, clay);
  const top = g - 30 + squash;
  p.shape(clay, [c - 5, g - 5], [c - 11, g - 15 + squash], [c - 9, g - 22 + squash], [c - 4, g - 25 + squash], [c + 4, g - 25 + squash], [c + 9, g - 22 + squash], [c + 11, g - 15 + squash], [c + 5, g - 5]);
  p.shape(dark, [c + 3, g - 5], [c + 7, g - 15 + squash], [c + 6, g - 24 + squash], [c + 9, g - 22 + squash], [c + 11, g - 15 + squash], [c + 5, g - 5]);
  p.shape(light, [c - 7, g - 11 + squash], [c - 9, g - 15 + squash], [c - 7, g - 21 + squash], [c - 5, g - 22 + squash], [c - 6, g - 15 + squash]);
  p.rect(c - 5, top + 2, 10, 5, clay).rect(c + 2, top + 2, 3, 5, dark).rect(c - 7, top, 14, 3, light).rect(c + 3, top, 4, 3, clay);
  // Handles, held like fists on hips.
  p.curve(dark, 1, [c - 6, top + 5], [c - 15, top + 4], [c - 13, top + 12], [c - 9, top + 12]).curve(dark, 1, [c + 6, top + 5], [c + 15, top + 4], [c + 13, top + 12], [c + 9, top + 12]);
  p.rect(c - 9, g - 20 + squash, 19, 1, black).rect(c - 10, g - 9 + squash, 18, 1, black);
  // A cross face, painted on by somebody who meant it.
  p.shape(black, [c - 6, g - 18 + squash], [c - 1, g - 15 + squash], [c - 1, g - 12 + squash], [c - 6, g - 13 + squash]).shape(black, [c + 8, g - 18 + squash], [c + 3, g - 15 + squash], [c + 3, g - 12 + squash], [c + 8, g - 13 + squash]);
  p.rect(c - 4, g - 15 + squash, 2, 2, '#ffe07a').rect(c + 4, g - 15 + squash, 2, 2, '#ffe07a');
  p.rect(c - 2, g - 11 + squash, 6, act === 'move' ? 1 : 2, black);
  return p.outline(K) as Ink;
}

/** Fell out of Medusa's hair. Still has the clip in. */
function snake({ i, act }: Pose): Ink {
  const { p, g } = sheet('snake');
  const lo = '#2f8a5b', hi = '#6fd08a', belly = '#d9f0a0';
  const t = (i / 4) * Math.PI * 2;
  const reach = act === 'strike' ? 7 : act === 'windup' ? -4 : 0;
  for (let k = 0; k <= 26; k++) {
    const x = 3 + k * 0.62;
    const y = g - 3 + Math.sin(k * 0.42 - t) * 2.4;
    p.oval(x, y, 1.6 + k * 0.045, 2, lo).oval(x, y - 1, 1.2 + k * 0.04, 1, k % 4 < 2 ? hi : lo);
  }
  const hx = 23 + reach, hy = g - 11 - (act === 'windup' ? 2 : 0);
  p.curve(lo, 2.6, [18, g - 3], [24, g - 2], [15 + reach, g - 11], [hx - 2, hy]).curve(hi, 1, [18, g - 5], [22, g - 4], [14 + reach, g - 12], [hx - 3, hy - 1]);
  p.oval(hx, hy, 5, 4, lo).oval(hx, hy - 1, 5, 3, hi).oval(hx + 3, hy + 2, 3, 1.4, belly);
  if (act === 'strike') p.shape('#d8475a', [hx + 2, hy], [hx + 7, hy - 3], [hx + 7, hy + 4]).rect(hx + 5, hy - 2, 1, 2, '#fff').rect(hx + 5, hy + 2, 1, 2, '#fff');
  else p.rect(hx + 5, hy + 1, 4, 1, '#ff5f6e').set(hx + 9, hy, '#ff5f6e').set(hx + 9, hy + 2, '#ff5f6e');
  p.rect(hx + 1, hy - 3, 2, 3, K).set(hx + 1, hy - 3, '#fff').line(hx - 1, hy - 5, hx + 3, hy - 4, lo);
  p.rect(hx - 4, hy - 4, 4, 3, '#ff7fb0').rect(hx - 4, hy - 4, 4, 1, '#ffc0d8').set(hx - 2, hy - 3, '#fff3c4');
  return p.outline(K) as Ink;
}

/** On a zero-hours contract, permanently. */
function bones({ i, act }: Pose): Ink {
  const { p, g } = sheet('bones');
  const bone = '#f0e6d0', mid = '#cdbda4', dark = '#8f7f78', bronze = '#c98d3b', bronzeHi = '#f2c868', red = '#b8323f';
  const c = 18, bob = act === 'move' ? Math.round(Math.abs(wave(i, 4)) * 1) : 0;
  const step = act === 'move' ? Math.round(wave(i, 4) * 3) : act === 'strike' ? 4 : 0;
  const y = g - 14 - bob + (act === 'windup' ? 1 : 0);
  p.line(c - 2, y + 4, c - 2 - step, g - 1, mid).line(c - 1, y + 4, c - 1 - step, g - 1, mid).rect(c - 3 - step, g - 1, 5, 2, mid);
  p.line(c + 2, y + 4, c + 2 + step, g - 1, bone).line(c + 3, y + 4, c + 3 + step, g - 1, bone).rect(c + 1 + step, g - 1, 5, 2, bone);
  p.rect(c - 4, y + 2, 8, 3, bone).rect(c - 4, y + 4, 8, 1, dark).rect(c - 1, y - 8, 2, 11, bone);
  for (let k = 0; k < 3; k++) p.rect(c - 5, y - 7 + k * 3, 10, 2, k % 2 ? mid : bone).rect(c - 1, y - 6 + k * 3, 2, 1, dark);
  p.shape(red, [c - 6, y + 3], [c + 5, y + 3], [c + 4, y + 8], [c + 2, y + 6], [c, y + 8], [c - 3, y + 6], [c - 5, y + 8]);
  // Skull, helmet and what's left of a plume
  const hx = c + 1, hy = y - 15;
  p.oval(hx, hy, 6.4, 5.8, bone).rect(hx - 3, hy + 4, 8, 3, bone).rect(hx - 3, hy + 6, 8, 1, mid);
  p.rect(hx, hy - 1, 3, 4, K).rect(hx + 4, hy - 1, 2, 4, K).set(hx + 1, hy, '#ff6a4a').set(hx + 4, hy, '#ff6a4a').rect(hx + 3, hy + 3, 1, 2, dark);
  for (let k = 0; k < 4; k++) p.set(hx - 2 + k * 2, hy + 5, dark);
  p.shape(bronze, [hx - 8, hy + 3], [hx - 8, hy - 3], [hx - 4, hy - 8], [hx + 4, hy - 8], [hx + 7, hy - 3], [hx + 7, hy - 2], [hx - 2, hy - 2], [hx - 4, hy + 4]);
  p.rect(hx - 4, hy - 7, 7, 1, bronzeHi).rect(hx - 7, hy - 3, 13, 1, bronzeHi);
  p.shape(red, [hx - 8, hy - 7], [hx - 4, hy - 13], [hx + 5, hy - 12], [hx + 3, hy - 9], [hx - 4, hy - 8], [hx - 10, hy]);
  // Spear
  const reach = act === 'strike' ? 11 : act === 'windup' ? -7 : 0;
  const sy = y - 3;
  p.line(c - 8 + reach, sy + 1, c + 17 + reach, sy - 1, '#8a5a34').line(c - 8 + reach, sy + 2, c + 17 + reach, sy, '#6b432f').shape('#e8eef5', [c + 17 + reach, sy - 3], [c + 25 + reach, sy], [c + 17 + reach, sy + 3]);
  p.oval(c + 7 + reach * 0.5, sy, 2, 2, bone);
  // Shield
  p.oval(c - 4, y - 1, 8, 8, '#7c5a2c').oval(c - 4, y - 2, 7, 7, bronze).oval(c - 5, y - 3, 5, 5, red).oval(c - 5, y - 3, 2, 2, bronzeHi).rect(c - 9, y - 6, 3, 1, bronzeHi);
  return p.outline(K) as Ink;
}

/** A ghost with a queue ticket. He has been waiting since the Bronze Age. */
function shade({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('shade');
  const lo = '#2b8f8c', mid = '#4fc8b8', hi = '#a5f2dc', white = '#eafff6';
  const y = g - 22 + Math.round(wave(i, 4) * 1.5) - (act === 'windup' ? 2 : 0);
  for (let x = -10; x <= 10; x++) {
    const end = g - 3 + Math.round(Math.sin(x * 0.9 + (i / 4) * 6.28) * 2.2) - Math.abs(x) * 0.25;
    p.rect(c + x, y, 1, Math.round(end - y), x > 4 ? lo : x < -6 ? hi : mid);
  }
  p.oval(c, y - 2, 10, 11, mid).oval(c - 2, y - 4, 8, 8, hi).oval(c - 3, y - 6, 4, 4, white);
  p.shape(lo, [c + 6, y - 9], [c + 10, y - 3], [c + 10, y + 8], [c + 7, y + 8]);
  // Toga fold, very formal
  p.shape(white, [c - 10, y + 6], [c + 3, y - 1], [c + 9, y + 2], [c - 8, y + 13]).line(c - 8, y + 9, c + 6, y + 2, mid);
  p.oval(c, y - 5, 1.6, 3, K).oval(c + 6, y - 5, 1.6, 3, K).set(c, y - 7, white).set(c + 6, y - 7, white);
  if (act === 'move') p.rect(c + 1, y, 4, 1, K);
  else p.oval(c + 3, y + 1, 2, act === 'windup' ? 2 : 3, K);
  const lift = act === 'windup' ? -9 : act === 'strike' ? 0 : -1;
  p.oval(c + 12, y + 4 + lift, 3, 2.4, hi);
  if (act === 'windup') p.oval(c + 13, y - 9, 4, 4, '#7fffe0').oval(c + 13, y - 9, 2, 2, '#ffffff');
  else p.rect(c + 12, y - 3 + lift, 5, 6, '#fff3c4').rect(c + 13, y - 1 + lift, 3, 1, '#b8503a');
  return p.outline('#123a48') as Ink;
}

/** Hair by the weather. Complaints to nobody. */
function harpy({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('harpy');
  const lo = '#7a3b6c', mid = '#b0558a', hi = '#e58fae', skin = '#f0c39a', hair = '#e8a23c';
  const flap = act === 'strike' ? -1 : wave(i, 4);
  const y = g - 20;
  for (const s of [-1, 1]) {
    const tip = Math.round(-flap * 12);
    p.shape(s < 0 ? lo : mid, [c + s * 4, y - 3], [c + s * 14, y - 7 + tip * 0.6], [c + s * 24, y - 2 + tip], [c + s * 20, y + 5 + tip * 0.8], [c + s * 14, y + 6 + tip * 0.4], [c + s * 9, y + 8], [c + s * 4, y + 6]);
    p.shape(hi, [c + s * 5, y - 2], [c + s * 14, y - 5 + tip * 0.6], [c + s * 23, y - 1 + tip], [c + s * 13, y - 1 + tip * 0.5]);
    for (let k = 0; k < 3; k++) p.line(c + s * (10 + k * 4), y + tip * (0.3 + k * 0.2), c + s * (12 + k * 3), y + 5 + tip * (0.4 + k * 0.2), lo);
  }
  p.oval(c, y + 3, 6, 8, mid).oval(c - 1, y + 1, 5, 6, hi).shape(lo, [c - 5, y + 9], [c - 12, y + 16], [c - 3, y + 13], [c, y + 11]);
  const claw = act === 'strike' ? 3 : 0;
  for (const s of [-1, 1]) p.line(c + s * 2 + claw, y + 10, c + s * 3 + claw, y + 15, hair).rect(c + s * 3 - 1 + claw, y + 15, 4, 2, hair);
  p.oval(c + 2, y - 8, 6, 6, skin);
  p.shape(hair, [c - 6, y - 5], [c - 8, y - 14], [c - 4, y - 12], [c - 3, y - 18], [c + 1, y - 14], [c + 5, y - 18], [c + 6, y - 13], [c + 10, y - 13], [c + 7, y - 9], [c, y - 10], [c - 2, y - 2]);
  p.rect(c + 2, y - 8, 2, 2, K).rect(c + 6, y - 8, 2, 2, K).line(c + 1, y - 11, c + 4, y - 9, lo).line(c + 8, y - 11, c + 6, y - 9, lo);
  if (act === 'move') p.rect(c + 3, y - 4, 4, 1, '#a8323f');
  else p.oval(c + 5, y - 4, 3, 2, '#a8323f').rect(c + 3, y - 5, 4, 1, '#fff');
  return p.outline(K) as Ink;
}

/** On his break. Still aiming. */
function cherub({ i, act }: Pose): Ink {
  const { p, g, c } = sheet('cherub');
  const skin = '#ffc9a8', shade = '#e39a82', hair = '#ffd766', wing = '#ffffff', wingLo = '#c4d2f5';
  const y = g - 16 + Math.round(wave(i, 4));
  const flap = Math.round(wave(i, 2) * 3);
  p.shape(wingLo, [c - 4, y - 4], [c - 14, y - 11 + flap], [c - 16, y - 4 + flap], [c - 12, y + 1], [c - 4, y + 1]).shape(wing, [c - 4, y - 4], [c - 13, y - 9 + flap], [c - 13, y - 5 + flap], [c - 5, y]);
  p.oval(c, y + 3, 7, 7, shade).oval(c - 1, y + 2, 6, 6, skin).rect(c - 6, y + 6, 13, 4, '#ffffff').rect(c - 6, y + 9, 13, 1, wingLo);
  p.oval(c - 4, y + 12, 3, 3, skin).oval(c + 5, y + 12, 3, 3, shade);
  p.oval(c + 1, y - 9, 8, 7.4, shade).oval(c, y - 10, 7.4, 6.6, skin);
  p.oval(c - 3, y - 15, 5, 3, hair).oval(c + 3, y - 16, 4, 3, hair).oval(c - 7, y - 11, 2, 4, hair).oval(c + 1, y - 18, 2, 2, hair);
  // Sunglasses. Of course.
  p.rect(c - 2, y - 11, 5, 4, K).rect(c + 4, y - 11, 5, 4, K).rect(c - 7, y - 11, 16, 1, K).set(c - 1, y - 10, '#7fa8ff').set(c + 5, y - 10, '#7fa8ff');
  p.rect(c + 2, y - 5, 3, 1, '#b0504a').oval(c - 4, y - 5, 1.5, 1, '#ff9a8a');
  const pull = act === 'windup' ? 5 : 0;
  p.curve('#c98d3b', 1, [c + 9, y - 7], [c + 17, y - 3], [c + 17, y + 6], [c + 9, y + 9]).line(c + 9, y - 7, c + 9 - pull, y + 1, '#fff').line(c + 9 - pull, y + 1, c + 9, y + 9, '#fff');
  if (act !== 'strike') p.line(c + 4 - pull, y + 1, c + 17 - pull, y + 1, '#8a5a34').shape('#ff5f7a', [c + 16 - pull, y - 2], [c + 20 - pull, y + 1], [c + 16 - pull, y + 4]);
  p.oval(c + 7 - pull, y + 1, 2, 2, skin);
  return p.outline(K) as Ink;
}

/** Commissioned to look threatening. Overdelivers. */
function statue({ i, act }: Pose): Ink {
  const { p, g } = sheet('statue');
  const lo = '#8d86ac', mid = '#b9b3d2', hi = '#e2def2', gold = '#e5b040', goldHi = '#ffe08a', crack = '#6a6390';
  const c = 25, step = act === 'move' ? Math.round(wave(i, 4) * 2) : 0;
  const y = g - 26 + (act === 'windup' ? -1 : act === 'strike' ? 3 : 0);
  p.shape(lo, [c - 9, y + 14], [c - 2, y + 14], [c - 3, g], [c - 11, g]).shape(mid, [c + 1, y + 14], [c + 9, y + 14], [c + 11 + step, g], [c + 2 + step, g]).rect(c - 13, g - 2, 11, 4, lo).rect(c + 1 + step, g - 2, 12, 4, mid);
  p.shape(mid, [c - 13, y - 8], [c + 12, y - 8], [c + 9, y + 15], [c - 10, y + 15]).shape(lo, [c + 4, y - 8], [c + 12, y - 8], [c + 9, y + 15], [c + 3, y + 15]).shape(hi, [c - 11, y - 7], [c + 1, y - 7], [c - 1, y - 1], [c - 9, y]);
  p.rect(c - 10, y + 9, 20, 3, gold).rect(c - 10, y + 9, 20, 1, goldHi);
  for (let k = -9; k < 9; k += 5) p.rect(c + k, y + 12, 4, 6, k % 2 ? mid : hi);
  p.oval(c - 14, y - 6, 6, 5, hi).oval(c + 13, y - 6, 6, 5, mid);
  p.oval(c + 1, y - 17, 8, 8, mid).oval(c - 1, y - 19, 6, 5, hi);
  p.shape(gold, [c - 9, y - 12], [c - 9, y - 21], [c - 3, y - 27], [c + 5, y - 27], [c + 10, y - 21], [c + 10, y - 18], [c + 1, y - 18], [c - 3, y - 10]).rect(c - 8, y - 19, 17, 1, goldHi).shape(goldHi, [c - 6, y - 27], [c, y - 32], [c + 8, y - 30], [c + 5, y - 27]);
  const eye = act === 'move' ? '#ffb43c' : '#ff5a3c';
  p.rect(c + 1, y - 16, 3, 2, eye).rect(c + 6, y - 16, 3, 2, eye).rect(c + 3, y - 11, 5, 1, crack);
  p.line(c - 6, y - 5, c - 3, y + 1, crack).line(c - 3, y + 1, c - 5, y + 5, crack).line(c + 5, y, c + 8, y + 6, crack);
  // The hammer goes up, then it goes down.
  const up = act === 'windup', down = act === 'strike';
  const hx = up ? c + 4 : down ? c + 24 : c + 19, hy = up ? y - 33 : down ? y + 20 : y - 2;
  p.curve(mid, 3, [c + 14, y - 4], [c + 19, y], [c + 18, hy + 4], [hx, up ? hy + 11 : hy - 2]).line(hx, hy, hx + (up ? 6 : 0), hy + (up ? 16 : 18), '#8a5a34').line(hx + 1, hy, hx + (up ? 7 : 1), hy + (up ? 16 : 18), '#6b432f');
  p.rect(hx - 7, hy - 4, 15, 9, lo).rect(hx - 7, hy - 4, 15, 3, hi).rect(hx - 7, hy - 4, 3, 9, gold).rect(hx + 5, hy - 4, 3, 9, gold);
  return p.outline(K) as Ink;
}

/** The Minotaur. Terry. Very lost, very embarrassed about it. */
function terry({ i, act }: Pose): Ink {
  const { p, g } = sheet('terry');
  const lo = '#5e3226', mid = '#8a4c34', hi = '#b87248', cream = '#f0dcb8', horn = '#f7ecd0', red = '#b8323f';
  const c = 46, run = act === 'strike';
  const step = Math.round(wave(i, 4) * (run ? 8 : 4)), y = g - 40 + (act === 'windup' ? 5 : 0) + Math.round(Math.abs(wave(i, 4)));
  const lean = run ? 12 : act === 'windup' ? 8 : 0;
  p.shape(lo, [c - 14, y + 16], [c - 2, y + 18], [c - 6 - step, g - 4], [c - 15 - step, g - 4]).shape(mid, [c + 2, y + 18], [c + 14, y + 16], [c + 15 + step, g - 4], [c + 5 + step, g - 4]);
  p.rect(c - 17 - step, g - 5, 13, 6, '#2c1a20').rect(c + 4 + step, g - 5, 13, 6, '#3c242a');
  p.shape(red, [c - 15, y + 13], [c + 15, y + 13], [c + 17, y + 27], [c + 8, y + 23], [c, y + 29], [c - 8, y + 23], [c - 17, y + 27]).rect(c - 15, y + 12, 30, 3, '#e5b040');
  p.curve(lo, 1, [c - 14, y + 12], [c - 28, y + 10], [c - 26, y + 26], [c - 33, y + 22]).oval(c - 33, y + 22, 3, 3, '#3c242a');
  // Chest like a wardrobe
  p.shape(mid, [c - 21 + lean, y - 14], [c + 18 + lean, y - 14], [c + 21 + lean, y - 3], [c + 13, y + 14], [c - 13, y + 14], [c - 23 + lean, y - 2]);
  p.shape(lo, [c + 6 + lean, y - 14], [c + 18 + lean, y - 14], [c + 21 + lean, y - 3], [c + 13, y + 14], [c + 5, y + 14]);
  p.shape(hi, [c - 18 + lean, y - 12], [c - 2 + lean, y - 11], [c - 3 + lean, y - 3], [c - 15 + lean, y - 2]).line(c + 1 + lean, y - 10, c, y + 9, lo).line(c - 8, y + 4, c + 9, y + 4, lo).line(c - 8, y + 9, c + 8, y + 9, lo);
  const arm = act === 'stun' ? -14 : run ? 6 : Math.round(wave(i, 4) * 2);
  p.curve(lo, 6, [c + 18 + lean, y - 8], [c + 30 + lean, y - 2], [c + 27 + lean, y + 8 + arm], [c + 24 + lean, y + 14 + arm]).oval(c + 24 + lean, y + 16 + arm, 6, 5, mid);
  p.curve(mid, 6.5, [c - 20 + lean, y - 8], [c - 32 + lean, y], [c - 29 + lean, y + 10 - arm], [c - 24 + lean, y + 16 - arm]).oval(c - 24 + lean, y + 18 - arm, 6.5, 5.5, hi);
  // Head: low when he means it
  const hx = c + 6 + lean * 1.4, hy = y - 24 + (run || act === 'windup' ? 9 : 0);
  p.shape(horn, [hx - 9, hy - 7], [hx - 22, hy - 9], [hx - 27, hy - 21], [hx - 19, hy - 15], [hx - 8, hy - 13]).shape(horn, [hx + 9, hy - 8], [hx + 22, hy - 11], [hx + 28, hy - 23], [hx + 19, hy - 17], [hx + 8, hy - 14]).line(hx - 21, hy - 11, hx - 10, hy - 9, '#cdb58c').line(hx + 21, hy - 13, hx + 10, hy - 10, '#cdb58c');
  p.oval(hx, hy - 4, 13, 11, mid).oval(hx - 3, hy - 8, 9, 6, hi).oval(hx - 14, hy - 3, 5, 3, lo).oval(hx + 14, hy - 4, 5, 3, lo);
  p.shape('#4a2620', [hx - 7, hy - 14], [hx - 3, hy - 21], [hx, hy - 15], [hx + 4, hy - 21], [hx + 7, hy - 14], [hx + 3, hy - 9], [hx - 4, hy - 10]);
  p.oval(hx + 4, hy + 5, 10, 7, cream).oval(hx + 3, hy + 3, 8, 4, '#fff1d6').oval(hx, hy + 4, 1.6, 2, lo).oval(hx + 9, hy + 4, 1.6, 2, lo).curve('#e5b040', 1, [hx + 2, hy + 6], [hx + 2, hy + 14], [hx + 8, hy + 14], [hx + 8, hy + 6]);
  if (act === 'stun') for (const e of [-3, 7]) p.line(hx + e - 2, hy - 6, hx + e + 2, hy - 2, K).line(hx + e + 2, hy - 6, hx + e - 2, hy - 2, K);
  else p.rect(hx - 4, hy - 6, 4, 4, '#fff').rect(hx + 6, hy - 6, 4, 4, '#fff').rect(hx - 2, hy - 5, 2, 3, K).rect(hx + 8, hy - 5, 2, 3, K).line(hx - 6, hy - 9, hx, hy - 7, K).line(hx + 11, hy - 9, hx + 6, hy - 7, K);
  if (run) p.oval(hx + 15, hy + 7, 4, 2, '#ffffff').oval(hx + 20, hy + 5, 2.4, 2, '#e8eef5');
  return p.outline(K).outline(K) as Ink;
}

/** Three heads, one dog, no agreement. */
function gravy({ i, act }: Pose): Ink {
  const { p, g } = sheet('gravy');
  const lo = '#54264a', mid = '#7d3a5c', hi = '#b05a6c', cream = '#f2cfa0', vest = '#e8c33a', vestLo = '#b48a24', fire = '#ff8a3c';
  const c = 50, run = act === 'strike';
  const step = Math.round(wave(i, 4) * (run ? 7 : 3)), y = g - 30 + (act === 'windup' ? 4 : 0);
  p.curve(lo, 3, [c - 26, y - 4], [c - 42, y - 8], [c - 40, y - 26], [c - 34 + Math.round(wave(i, 4) * 4), y - 30]).oval(c - 34 + Math.round(wave(i, 4) * 4), y - 31, 4, 4, fire);
  for (const [x, s, col] of [[c - 20, 1, lo], [c + 18, -1, lo], [c - 27, -1, mid], [c + 11, 1, mid]] as const) p.shape(col, [x - 6, y + 4], [x + 7, y + 4], [x + 5 + s * step, g - 3], [x - 5 + s * step, g - 3]).rect(x - 7 + s * step, g - 4, 14, 5, cream).rect(x - 3 + s * step, g - 2, 1, 3, mid).rect(x + 2 + s * step, g - 2, 1, 3, mid);
  p.oval(c - 4, y - 2, 31, 16, lo).oval(c - 5, y - 5, 30, 14, mid).oval(c - 10, y - 11, 20, 6, hi);
  // The vest is the same one. It doesn't fit.
  p.shape(vest, [c - 20, y - 16], [c + 8, y - 17], [c + 12, y + 4], [c - 18, y + 5]).shape(vestLo, [c - 19, y - 1], [c + 11, y - 2], [c + 12, y + 4], [c - 18, y + 5]).rect(c - 19, y - 8, 30, 3, '#f4f7ff').rect(c - 8, y - 16, 3, 20, '#f4f7ff');
  const head = (x: number, yy: number, mood: number, s: 1 | -1, open: boolean): void => {
    p.curve(mid, 7, [c + 14, y - 6], [c + 18, y - 14], [x - s * 6, yy + 12], [x - s * 2, yy + 6]).rect(x - 8, yy + 7, 14, 3, '#c23b4b').oval(x - 1, yy + 11, 2.4, 2.4, '#ffd76a');
    p.oval(x, yy, 11, 9.4, mid).oval(x - s, yy - 3, 8, 5, hi);
    p.shape(lo, [x - s * 6, yy - 6], [x - s * 15, yy - 3], [x - s * 14, yy + 9], [x - s * 8, yy + 6]);
    if (open) p.shape('#7a1f30', [x + s * 3, yy + 3], [x + s * 17, yy + 1], [x + s * 15, yy + 10], [x + s * 4, yy + 9]).oval(x + s * 11, yy + 5, 4, 2.4, fire);
    p.oval(x + s * 9, yy + 1, 8, 4, cream).oval(x + s * 15, yy - 1, 2.6, 2, K);
    const ex = x + s * 3 - 1;
    p.rect(ex, yy - 5, 4, 4, mood === 2 ? hi : '#fff').rect(ex + (s > 0 ? 2 : 0), yy - 4, 2, 3, K);
    if (mood === 0) p.line(ex - 2, yy - 8, ex + 4, yy - 6, K).line(ex - 2, yy - 7, ex + 4, yy - 5, K);
    if (mood === 1) p.line(ex - 1, yy - 7, ex + 4, yy - 8, lo);
    if (mood === 2) p.rect(ex, yy - 3, 4, 1, K);
  };
  const b = (n: number): number => Math.round(wave(i, 4, n) * 1.6);
  if (act === 'stun') {
    head(c + 6, y - 32, 0, 1, true);
    head(c + 48, y - 14, 1, -1, false);
    head(c + 38, y - 34, 0, -1, true);
  } else {
    head(c + 10, y - 31 + b(0), 1, 1, run);
    head(c + 44, y - 10 + b(0.33), 2, 1, run);
    head(c + 32, y - 25 + b(0.66), 0, 1, run || act === 'windup');
  }
  return p.outline(K).outline(K) as Ink;
}

/** God of thunder. It is well past his bedtime. */
function bronton({ i, act }: Pose): Ink {
  const { p, g } = sheet('bronton');
  const skin = '#f2b48c', skinLo = '#c98468', robe = '#5566c8', robeLo = '#3c479c', robeHi = '#8898ee', beard = '#b9c3e6', beardLo = '#7f8cc4', gold = '#f0bb45', bolt = '#ffe45c';
  const c = 60, y = g - 60 + Math.round(wave(i, 4) * 1.4);
  p.rect(c - 23, g - 6, 20, 8, '#e87a9c').rect(c + 4, g - 6, 20, 8, '#e87a9c').oval(c - 13, g - 6, 4, 4, '#ffd0de').oval(c + 14, g - 6, 4, 4, '#ffd0de');
  p.shape(robe, [c - 24, y - 6], [c + 24, y - 6], [c + 32, g - 5], [c - 32, g - 5]).shape(robeLo, [c + 10, y - 6], [c + 24, y - 6], [c + 32, g - 5], [c + 12, g - 5]).shape(robeHi, [c - 22, y - 5], [c - 10, y - 5], [c - 16, g - 6], [c - 28, g - 6]);
  for (let k = 0; k < 9; k++) p.oval(c - 25 + (k * 23) % 52, y + 16 + ((k * 17) % 36), 1.6, 1.6, bolt);
  p.rect(c - 32, g - 8, 64, 3, gold);
  const up = act === 'windup', out = act === 'strike';
  const hand: [number, number] = up ? [c + 40, y - 46] : out ? [c + 50, y + 8] : [c + 36, y + 16];
  p.curve(robe, 8, [c + 22, y], [c + 34, y], [hand[0] - 4, hand[1] + 14], [hand[0] - 2, hand[1] + 8]).oval(hand[0], hand[1], 7, 6, skin);
  p.shape(bolt, [hand[0] + 2, hand[1] - 22], [hand[0] + 10, hand[1] - 22], [hand[0] + 4, hand[1] - 6], [hand[0] + 12, hand[1] - 6], [hand[0] - 5, hand[1] + 19], [hand[0], hand[1] + 1], [hand[0] - 7, hand[1] + 1]).shape('#fff8c8', [hand[0] + 3, hand[1] - 20], [hand[0] + 7, hand[1] - 20], [hand[0] - 1, hand[1] - 3], [hand[0] - 5, hand[1] - 1]);
  const yawn = act === 'stun';
  const left: [number, number] = yawn ? [c - 6, y - 20] : [c - 36, y + 18];
  p.curve(robe, 8, [c - 22, y], [c - 38, y + 4], [left[0] - 8, left[1] + 6], [left[0], left[1] + 6]).oval(left[0], left[1], 7, 6, skin);
  // Head, mostly beard
  const hy = y - 26;
  p.oval(c, hy, 17, 16, skinLo).oval(c - 1, hy - 1, 16, 15, skin);
  p.shape(beardLo, [c - 19, hy], [c + 19, hy], [c + 22, hy + 20], [c + 11, hy + 38], [c, hy + 46], [c - 12, hy + 38], [c - 22, hy + 20]);
  p.shape(beard, [c - 18, hy + 1], [c + 13, hy + 2], [c + 15, hy + 18], [c + 5, hy + 33], [c - 3, hy + 42], [c - 14, hy + 34], [c - 20, hy + 18]);
  for (const [x, yy, r] of [[-17, 12, 6], [17, 12, 6], [-13, 26, 6], [12, 26, 6], [0, 36, 6]] as const) p.oval(c + x, hy + yy, r, r, x > 0 ? beardLo : beard);
  p.oval(c - 7, hy + 5, 8, 4, '#dbe2f8').oval(c + 7, hy + 5, 8, 4, '#dbe2f8').oval(c, hy + 1, 4, 4, '#e8906c').oval(c - 1, hy, 2, 2, '#ffc8a4');
  if (yawn) p.oval(c, hy + 12, 6, 7, '#7a2438').oval(c, hy + 15, 4, 3, '#e8707c').rect(c - 11, hy - 5, 7, 2, K).rect(c + 5, hy - 5, 7, 2, K);
  else {
    p.rect(c - 5, hy + 9, 10, 2, '#a8505a').rect(c - 10, hy - 6, 5, 4, '#fff').rect(c + 6, hy - 6, 5, 4, '#fff').rect(c - 7, hy - 6, 2, 4, '#3c6ae0').rect(c + 9, hy - 6, 2, 4, '#3c6ae0').rect(c - 11, hy - 2, 7, 1, skinLo).rect(c + 5, hy - 2, 7, 1, skinLo);
  }
  p.shape(beard, [c - 14, hy - 8], [c - 4, hy - 10 + (yawn ? -3 : 0)], [c - 4, hy - 7], [c - 13, hy - 5]).shape(beard, [c + 14, hy - 8], [c + 4, hy - 10 + (yawn ? -3 : 0)], [c + 4, hy - 7], [c + 13, hy - 5]);
  // Nightcap
  p.shape('#4b3a8f', [c - 18, hy - 9], [c - 12, hy - 25], [c + 4, hy - 34], [c + 22, hy - 28], [c + 34, hy - 12], [c + 28, hy - 12], [c + 18, hy - 19], [c + 18, hy - 9]).shape('#362a6e', [c + 4, hy - 34], [c + 22, hy - 28], [c + 34, hy - 12], [c + 28, hy - 12], [c + 18, hy - 22], [c + 6, hy - 27]);
  for (const [x, yy] of [[-8, -20], [2, -28], [10, -18], [18, -25], [-1, -16]] as const) p.rect(c + x, hy + yy, 3, 1, bolt).rect(c + x + 1, hy + yy - 1, 1, 3, bolt);
  p.rect(c - 20, hy - 12, 40, 6, '#7a68c8').rect(c - 20, hy - 12, 40, 2, '#a596e8').rect(c - 20, hy - 7, 40, 1, '#362a6e').oval(c + 32, hy - 8 + Math.round(wave(i, 4)), 6, 6, gold).oval(c + 34, hy - 10 + Math.round(wave(i, 4)), 5, 5, '#362a6e');
  // Weather in the beard
  p.line(c - 8, hy + 18, c - 4, hy + 24, bolt).line(c - 4, hy + 24, c - 8, hy + 26, bolt).line(c - 8, hy + 26, c - 3, hy + 33, bolt).line(c + 7, hy + 14, c + 4, hy + 19, '#eef2ff').line(c + 4, hy + 19, c + 8, hy + 21, '#eef2ff');
  return p.outline(K).outline(K) as Ink;
}

export function foeFrames(): Record<string, Ink> {
  const out: Record<string, Ink> = {};
  const all = { pot, snake, bones, shade, harpy, cherub, statue, satyr, hedge, ember, golem, crab, bee, bat, book, terry, maureen, gravy, colin, bronton };
  for (const [name, draw] of Object.entries(all)) {
    for (let i = 0; i < 4; i++) out[`${name}_move_${i}`] = draw({ i, act: 'move' });
    out[`${name}_windup_0`] = draw({ i: 0, act: 'windup' });
    for (let i = 0; i < 2; i++) out[`${name}_strike_${i}`] = draw({ i: i * 2 + 1, act: 'strike' });
    if (name === 'hedge') out['hedge_sleep_0'] = draw({ i: 0, act: 'sleep' });
    if (['terry', 'maureen', 'gravy', 'colin', 'bronton'].includes(name)) for (let i = 0; i < 2; i++) out[`${name}_stun_${i}`] = draw({ i: i * 2, act: 'stun' });
  }
  return out;
}
