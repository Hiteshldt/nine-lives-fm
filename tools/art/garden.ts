import { Ink } from './ink.ts';
import { dice } from './pixels.ts';
import { INK } from './palette.ts';

type Leaves = readonly [string, string, string, string, string, string, string];
const jade: Leaves = ['#232349', '#233660', '#1f5970', '#238881', '#48b695', '#86e6ae', '#d4fabb'];
const sakura: Leaves = ['#40204a', '#7f2868', '#bb3b73', '#e76186', '#ff9197', '#ffc4b0', '#fff1be'];
const teal: Leaves = ['#222046', '#1e3355', '#244e67', '#357481', '#42a895', '#69c59e', '#c9efa2'];

function sprig(p: Ink, x: number, y: number, c: string, flipped = false) {
  const d = flipped ? -1 : 1;
  p.line(x, y, x + 2 * d, y - 2, c).line(x, y - 1, x + d, y - 2, c);
}

// Model light on large clumps first. Little forks of leaves break up only the edges.
function bough(p: Ink, x: number, y: number, r: number, palette: Leaves, k: number, rand: () => number) {
  const shade = palette[k]!,
    base = palette[k + 1]!,
    top = palette[k + 2]!,
    tip = palette[k + 3]!;
  p.oval(x, y + 1, r, r * 0.78, shade).oval(x - 1, y - 1, r * 0.94, r * 0.69, base);
  for (let i = 0; i < 19; i++) {
    const a = i * 0.33,
      ry = Math.sin(a) * r * 0.63,
      rx = Math.cos(a) * r * 0.87;
    const tx = Math.round(x + rx),
      ty = Math.round(y + ry);
    const s = r * (0.12 + rand() * 0.2);
    const c = ry + rx * 0.25 > r * 0.27 ? shade : ry + rx * 0.25 < -r * 0.36 ? top : base;
    p.oval(tx, ty, s, s * 0.85, c);
    if (i % 2 === 0) sprig(p, tx, ty + 1, ry > 0 ? base : tip, i % 4 === 0);
  }
  p.oval(x - r * 0.25, y - r * 0.35, r * 0.56, r * 0.34, top);
  for (let i = 0; i < r * 0.7; i++) {
    const a = rand() * 6.28;
    const lx = Math.round(x - r * 0.24 + Math.cos(a) * r * 0.56),
      ly = Math.round(y - r * 0.29 + Math.sin(a) * r * 0.33);
    sprig(p, lx, ly, ly < y - r * 0.34 ? tip : base, rand() > 0.5);
  }
}

export function tree(w: number, h: number, seed: number, pink = false): Ink {
  const p = new Ink(w, h),
    r = dice(seed),
    x = Math.floor(w / 2),
    pal = pink ? sakura : seed % 3 ? jade : teal;
  const dark = '#392341',
    mid = '#693d4d',
    glint = '#c57864';
  const g = h - 4;
  p.shape(
    dark,
    [x - 6, g - 28],
    [x + 9, g - 40],
    [x + 4, g - 11],
    [x + 14, g],
    [x + 4, g - 2],
    [x, g + 2],
    [x - 4, g - 1],
    [x - 14, g + 1],
    [x - 5, g - 8],
  );
  p.shape(mid, [x - 3, g - 29], [x + 5, g - 27], [x, g - 12], [x + 2, g - 3], [x - 2, g - 6], [x - 10, g - 1], [x - 3, g - 9]);
  p.line(x - 4, g - 7, x + 1, g - 25, glint).line(x - 6, g - 4, x - 10, g - 2, glint);
  for (const s of [-1, 1]) {
    p.curve(dark, 2.5, [x, g - 13], [x + 12 * s, g - 29], [x + 13 * s, g - 20], [x + 22 * s, g - 40]).curve(
      mid,
      1,
      [x, g - 14],
      [x + 12 * s, g - 30],
      [x + 13 * s, g - 22],
      [x + 22 * s, g - 42],
    );
  }
  for (const [dx, dy, rad, k] of [
    [0, 0.45, 0.24, 0],
    [-0.25, 0.48, 0.175, 0],
    [0.25, 0.46, 0.18, 0],
    [0.05, 0.51, 0.15, 0],
    [0.29, 0.35, 0.145, 1],
    [-0.29, 0.36, 0.15, 1],
    [0.12, 0.36, 0.18, 1],
    [-0.09, 0.43, 0.145, 2],
    [-0.1, 0.26, 0.22, 2],
    [0.16, 0.24, 0.18, 2],
    [-0.02, 0.165, 0.157, 3],
    [-0.24, 0.29, 0.102, 3],
  ] as const)
    bough(p, Math.round(x + dx * w), Math.round(dy * h), Math.round(rad * w), pal, k, r);
  for (let i = 0; i < w; i++) {
    const a = Math.round(2 + r() * (w - 4)),
      b = Math.round(r() * h * 0.51);
    if (p.filled(a, b) && p.filled(a, b - 2)) p.rect(a, b, 2, 1, b < h * 0.23 ? pal[6] : pal[4]).set(a + 1, b + 1, pal[3]);
  }
  for (const a of [x - 13, x - 7, x + 7, x + 11]) {
    sprig(p, a, g - 1, pal[3]);
    sprig(p, a, g - 1, pal[4], true);
  }
  return p.outline(INK);
}

