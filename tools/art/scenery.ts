import { Ink, mix } from './ink.ts';
import { dice, Pixels } from './pixels.ts';
import { newScenery } from './sceneryNew.ts';
import { townScenery } from './sceneryTown.ts';

const K = '#1a1230';

function column(gold: boolean, broken: boolean): Ink {
  const h = broken ? 50 : 74;
  const p = new Ink(30, h + 4);
  const [lo, mid, hi, cap] = gold ? ['#b9afe0', '#dcd5f6', '#ffffff', '#f0bb45'] : ['#a98d6c', '#d6bf98', '#f4e4c2', '#e6d3ae'];
  const top = broken ? 12 : 12, foot = h - 1;
  p.rect(4, foot - 5, 22, 6, mid).rect(4, foot - 5, 22, 2, hi).rect(20, foot - 5, 6, 6, lo).rect(6, foot - 9, 18, 4, cap).rect(18, foot - 9, 6, 4, mix(cap, '#5a3a2a', 0.3));
  p.rect(8, top, 14, foot - 9 - top, mid);
  for (let x = 0; x < 14; x++) p.rect(8 + x, top, 1, foot - 9 - top, x % 4 === 3 ? lo : x < 3 ? hi : x > 10 ? lo : mid);
  if (broken) {
    p.shape('#00000000', [8, top], [22, top], [22, top + 9], [17, top + 3], [14, top + 7], [10, top + 1]);
    for (let y = top; y < top + 9; y++) for (let x = 8; x < 22; x++) if (y < top + [7, 5, 3, 1, 2, 4, 7, 6, 3, 2, 4, 6, 8, 9][x - 8]!) p.data[(y * p.w + x) * 4 + 3] = 0;
  } else p.rect(5, top - 5, 20, 5, cap).rect(5, top - 5, 20, 1, hi).rect(3, top - 9, 24, 4, mid).rect(3, top - 9, 24, 1, hi).oval(6, top - 3, 2.4, 2.4, hi).oval(24, top - 3, 2.4, 2.4, lo);
  // Ivy, because nobody has been round with a ladder
  if (!gold) for (let k = 0; k < (broken ? 7 : 16); k++) p.oval(9 + ((k * 5) % 7) + Math.sin(k) * 2, foot - 10 - k * 2.6, 2, 1.6, k % 3 ? '#5f8a3d' : '#8fb552');
  return p.outline(K) as Ink;
}

function tree(kind: 'olive' | 'dead' | 'cypress' | 'cloud', seed: number): Ink {
  const roll = dice(seed);
  if (kind === 'cypress') {
    const p = new Ink(30, 82);
    p.rect(13, 68, 5, 12, '#7a5236').rect(16, 68, 2, 12, '#5a3a2a');
    for (let y = 4; y < 72; y++) {
      const w = Math.sin(Math.min(1, (y - 4) / 58) * Math.PI * 0.62) * 11 * (y > 62 ? 1 - (y - 62) / 14 : 1) + Math.sin(y * 0.9) * 1.1;
      for (let x = -w; x <= w; x++) p.set(15 + x, y, x > w * 0.35 ? '#2d5a44' : (Math.sin(y * 0.7 + x * 1.3) > 0.45 ? '#6aa05a' : '#417a4e'));
    }
    return p.outline(K) as Ink;
  }
  const p = new Ink(76, 84);
  if (kind === 'dead') {
    for (const [c, r] of [['#1f1638', 5], ['#4d3b72', 3.4]] as const) {
      p.curve(c, r, [36, 80], [40, 62], [30, 52], [38, 38]).curve(c, r * 0.6, [36, 52], [22, 44], [18, 32], [10, 26]).curve(c, r * 0.6, [37, 42], [48, 34], [52, 24], [64, 20]).curve(c, r * 0.5, [38, 38], [36, 24], [42, 16], [38, 6]).curve(c, r * 0.35, [18, 34], [16, 24], [20, 18], [18, 12]).curve(c, r * 0.35, [52, 27], [56, 34], [64, 34], [68, 38]);
    }
    p.curve('#8468b8', 0.8, [34, 78], [38, 62], [28, 52], [36, 38]);
    for (const [x, y] of [[11, 28], [64, 22], [39, 8], [67, 40], [18, 14]] as const) p.oval(x, y, 2.4, 2.4, '#4fe0c4').oval(x, y, 1, 1, '#d8fff4');
    return p.outline(K) as Ink;
  }
  const cloud = kind === 'cloud';
  const [d, m, l, x] = cloud ? ['#a9a4e0', '#d9d4fa', '#ffffff', '#f9c4dc'] : ['#4f6b45', '#75935a', '#a3b974', '#d2dc9c'];
  for (const [c, r] of [['#5a3a2a', 6], ['#8a6040', 4]] as const) p.curve(cloud ? mix(c, '#c79a45', 0.6) : c, r, [38, 80], [30, 66], [44, 58], [36, 44]).curve(cloud ? mix(c, '#c79a45', 0.6) : c, r * 0.6, [38, 60], [48, 52], [52, 46], [56, 38]);
  const puffs = [[24, 34, 15], [50, 32, 15], [37, 22, 17], [16, 42, 9], [60, 42, 9], [38, 40, 15]] as const;
  for (const [a, b, r] of puffs) p.oval(a, b + 3, r, r * 0.8, d);
  for (const [a, b, r] of puffs) p.oval(a, b, r - 1, r * 0.72, m);
  for (const [a, b, r] of puffs) p.oval(a - 3, b - r * 0.3, r * 0.55, r * 0.32, l);
  for (let k = 0; k < 120; k++) {
    const [a, b, r] = puffs[k % 6]!;
    const [q, t] = [roll() * 6.28, Math.sqrt(roll())];
    p.rect(a + Math.cos(q) * r * t * 0.9, b + Math.sin(q) * r * 0.7 * t, 2, 1, roll() > 0.5 ? l : roll() > 0.6 ? x : d);
  }
  if (!cloud) for (let k = 0; k < 9; k++) p.oval(14 + roll() * 48, 26 + roll() * 20, 1.4, 1.8, '#3a2f4e');
  return p.outline(K) as Ink;
}

function rock(): Ink {
  const p = new Ink(36, 28);
  p.shape('#8a7462', [4, 25], [2, 16], [9, 7], [18, 4], [28, 8], [34, 18], [31, 25]).shape('#b59c80', [5, 18], [10, 8], [18, 5], [22, 12], [14, 16], [8, 21]).shape('#d9c39c', [9, 11], [17, 6], [20, 9], [13, 12]).shape('#6d5a4e', [22, 13], [29, 10], [33, 18], [30, 24], [24, 22]).oval(8, 23, 6, 3, '#6d8843').oval(25, 24, 5, 2, '#7d964a');
  return p.outline(K) as Ink;
}

function brazier(): Ink {
  const p = new Ink(26, 34);
  p.shape('#8a5a2c', [3, 10], [23, 10], [18, 19], [8, 19]).shape('#d99a3e', [3, 10], [14, 10], [11, 19], [8, 19]).rect(2, 8, 22, 3, '#f2c868').rect(16, 8, 8, 3, '#b07830').rect(11, 19, 4, 9, '#b07830').rect(7, 28, 12, 3, '#d99a3e').rect(7, 30, 12, 1, '#8a5a2c').rect(6, 7, 14, 2, '#5a2a24');
  return p.outline(K) as Ink;
}

function bust(): Ink {
  const p = new Ink(28, 50);
  p.rect(5, 32, 18, 14, '#cdb58e').rect(17, 32, 6, 14, '#a98d6c').rect(4, 30, 20, 3, '#f4e4c2').rect(3, 45, 22, 3, '#d6bf98').rect(8, 37, 9, 1, '#8a7052').rect(8, 40, 7, 1, '#8a7052');
  // It is a bust of a dog. Somebody has already been at the nose.
  p.shape('#e9dcc4', [5, 30], [8, 22], [19, 22], [22, 30]).oval(14, 15, 9, 9, '#d6c8ae').oval(12, 13, 7, 7, '#f6ecd8').oval(5, 15, 3, 6, '#b9a88c').oval(23, 15, 3, 6, '#a39276').oval(15, 19, 5, 4, '#fffaf0').rect(10, 12, 2, 3, '#5a4a3e').rect(17, 12, 2, 3, '#5a4a3e').rect(13, 17, 5, 2, '#5a4a3e');
  return p.outline(K) as Ink;
}