export function hedge(roll: () => number): Ink {
  const p = new Ink(16, 29);
  p.rect(0, 6, 16, 22, jade[1]).rect(0, 6, 16, 13, jade[2]).rect(0, 25, 16, 3, INK);
  for (const x of [1, 8, 15]) {
    bough(p, x, 17, 5, jade, 0, roll);
    bough(p, x, 8 + Math.floor(roll() * 3), 5, jade, 2, roll);
  }
  for (let i = 0; i < 3; i++) {
    const x = 1 + Math.floor(roll() * 14),
      y = 7 + Math.floor(roll() * 12);
    if (i === 1) p.text(['.o.', 'o*o', '.o.'], { o: '#ff89ab', '*': '#ffee8e' }, x - 1, y);
    else sprig(p, x, y, jade[5], true);
  }
  p.rect(0, 23, 16, 2, '#6f5363').rect(0, 23, 16, 1, '#da9991').rect(6, 23, 1, 2, INK);
  return p.outline(INK);
}

export function bush(): Ink {
  const p = new Ink(32, 27),
    roll = dice(22);
  bough(p, 16, 16, 11, jade, 1, roll);
  for (const x of [8, 22]) bough(p, x, 17, 6, jade, 1, roll);
  bough(p, 14, 10, 7, jade, 2, roll);
  for (const [x, y] of [
    [6, 16],
    [17, 11],
    [20, 12],
    [25, 16],
    [11, 8],
  ] as const)
    p.text(['.p.', 'pyp', '.p.'], { p: '#ff8ea8', y: '#fff991' }, x, y);
  return p.outline(INK);
}

const shadow = '#522f4a',
  oak = '#ae6160',
  edge = '#ffbc84',
  shine = '#ffe7ab';
export function fence(roll: () => number, posts: boolean): Ink {
  const p = new Ink(16, 25);
  for (const y of [10, 18]) p.rect(0, y, 16, 4, INK).rect(0, y, 16, 2, oak).rect(0, y, 16, 1, edge);
  for (const x of [1, 9]) {
    const dy = roll() > 0.72 ? 2 : 0;
    p.shape(shadow, [x, 24], [x, 6 + dy], [x + 3, 3 + dy], [x + 6, 6 + dy], [x + 6, 24])
      .rect(x, 7 + dy, 5, 14 - dy, oak)
      .rect(x, 6 + dy, 2, 14 - dy, edge)
      .rect(x + 1, 6 + dy, 4, 4, edge)
      .rect(x + 2, 5 + dy, 2, 2, shine)
      .set(x + 1, 7 + dy, shine);
    for (const y of [11, 18]) p.set(x + 3, y, shadow).set(x + 3, y - 1, shine);
  }
  if (posts)
    p.rect(5, 4, 7, 20, shadow)
      .rect(5, 5, 5, 16, oak)
      .rect(5, 5, 1, 16, edge)
      .rect(4, 2, 9, 4, shadow)
      .rect(4, 2, 9, 2, edge)
      .rect(5, 1, 7, 2, shine);
  return p.outline(INK);
}

export function fenceSide(roll: () => number): Ink {
  const p = new Ink(16, 32);
  p.rect(4, 0, 8, 31, shadow).rect(5, 0, 5, 29, oak).rect(5, 0, 1, 29, edge);
  for (const y of [1, 9, 17, 25]) {
    p.rect(4, y, 8, 3, shadow)
      .rect(5, y, 6, 2, edge)
      .rect(5, y, 3, 1, shine)
      .rect(7, y + 4, 2, 2, roll() > 0.5 ? shadow : edge);
  }
  return p.outline(INK);
}

export function pond(): Ink {
  const p = new Ink(52, 43);
  p.oval(26, 22, 24, 18, '#252d57').oval(26, 22, 21, 15, '#197c9b').oval(26, 25, 19, 11, '#40c2c1');
  for (let i = 0; i < 21; i++) {
    const a = i * 0.3,
      x = Math.round(26 + 21 * Math.cos(a)),
      y = Math.round(22 + 15 * Math.sin(a));
    p.oval(x, y, 4.3, 3.4, '#303457')
      .oval(x, y - 1, 3.6, 2.7, i % 3 ? '#7787ae' : '#537b9e')
      .rect(x - 2, y - 3, 4, 1, '#aec9cf');
  }
  for (const [x, y] of [
    [14, 15],
    [34, 27],
    [18, 30],
  ] as const) {
    p.oval(x, y, 5, 3, '#216176')
      .oval(x, y - 1, 5, 3, '#6fc569')
      .rect(x - 3, y - 3, 5, 1, '#afff86')
      .line(x, y - 1, x + 4, y + 1, '#237e71');
  }
  p.text(['..w.w..', 'w.p.p.w', '.ppypp.', '..rrr..'], { w: '#fff7dc', p: '#ff91be', r: '#ff486a', y: '#ffe27c' }, 31, 21)
    .text(['.w...rrwww..', '..r.rrwwwrr.', '...wwwwwrrrb', '..r..rw.ww..', '.w.....w....'], { w: '#fff0ca', r: '#ff5e3e', b: INK }, 20, 16)
    .rect(21, 11, 7, 1, '#8cfbff')
    .rect(17, 23, 8, 1, '#91ffff')
    .rect(31, 14, 6, 1, '#a0ecff');
  return p;
}