/** Where the sunbeam used to be. */
function altar(): Ink {
  const p = new Ink(60, 34);
  p.rect(6, 12, 48, 18, '#cdb58e').rect(38, 12, 16, 18, '#a98d6c').rect(3, 7, 54, 6, '#f4e4c2').rect(3, 11, 54, 2, '#b99c74').rect(3, 29, 54, 3, '#d6bf98');
  for (let x = 10; x < 50; x += 8) p.rect(x, 17, 5, 1, '#b8503a').rect(x, 17, 1, 6, '#b8503a').rect(x + 4, 19, 1, 4, '#b8503a').rect(x + 2, 22, 3, 1, '#b8503a');
  p.oval(30, 8, 17, 3, '#e8483f').oval(29, 7, 15, 2.4, '#ff8a6a').rect(20, 7, 20, 1, '#c5303f');
  return p.outline(K) as Ink;
}

function temple(): Ink {
  const p = new Ink(196, 116);
  const [lo, mid, hi] = ['#b59a76', '#dcc7a0', '#f6e8c8'];
  p.rect(4, 100, 188, 12, mid).rect(4, 100, 188, 3, hi).rect(10, 94, 176, 6, mid).rect(10, 94, 176, 2, hi).rect(4, 110, 188, 2, lo);
  p.rect(18, 44, 160, 50, '#5a3f4a').rect(78, 52, 40, 42, '#2c1c34').oval(98, 52, 20, 14, '#2c1c34').rect(84, 90, 28, 4, '#7a3a3a');
  for (const x of [16, 42, 68, 114, 140, 166]) {
    p.rect(x, 46, 14, 48, mid);
    for (let k = 0; k < 14; k++) p.rect(x + k, 46, 1, 48, k % 4 === 3 ? lo : k < 3 ? hi : k > 10 ? lo : mid);
    p.rect(x - 2, 42, 18, 4, hi).rect(x - 2, 91, 18, 4, mid);
  }
  p.rect(8, 32, 180, 11, mid).rect(8, 32, 180, 2, hi).rect(8, 41, 180, 2, lo);
  for (let x = 14; x < 182; x += 12) p.rect(x, 35, 6, 5, '#b8503a').rect(x + 2, 35, 1, 5, '#7a2f2a');
  p.shape(mid, [4, 32], [98, 3], [192, 32]).shape('#2f7f8c', [26, 30], [98, 8], [170, 30]).shape(hi, [4, 32], [98, 3], [98, 7], [16, 32]);
  // The pediment shows the founding of the temple, which was a nap.
  p.oval(98, 25, 22, 6, '#f6e8c8').oval(78, 23, 7, 6, '#f6e8c8').shape('#f6e8c8', [72, 21], [72, 13], [77, 18]).shape('#f6e8c8', [79, 18], [84, 13], [84, 21]).curve('#f6e8c8', 2, [118, 26], [132, 26], [128, 18], [122, 21]).rect(74, 23, 3, 1, '#2f7f8c').rect(79, 23, 3, 1, '#2f7f8c');
  for (const [x, y] of [[20, 60], [172, 56], [46, 52], [118, 48]] as const) for (let k = 0; k < 9; k++) p.oval(x + Math.sin(k * 1.7) * 3, y + k * 4, 2.4, 1.8, k % 3 ? '#5f8a3d' : '#8fb552');
  return p.outline(K) as Ink;
}

function vase(n: number): Ink {
  const p = new Ink(20, 26);
  const [m, l, d] = [['#c86a3c', '#ec9558', '#8f3f2c'], ['#3f8a96', '#7cc4c0', '#285f72'], ['#e0c08a', '#fbe6bc', '#a98550']][n]!;
  p.shape(m!, [6, 23], [2, 14], [5, 8], [7, 6], [13, 6], [15, 8], [18, 14], [14, 23]).shape(l!, [6, 20], [3, 14], [6, 8], [8, 8], [6, 14]).shape(d!, [12, 22], [15, 14], [13, 7], [15, 8], [18, 14], [14, 23]).rect(6, 3, 8, 3, m!).rect(5, 2, 10, 2, l!).rect(4, 13, 13, 1, '#2a1a2e').rect(4, 17, 12, 1, '#2a1a2e').rect(7, 14, 2, 3, '#2a1a2e').rect(11, 14, 2, 3, '#2a1a2e');
  return p.outline(K) as Ink;
}

function chest(open: boolean): Ink {
  const p = new Ink(34, 32);
  if (open) p.shape('#7a4a2c', [3, 16], [5, 4], [29, 4], [31, 16]).rect(5, 4, 24, 2, '#f2c868').rect(4, 14, 26, 6, '#2c1c34').rect(6, 16, 22, 3, '#ffe07a');
  else p.shape('#a5683a', [3, 17], [3, 11], [7, 6], [27, 6], [31, 11], [31, 17]).shape('#c98a4e', [5, 12], [8, 7], [26, 7], [28, 10], [7, 11]).rect(3, 15, 28, 2, '#f2c868');
  p.rect(3, 17, 28, 12, '#8f5530').rect(3, 17, 28, 2, '#b8763f').rect(24, 17, 7, 12, '#6f3f26').rect(3, 17, 3, 12, '#f2c868').rect(28, 17, 3, 12, '#c98d3b').rect(14, 15, 6, 7, '#f2c868').rect(16, 17, 2, 3, K);
  return p.outline(K) as Ink;
}

/** Sacred scratching post. Heals the body. Ruins the furniture. */
function post(lit: boolean): Ink {
  const p = new Ink(34, 56);
  p.oval(17, 49, 14, 4.6, '#8f7a5e').oval(17, 47, 14, 4.4, '#d6bf98').oval(17, 46, 11, 3, '#efe0c0');
  for (let y = 14; y < 46; y++) p.rect(12, y, 10, 1, y % 3 === 0 ? '#a5733a' : y % 3 === 1 ? '#d9a860' : '#c08c4e').set(20, y, '#8a5a34').set(21, y, '#8a5a34');
  p.line(14, 22, 16, 32, '#fff0c8').line(16, 21, 18, 31, '#fff0c8').line(18, 23, 19, 30, '#fff0c8');
  p.oval(17, 12, 10, 5, '#8f7a5e').oval(17, 10, 10, 5, '#d6bf98').oval(16, 9, 8, 3, '#f4e4c2');
  p.oval(17, 5, 4, 4, lit ? '#ffe07a' : '#7a6a8a').oval(16, 4, 2, 2, lit ? '#ffffff' : '#a99ab8');
  return p.outline(K) as Ink;
}

const small = {
  spike(): Ink {
    const p = new Ink(34, 58);
    p.shape('#3a2d5c', [3, 54], [9, 22], [14, 34], [19, 4], [25, 32], [31, 54]).shape('#6a55a0', [6, 54], [10, 26], [13, 38], [19, 7], [18, 40], [14, 54]).shape('#9a82d0', [9, 40], [10, 28], [12, 38]).line(18, 12, 17, 32, '#b8a2ea');
    return p.outline(K) as Ink;
  },
  skulls(): Ink {
    const p = new Ink(36, 32);
    const one = (x: number, y: number, r: number): void => { p.oval(x, y, r, r * 0.9, '#c9bda8').oval(x - 1, y - 1, r - 1.4, r * 0.7, '#f0e6d0').rect(x - 3, y, 3, 3, K).rect(x + 2, y, 3, 3, K).rect(x - 2, y + r * 0.7, 5, 2, '#a99c8a'); };
    one(9, 22, 7); one(26, 22, 7); one(18, 11, 8);
    p.line(4, 28, 14, 26, '#e0d4bc').line(20, 28, 31, 26, '#e0d4bc');
    return p.outline(K) as Ink;
  },
  mushroom(): Ink {
    const p = new Ink(32, 38);
    for (const [x, y, r, h] of [[11, 18, 10, 16], [23, 26, 7, 9]] as const) p.rect(x - 2, y, 5, h, '#cfe8e0').rect(x + 1, y, 2, h, '#8fb8b8').oval(x, y, r, r * 0.62, '#1f8a8c').oval(x - 1, y - 1.6, r - 1.4, r * 0.46, '#3fd8c0').oval(x - 3, y - 3, 2, 1.2, '#dffff6').oval(x + 3, y - 2, 1.6, 1, '#dffff6');
    return p.outline(K) as Ink;
  },
  crystal(): Ink {
    const p = new Ink(34, 48);
    for (const [x, t, w, c, l] of [[9, 20, 5, '#8a4fc8', '#c89aff'], [25, 16, 5, '#7a3fb4', '#b884f0'], [17, 4, 7, '#a562e0', '#e6c8ff']] as const) p.shape(c, [x - w, 44], [x - w, t + 8], [x, t], [x + w, t + 8], [x + w, 44]).shape(l, [x - w + 1, 42], [x - w + 1, t + 9], [x, t + 2], [x - 1, 42]);
    return p.outline(K) as Ink;
  },
  coffin(): Ink {
    const p = new Ink(32, 54);
    p.shape('#5a3a4a', [8, 50], [3, 18], [10, 4], [22, 4], [29, 18], [24, 50]).shape('#80566a', [10, 47], [6, 18], [12, 7], [20, 7], [25, 18], [20, 47]).oval(16, 21, 5, 5, '#e0c08a').oval(16, 21, 2.6, 2.6, '#80566a').line(16, 12, 16, 14, '#e0c08a').line(16, 28, 16, 30, '#e0c08a').line(8, 21, 10, 21, '#e0c08a').line(22, 21, 24, 21, '#e0c08a').rect(9, 38, 13, 5, '#f4e4c2').rect(11, 40, 9, 1, '#5a3a4a');
    return p.outline(K) as Ink;
  },
  harp(): Ink {
    const p = new Ink(40, 54);
    p.curve('#b8862c', 3, [8, 48], [2, 20], [14, 2], [32, 10]).curve('#f0c04c', 2, [8, 47], [3, 20], [14, 3], [32, 10]).curve('#b8862c', 2.4, [32, 10], [34, 28], [26, 42], [10, 48]);
    for (let k = 0; k < 6; k++) p.line(11 + k * 3.6, 9 + Math.abs(k - 2), 13 + k * 3, 45 - k * 3.4, '#fff8dc');
    p.rect(4, 47, 14, 4, '#d9a23c').oval(32, 9, 3, 3, '#ffe890');
    return p.outline(K) as Ink;
  },
  orb(): Ink {
    const p = new Ink(26, 48);
    p.rect(7, 28, 12, 16, '#dcd5f6').rect(14, 28, 5, 16, '#b0a6de').rect(5, 26, 16, 3, '#f0bb45').rect(5, 43, 16, 3, '#f0bb45').oval(13, 15, 10, 10, '#4a6ad8').oval(12, 14, 8, 8, '#7fa4ff').oval(9, 11, 3, 3, '#ffffff').line(15, 10, 12, 15, '#fff6b0').line(12, 15, 17, 16, '#fff6b0').line(17, 16, 13, 22, '#fff6b0');
    return p.outline(K) as Ink;
  },
  slipper(): Ink {
    const p = new Ink(70, 40);
    p.oval(34, 26, 31, 11, '#c04a78').oval(34, 23, 30, 10, '#e87a9c').oval(20, 21, 15, 7, '#7a2c52').shape('#ff9ab8', [28, 14], [44, 9], [60, 14], [64, 26], [44, 32], [30, 28]).oval(48, 14, 9, 7, '#ffd0de').oval(46, 12, 5, 4, '#ffffff');
    return p.outline(K) as Ink;
  },
  bed(): Ink {
    const p = new Ink(170, 122);
    p.shape('#8a5a2c', [8, 116], [8, 26], [26, 8], [85, 2], [144, 8], [162, 26], [162, 116]).shape('#c98d3b', [14, 112], [14, 30], [30, 13], [85, 7], [140, 13], [156, 30], [156, 112]).shape('#f2c868', [30, 13], [85, 7], [140, 13], [136, 18], [85, 12], [34, 18]);
    p.oval(85, 28, 14, 10, '#7a4a2c').line(88, 18, 81, 29, '#ffe45c').line(81, 29, 90, 29, '#ffe45c').line(90, 29, 83, 40, '#ffe45c').line(89, 18, 82, 28, '#ffe45c');
    p.rect(20, 46, 130, 66, '#f4f0ff').oval(52, 50, 26, 12, '#ffffff').oval(118, 50, 26, 12, '#ffffff').oval(52, 54, 22, 7, '#d3cbf0').oval(118, 54, 22, 7, '#d3cbf0');
    p.shape('#5566c8', [18, 74], [60, 66], [110, 72], [152, 66], [154, 116], [16, 116]).shape('#8898ee', [18, 74], [60, 66], [110, 72], [152, 66], [152, 74], [110, 80], [60, 74], [18, 82]);
    for (let k = 0; k < 16; k++) p.rect(28 + ((k * 31) % 118), 86 + ((k * 13) % 26), 3, 1, '#ffe45c').rect(29 + ((k * 31) % 118), 85 + ((k * 13) % 26), 1, 3, '#ffe45c');
    return p.outline(K) as Ink;
  },
  /** The stolen sunbeam, being used to read in bed. */
  lamp(): Ink {
    const p = new Ink(44, 84);
    p.oval(22, 76, 14, 5, '#b8862c').oval(22, 74, 13, 4, '#f0c04c').rect(20, 34, 4, 40, '#d9a23c').rect(23, 34, 1, 40, '#9a6a24').shape('#ffdf7a', [10, 34], [16, 8], [28, 8], [34, 34]).shape('#fff6c8', [13, 32], [17, 10], [23, 10], [22, 32]).rect(8, 33, 28, 3, '#f0c04c').rect(15, 6, 14, 3, '#f0c04c').curve('#c5473f', 1, [28, 36], [32, 42], [30, 48], [32, 52]);
    return p.outline(K) as Ink;
  },
};

/** The weapons, all pointing right with the handle at the left. */
function weapons(): Record<string, Ink> {
  const opener = new Ink(34, 13).shape('#c5d3ea', [10, 4], [28, 4], [33, 6], [28, 9], [10, 9]).shape('#ffffff', [10, 4], [28, 4], [32, 6], [10, 6]).rect(8, 1, 3, 11, '#f0bb45').rect(2, 5, 7, 3, '#8a3a3a').rect(1, 5, 2, 3, '#f0bb45').outline(K) as Ink;
  const herring = new Ink(44, 19).oval(23, 9, 15, 6, '#4f7ea8').oval(23, 7, 14, 4, '#8fc4de').oval(22, 12, 12, 3, '#d8ecf4').shape('#4f7ea8', [9, 9], [1, 2], [3, 9], [1, 17]).shape('#3a6088', [20, 4], [28, 1], [30, 5]).rect(33, 6, 3, 3, '#ffffff').rect(34, 7, 2, 2, K).line(35, 12, 38, 11, K).line(30, 5, 30, 13, '#3a6088').outline(K) as Ink;
  const yarn = new Ink(19, 19).oval(9, 9, 8, 8, '#c5303f').oval(8, 8, 6, 6, '#f4524d').curve('#ff9a8a', 0.6, [2, 8], [6, 3], [12, 4], [16, 9]).curve('#ff9a8a', 0.6, [3, 12], [8, 7], [13, 9], [15, 13]).curve('#8f1f36', 0.6, [5, 15], [10, 11], [14, 6], [14, 4]).outline(K) as Ink;
  const fork = new Ink(48, 17).rect(1, 7, 33, 3, '#b07830').rect(1, 7, 33, 1, '#f2c868').rect(32, 2, 3, 13, '#f0bb45');
  for (const y of [1, 7, 13]) fork.rect(34, y, 9, 2, '#ffe07a').shape('#fff8c8', [42, y - 1], [47, y + 1], [42, y + 3]);
  // Two chopsticks and every rubber band in the kitchen.
  const bow = new Ink(22, 27).curve('#8a4a26', 1.8, [6, 3], [20, 6], [20, 20], [6, 23]).curve('#d08a4a', 0.8, [6, 3], [19, 6], [19, 20], [6, 23]).line(6, 3, 4, 13, '#ff9ab8').line(4, 13, 6, 23, '#ff9ab8').rect(14, 11, 4, 5, '#4f9a4a').rect(14, 11, 4, 1, '#9ad070').outline(K) as Ink;
  // A toy on a stick. In the right paws, terrifying.
  const wand = new Ink(34, 17).rect(1, 8, 20, 2, '#8a5a2c').rect(1, 8, 20, 1, '#d9a45c').curve('#8a56d8', 2.2, [23, 8], [26, 3], [30, 3], [31, 6]).curve('#c8a0ff', 1, [23, 7], [26, 3], [30, 3], [31, 5]).curve('#3fa8c8', 2, [23, 10], [26, 14], [29, 14], [31, 11]).curve('#a0e8ff', 0.8, [23, 10], [26, 14], [29, 14], [31, 11]).oval(22, 9, 2, 2, '#ffd76a').outline(K) as Ink;
  const quill = new Ink(24, 9).rect(4, 4, 16, 1, '#e8c890').shape('#ffffff', [18, 1], [23, 4], [18, 8]).shape('#ff6a5a', [1, 1], [7, 4], [1, 4]).shape('#c0392f', [1, 8], [7, 5], [1, 5]).outline(K) as Ink;
  const magic = (i: number): Ink => new Ink(20, 20).oval(10, 10, 8 - i, 8 - i, '#6a3ac8').oval(10, 10, 6, 6, '#b47aff').oval(9, 9, 3.4, 3.4, '#ffffff').rect(i ? 1 : 9, i ? 9 : 1, i ? 18 : 2, i ? 2 : 18, '#ffe8a0') as Ink;
  return { w_bow: bow, w_wand: wand, quill, magic_0: magic(0), magic_1: magic(1), w_opener: opener, w_herring: herring, w_yarn: yarn, w_fork: fork.outline(K) as Ink };
}

function relics(): Record<string, Ink> {
  const art = (draw: (p: Ink) => void): Ink => { const p = new Ink(22, 22); draw(p); return p.outline(K) as Ink; };
  return {
    r_sandals: art((p) => p.shape('#c98a4e', [2, 17], [3, 12], [9, 12], [14, 14], [19, 15], [19, 18], [2, 18]).rect(2, 17, 18, 2, '#8a5a34').rect(4, 8, 2, 6, '#f2c868').rect(9, 10, 2, 4, '#f2c868').shape('#ffffff', [3, 8], [0 + 1, 1], [7, 4], [9, 8]).line(3, 4, 6, 7, '#b8c8f0')),
    r_helmet: art((p) => p.shape('#c98d3b', [4, 18], [4, 10], [8, 5], [14, 5], [18, 10], [18, 18], [13, 18], [13, 13], [9, 13], [9, 18]).shape('#f2c868', [5, 11], [9, 6], [12, 6], [7, 12]).shape('#e8483f', [4, 7], [8, 1], [16, 2], [18, 8], [14, 5], [8, 5])),
    r_cape: art((p) => p.shape('#e8483f', [6, 3], [16, 3], [20, 19], [15, 17], [11, 20], [7, 17], [2, 19]).shape('#ff8a6a', [7, 4], [10, 4], [8, 16], [4, 17]).rect(6, 2, 10, 2, '#f2c868').oval(11, 3, 2, 2, '#ffe890')),
    r_bell: art((p) => p.shape('#f0bb45', [4, 16], [6, 7], [11, 3], [16, 7], [18, 16]).shape('#ffe890', [6, 14], [8, 8], [11, 5], [9, 14]).rect(3, 15, 16, 2, '#c98d3b').oval(11, 18, 2, 2, '#8a5a34').rect(10, 1, 3, 3, '#c5303f')),
  };
}

function effects(): Record<string, Pixels> {
  const flame = (i: number): Ink => {
    const p = new Ink(18, 24);
    const s = [0, 1, 0, -1][i]!;
    p.shape('#ff6a2c', [2, 22], [3, 13], [7 + s, 8], [8 + s * 2, 1], [12 + s, 8], [15, 13], [16, 22]).shape('#ffb43c', [4, 22], [6, 14], [9 + s, 7], [12, 14], [14, 22]).shape('#fff0a0', [6, 22], [8, 16], [9, 13], [11, 17], [12, 22]);
    return p;
  };
  const glow = (r: number, levels: number, strength: number): Ink => {
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const p = new Ink(r * 2, r * 2);
    for (let y = 0; y < r * 2; y++) {
      for (let x = 0; x < r * 2; x++) {
        const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
        if (d >= 1) continue;
        const step = Math.max(0, Math.min(levels, Math.round((1 - d * d) ** 1.4 * levels + (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 - 0.5)));
        if (step > 0) p.set(x, y, `#ffffff${Math.round((step / levels) * strength * 255).toString(16).padStart(2, '0')}`);
      }
    }
    return p;
  };
  const puff = (r: number): Ink => new Ink(14, 14).oval(7, 7, r, r, '#ffffff');
  const star = new Ink(9, 9).rect(4, 0, 1, 9, '#ffffff').rect(0, 4, 9, 1, '#ffffff').rect(3, 3, 3, 3, '#ffffff');
  const sardine = new Ink(22, 13).oval(12, 6, 8, 4, '#7fa8c8').oval(12, 5, 7, 2.4, '#cfe8f4').shape('#7fa8c8', [5, 6], [1, 2], [2, 6], [1, 11]).rect(16, 4, 2, 2, K).outline(K);
  const shadow = new Ink(28, 12).oval(14, 6, 12, 4.6, '#0c0a2266');
  const soul = (i: number): Ink => new Ink(18, 18).oval(9, 9, 7, 7, '#2b8f8c').oval(9, 9, 5.4, 5.4, '#4fe0c4').oval(9 - i, 8, 3, 3, '#ffffff').rect(7, 8, 1, 3, K).rect(11, 8, 1, 3, K) as Ink;
  const fire = (i: number): Ink => new Ink(20, 18).oval(9, 9, 7.6 - i, 7.6 - i, '#e8483f').oval(10, 9, 5.6, 5.4, '#ff9a3c').oval(11, 9, 3, 3, '#fff0a0') as Ink;
  const arrow = new Ink(20, 9).rect(3, 4, 12, 1, '#a5733a').shape('#ff5f7a', [13, 1], [19, 4], [13, 8]).rect(1, 2, 4, 2, '#ffffff').rect(1, 5, 4, 2, '#ffffff').outline(K);
  const spark = (i: number): Ink => new Ink(18, 18).oval(9, 9, 6, 6, '#5b7fd6').oval(9, 9, 4, 4, '#bcd4ff').line(9 - i * 2, 1, 7, 8, '#fff6b0').line(7, 8, 12, 9, '#fff6b0').line(12, 9, 9 + i * 2, 17, '#fff6b0') as Ink;
  const note = new Ink(9, 11).rect(3, 1, 1, 7, '#ffffff').rect(3, 1, 5, 2, '#ffffff').rect(7, 1, 1, 6, '#ffffff').oval(2, 8, 2, 1.6, '#ffffff').oval(6, 7, 2, 1.6, '#ffffff');
  const z = new Ink(8, 8).rect(1, 1, 6, 1, '#ffffff').line(6, 2, 1, 6, '#ffffff').rect(1, 6, 6, 1, '#ffffff');
  const shard = new Ink(5, 5).shape('#ffffff', [0, 4], [2, 0], [5, 3], [3, 5]);
  const leaf = new Ink(5, 4).rect(0, 1, 3, 2, '#ffffff').rect(1, 0, 3, 2, '#ffffff').set(4, 3, '#ffffff');
  const gate = new Ink(12, 44).rect(4, 2, 4, 40, '#ffffff').rect(5, 2, 2, 40, '#ffffff').oval(6, 4, 4, 4, '#ffffff');
  const portal = new Ink(60, 34).oval(30, 17, 28, 15, '#ffe9a0').oval(30, 17, 22, 11, '#ffffff');
  const spark1 = { fire_0: fire(0), fire_1: fire(1), soul_0: soul(0), soul_1: soul(1), spark_0: spark(0), spark_1: spark(1) };
  return {
    dot: new Pixels(1, 1).rect(0, 0, 1, 1, '#ffffff'), puff_0: puff(6), puff_1: puff(4.4), puff_2: puff(2.6), puff_3: puff(1.4), star, sardine, shadow, arrow, note, z, shard, leaf, gate, portal, ...spark1,
    ...Object.fromEntries([0, 1, 2, 3].map((i) => [`flame_${i}`, flame(i)])),
    glow_big: glow(80, 8, 1), glow_mid: glow(40, 6, 0.95), glow_small: glow(18, 5, 0.95),
  };
}

export function scenerySprites(): Record<string, Pixels> {
  return {
    column: column(false, false), stump: column(false, true), goldcolumn: column(true, false), olive: tree('olive', 3), olive_1: tree('olive', 9), cypress: tree('cypress', 1), deadtree: tree('dead', 1), cloudbush: tree('cloud', 5),
    rock: rock(), brazier: brazier(), bust: bust(), altar: altar(), temple: temple(), vase_0: vase(0), vase_1: vase(1), vase_2: vase(2), chest: chest(false), chest_open: chest(true), post: post(false), post_lit: post(true),
    ...Object.fromEntries(Object.entries(small).map(([name, draw]) => [name, draw()])), ...newScenery(), ...townScenery(), ...weapons(), ...relics(), ...effects(),
  };
}
