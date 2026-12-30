import { Ink, mix } from './ink.ts';
import { dice, Pixels } from './pixels.ts';

// Places people live, walls you get lost in, and big things a long way off.

const K = '#1a1230';

function house(n: number): Ink {
  const p = new Ink(92, 104), roof = n ? ['#a8482f', '#d86a42', '#f09a66'] : ['#24568a', '#3a7cb8', '#78b8e0'], roll = dice(n + 3);
  const [lo, mid, hi] = ['#c9b8a8', '#efe4d4', '#fffaf0'];
  if (!n) p.oval(46, 34, 25, 24, roof[0]!).oval(44, 32, 23, 22, roof[1]!).oval(36, 22, 9, 7, roof[2]!).rect(45, 4, 3, 8, '#f0bb45').oval(46, 4, 3, 3, '#ffe08a');
  p.rect(8, 40, 76, 60, mid).rect(60, 40, 24, 60, lo).rect(8, 40, 6, 60, hi).rect(8, 97, 76, 3, '#a8937c');
  if (n) { p.shape(roof[0]!, [2, 42], [46, 12], [90, 42]).shape(roof[1]!, [4, 41], [46, 14], [62, 25], [40, 41]).line(4, 41, 46, 13, roof[2]!); for (let y = 20; y < 42; y += 5) for (let x = 46 - (y - 13) * 1.4; x < 46 + (y - 13) * 1.4; x += 7) p.rect(x, y, 5, 1, roof[0]!); p.rect(2, 41, 88, 3, roof[0]!); }
  else p.rect(4, 36, 84, 6, hi).rect(4, 40, 84, 2, lo);
  p.rect(36, 66, 20, 34, '#2c1c34').rect(38, 68, 16, 32, n ? '#3a7c6c' : '#3a7cb8').rect(38, 68, 5, 32, n ? '#5aa890' : '#6aaede').oval(46, 67, 10, 7, '#2c1c34').oval(46, 68, 8, 5.4, n ? '#3a7c6c' : '#3a7cb8').set(51, 84, '#ffe08a').set(51, 85, '#ffe08a');
  for (const x of [16, 64]) p.rect(x, 56, 13, 15, '#2c1c34').rect(x + 1, 57, 11, 13, '#ffd88a').rect(x + 6, 57, 1, 13, '#8a5a34').rect(x + 1, 63, 11, 1, '#8a5a34').rect(x - 2, 72, 17, 4, '#a8643c').oval(x + 2, 71, 3, 2.4, '#e8486a').oval(x + 7, 70, 3, 2.4, '#ff8ab4').oval(x + 12, 71, 3, 2.4, '#e8486a');
  for (let k = 0; k < 24; k++) { const y = 98 - k * 2.2; p.oval(10 + Math.sin(k) * 3 + roll() * 2, y, 3, 2, k % 3 ? '#5f8a3d' : '#8fb552'); if (k % 5 === 0) p.oval(11 + Math.sin(k) * 3, y, 2, 2, '#e86ab0'); }
  return p.outline(K) as Ink;
}

const things: Record<string, () => Ink> = {
  stall(): Ink {
    const p = new Ink(68, 62);
    for (const x of [6, 58]) p.rect(x, 14, 4, 44, '#8a5a34').rect(x, 14, 1, 44, '#b8805a');
    for (let k = 0; k < 8; k++) p.shape(k % 2 ? '#fff6e2' : '#e0563c', [3 + k * 8, 4], [11 + k * 8, 4], [10 + k * 8, 20], [6 + k * 8, 23], [2 + k * 8, 20]);
    p.rect(3, 2, 62, 3, '#b8402c').rect(4, 36, 60, 20, '#a5683a').rect(4, 36, 60, 4, '#d09a5c').rect(4, 52, 60, 4, '#6f4326');
    for (let k = 0; k < 6; k++) p.oval(11 + k * 9, 33, 4, 3.4, ['#e0563c', '#8fb552', '#ffc83c'][k % 3]!).oval(10 + k * 9, 32, 2, 1.4, '#fff0c0');
    return p.outline(K) as Ink;
  },
  well(): Ink {
    const p = new Ink(54, 62);
    for (const x of [8, 42]) p.rect(x, 12, 4, 32, '#8a5a34').rect(x, 12, 1, 32, '#b8805a');
    p.shape('#a8482f', [2, 14], [27, 2], [52, 14]).shape('#d86a42', [4, 13], [27, 3], [30, 5], [20, 13]).rect(10, 20, 34, 3, '#6f4326').line(27, 22, 27, 38, '#d8c098').oval(27, 46, 22, 10, '#a89a8c').oval(27, 44, 22, 9, '#d6cbb8').oval(27, 43, 17, 6.4, '#1b3a5c').oval(24, 42, 8, 2, '#3a7cb8').rect(5, 46, 44, 10, '#c9bba8').oval(27, 56, 22, 5, '#a89a8c').shape('#8a5a34', [23, 36], [31, 36], [30, 43], [24, 43]);
    for (let k = 0; k < 6; k++) p.rect(6 + k * 8, 48 + (k % 2) * 4, 6, 1, '#8d7f70');
    return p.outline(K) as Ink;
  },
  boat(): Ink {
    const p = new Ink(82, 48);
    p.shape('#6f4326', [2, 20], [14, 40], [66, 40], [80, 16], [70, 22], [12, 24]).shape('#a5683a', [6, 23], [16, 36], [64, 36], [74, 21], [66, 25], [14, 26]).shape('#d09a5c', [6, 23], [9, 28], [70, 26], [74, 21], [66, 25], [14, 26]).rect(18, 28, 46, 2, '#e0563c').rect(26, 22, 6, 5, '#8a5a34').rect(46, 21, 6, 5, '#8a5a34').line(34, 30, 60, 6, '#d09a5c').shape('#d09a5c', [58, 8], [64, 1], [66, 4], [60, 10]).oval(14, 27, 2, 2, '#ffffff').set(14, 27, K);
    return p.outline(K) as Ink;
  },
  wall(): Ink { return block(['#8a7462', '#b99c7c', '#dcc4a0', '#f2e2c4'], 'stone'); },
  hedgewall(): Ink { return block(['#28543a', '#3f7d46', '#62a552', '#9ccf66'], 'leaf'); },
  bonewall(): Ink { return block(['#3a2d5c', '#5f4f86', '#8a78b0', '#cdbda4'], 'bone'); },
  cloudwall(): Ink { return block(['#a9a4e0', '#d9d4fa', '#ffffff', '#ffffff'], 'leaf'); },
  gazebo(): Ink {
    const p = new Ink(96, 104);
    for (const x of [10, 30, 62, 82]) p.rect(x, 38, 5, 58, '#e2d1d0').rect(x, 38, 2, 58, '#ffffff').rect(x - 1, 92, 7, 4, '#c0a8ac');
    p.oval(48, 97, 44, 5, '#c0a8ac').shape('#b84a7c', [2, 40], [48, 6], [94, 40]).shape('#e87aa4', [4, 39], [48, 8], [58, 16], [38, 39]).shape('#ffb4cc', [6, 38], [46, 9], [48, 12], [18, 38]).rect(2, 38, 92, 5, '#fbeeea').rect(2, 41, 92, 2, '#d2bdbf').rect(47, 0, 3, 8, '#f0bb45').oval(48, 2, 3, 3, '#ffe08a');
    for (let k = 0; k < 13; k++) p.oval(6 + k * 7, 44 + Math.abs(Math.sin(k * 1.3)) * 4, 4, 3, k % 2 ? '#4a8a48' : '#7ab552').oval(6 + k * 7, 44 + Math.abs(Math.sin(k * 1.3)) * 4, 2, 1.6, k % 3 ? '#4a8a48' : '#ff8ab4');
    return p.outline(K) as Ink;
  },
  bench(): Ink { const p = new Ink(46, 28); p.rect(2, 6, 42, 4, '#fbeeea').rect(2, 9, 42, 1, '#c0a8ac').rect(2, 14, 42, 5, '#e2d1d0').rect(2, 14, 42, 2, '#ffffff'); for (const x of [5, 37]) p.rect(x, 6, 4, 20, '#d2bdbf').rect(x, 6, 1, 20, '#ffffff'); return p.outline(K) as Ink; },
  hive(): Ink { const p = new Ink(34, 44); for (let k = 0; k < 5; k++) p.oval(17, 34 - k * 6, 14 - k * 2.2, 5, k % 2 ? '#d99a3e' : '#c07f2c').oval(15, 33 - k * 6, 10 - k * 2, 2.6, '#f4c468'); p.oval(17, 31, 4, 4, '#3a2030').rect(6, 38, 22, 4, '#8a5a34'); return p.outline(K) as Ink; },
  tomb(): Ink { const p = new Ink(36, 44); p.shape('#524872', [5, 41], [5, 14], [10, 6], [18, 3], [26, 6], [31, 14], [31, 41]).shape('#7a6c9c', [7, 40], [7, 14], [12, 7], [18, 5], [16, 40]).oval(18, 20, 6, 5, '#3a3158').shape('#3a3158', [12, 19], [13, 11], [17, 16]).shape('#3a3158', [19, 16], [23, 11], [24, 19]).rect(11, 30, 14, 2, '#3a3158').rect(13, 34, 10, 1, '#3a3158').rect(3, 39, 30, 4, '#453c63').oval(6, 39, 4, 2, '#7b5bb0'); return p.outline(K) as Ink; },
  cart(): Ink {
    const p = new Ink(54, 42);
    p.shape('#4c4f66', [4, 14], [50, 14], [44, 32], [10, 32]).shape('#6d7088', [6, 16], [28, 16], [26, 31], [12, 31]).rect(3, 12, 48, 4, '#8d91ac').oval(15, 34, 5.4, 5.4, '#2c2438').oval(15, 34, 2.4, 2.4, '#c8843c').oval(39, 34, 5.4, 5.4, '#2c2438').oval(39, 34, 2.4, 2.4, '#c8843c');
    for (const [x, y, c] of [[14, 9, '#a562e0'], [24, 7, '#ff8a3c'], [34, 9, '#7ff0e0'], [42, 11, '#ffd04a'], [20, 12, '#5a4a54']] as const) p.oval(x, y, 5, 4, mix(c, '#1a1230', 0.35)).oval(x - 1, y - 1, 3.4, 2.4, c);
    return p.outline(K) as Ink;
  },
  pipes(): Ink {
    const p = new Ink(50, 54);
    for (const [r, c] of [[5, '#6a3f24'], [3.8, '#c8843c'], [1.4, '#f4c468']] as const) p.curve(c, r, [10, 50], [10, 14], [12, 10], [40, 10]).curve(c, r, [26, 50], [26, 30], [30, 26], [42, 26]);
    for (const [x, y] of [[10, 32], [26, 42]] as const) p.rect(x - 7, y, 14, 4, '#8a5228').rect(x - 7, y, 14, 1, '#f4c468');
    p.oval(40, 10, 3, 6, '#33202e').oval(42, 26, 3, 6, '#33202e').oval(18, 21, 5, 5, '#fff0d0').line(18, 21, 20, 18, '#c02a24');
    return p.outline(K) as Ink;
  },
  crane(): Ink {
    const p = new Ink(60, 104);
    p.rect(12, 16, 7, 84, '#6f4326').rect(12, 16, 2, 84, '#a5683a').rect(4, 95, 24, 6, '#4c4f66').line(15, 18, 54, 10, '#a5683a').line(15, 19, 54, 11, '#a5683a').line(15, 20, 54, 12, '#6f4326').line(17, 44, 40, 14, '#8a5a34').rect(50, 11, 1, 34, '#8d91ac').curve('#c8843c', 1.6, [50, 45], [50, 54], [57, 54], [56, 48]).oval(15, 17, 5, 5, '#8a5228').oval(15, 17, 3, 3, '#f4c468');
    return p.outline(K) as Ink;
  },
  bookcase(): Ink {
    const p = new Ink(62, 74), roll = dice(9);
    p.rect(3, 4, 56, 68, '#7a4a2c').rect(3, 4, 56, 4, '#c98d3b').rect(6, 10, 50, 58, '#3a2030');
    for (let r = 0; r < 4; r++) { for (let x = 7; x < 54; ) { const w = 3 + Math.floor(roll() * 3), h = 9 + roll() * 3; const c = ['#b83a4c', '#3a7cb8', '#5aa890', '#f0bb45', '#8a5fc0', '#e8d0a0'][Math.floor(roll() * 6)]!; if (roll() > 0.1) p.rect(x, 24 + r * 15 - h, w, h, c).rect(x, 24 + r * 15 - h, 1, h, mix(c, '#ffffff', 0.4)).rect(x, 26 + r * 15 - h, w, 1, '#ffe08a'); x += w; } p.rect(5, 24 + r * 15, 52, 3, '#a5683a'); }
    return p.outline(K) as Ink;
  },
  globe(): Ink { const p = new Ink(44, 58); p.rect(20, 38, 4, 14, '#c98d3b').oval(22, 53, 12, 4, '#c98d3b').oval(22, 22, 17, 17, '#3a7cb8').oval(20, 20, 14, 14, '#5aaede').oval(16, 15, 6, 4, '#8fd18a').oval(28, 24, 6, 5, '#8fd18a').oval(17, 30, 4, 3, '#8fd18a').curve('#f0bb45', 1, [6, 10], [0, 30], [16, 44], [36, 36]).oval(14, 12, 3, 2, '#ffffff'); return p.outline(K) as Ink; },
  cushion(): Ink { const p = new Ink(52, 22); p.oval(26, 12, 23, 8, '#8a2f6a').oval(26, 10, 22, 7, '#c8489a').oval(22, 8, 14, 3, '#f08ac8'); for (const x of [3, 48]) p.oval(x, 13, 2.4, 2.4, '#ffd76a').rect(x - 1, 15, 3, 4, '#c98d3b'); return p.outline(K) as Ink; },
  cage(): Ink {
    const p = new Ink(44, 52);
    p.curve('#f0bb45', 1, [6, 18], [8, 4], [36, 4], [38, 18]).rect(20, 1, 4, 4, '#ffe08a').rect(4, 17, 36, 3, '#f0bb45').rect(4, 17, 36, 1, '#fff0b0').rect(4, 43, 36, 5, '#c98d3b').rect(4, 43, 36, 2, '#ffe08a');
    for (const x of [5, 12, 19, 25, 32, 38]) p.rect(x, 18, 1, 26, '#ffe08a').rect(x + 1, 18, 1, 26, '#b07830');
    for (let k = -2; k <= 2; k++) p.line(22 + k * 3, 5, 22 + k * 7, 17, '#d9a23c');
    p.oval(22, 31, 4, 4, '#b8323f').rect(21, 30, 2, 3, K);
    return p.outline(K) as Ink;
  },
  cage_open(): Ink { const p = new Ink(44, 52); p.rect(4, 43, 36, 5, '#c98d3b').rect(4, 43, 36, 2, '#ffe08a'); for (const [x, h, b] of [[5, 14, -3], [12, 8, 2], [32, 10, 4], [38, 15, -2]] as const) p.line(x, 43, x + b, 43 - h, '#f0bb45').line(x + 1, 43, x + b + 1, 43 - h, '#b07830'); return p.outline(K) as Ink; },
};

function block([lo, mid, hi, top]: [string, string, string, string], kind: 'stone' | 'leaf' | 'bone'): Ink {
  const p = new Ink(22, 40), roll = dice(kind.length * 7);
  p.rect(1, 12, 20, 27, mid).rect(15, 12, 6, 27, lo).rect(1, 2, 20, 11, hi).rect(1, 2, 20, 2, top).rect(1, 12, 20, 1, lo).rect(1, 36, 20, 3, lo);
  if (kind === 'stone') for (const [x, y, w] of [[1, 20, 20], [1, 29, 20], [9, 13, 1], [5, 21, 1], [14, 21, 1], [10, 30, 1]] as const) p.rect(x, y, w, w === 1 ? 7 : 1, lo);
  if (kind === 'leaf') for (let k = 0; k < 70; k++) { const [x, y] = [1 + roll() * 18, 3 + roll() * 33]; p.rect(x, y, 2, 1, y < 13 ? (k % 2 ? top : mid) : k % 3 ? hi : lo); }
  if (kind === 'leaf') for (const [x, y] of [[5, 18], [13, 25], [8, 32]] as const) p.oval(x, y, 1.6, 1.4, lo === '#28543a' ? '#ff8ab4' : '#ffe08a');
  if (kind === 'bone') for (const [x, y] of [[6, 20], [15, 28], [5, 33]] as const) p.oval(x, y, 4, 3.6, top).rect(x - 2, y - 1, 2, 2, K).rect(x + 1, y - 1, 2, 2, K).rect(x - 1, y + 2, 3, 1, mid);
  return p.outline(K) as Ink;
}

/** Out at sea. Drawn in the colours of distance. */
const far: Record<string, () => Ink> = {
  ship(): Ink {
    const p = new Ink(130, 118);
    p.rect(60, 8, 3, 80, '#6f4326').shape('#f2e2c4', [22, 16], [104, 16], [110, 58], [62, 66], [16, 58]).shape('#d6c09a', [70, 16], [104, 16], [110, 58], [76, 64]).shape('#e0563c', [28, 34], [104, 34], [107, 44], [24, 44]).rect(18, 13, 90, 4, '#8a5a34');
    p.oval(63, 38, 9, 8, '#e0563c').shape('#e0563c', [54, 36], [54, 24], [61, 31]).shape('#e0563c', [65, 31], [72, 24], [72, 36]).rect(58, 37, 3, 3, '#f2e2c4').rect(66, 37, 3, 3, '#f2e2c4');
    p.shape('#6f4326', [4, 74], [20, 104], [106, 104], [126, 66], [112, 82], [18, 84]).shape('#a5683a', [10, 82], [22, 98], [102, 98], [116, 80], [108, 86], [20, 88]).rect(24, 90, 82, 2, '#f0bb45').curve('#a5683a', 2, [120, 72], [130, 60], [126, 50], [118, 54]);
    for (let k = 0; k < 9; k++) p.line(28 + k * 9, 94, 20 + k * 9, 114, '#d09a5c');
    return p.outline(K) as Ink;
  },
  /** The founder of Naptos, looking out to sea for fish. */
  colossus(): Ink {
    const p = new Ink(150, 210), lo = '#8a8a90', mid = '#b8b4b0', hi = '#e4dcd0', moss = '#7a9a5a';
    p.shape(lo, [36, 206], [28, 120], [50, 84], [100, 84], [124, 120], [118, 206]).shape(mid, [40, 206], [34, 122], [54, 86], [84, 86], [82, 206]).shape(hi, [44, 200], [40, 124], [56, 92], [64, 92], [56, 200]);
    p.shape(mid, [44, 130], [66, 130], [64, 206], [42, 206]).shape(lo, [84, 130], [106, 130], [110, 206], [86, 206]).oval(53, 206, 16, 8, hi).oval(98, 206, 16, 8, mid);
    p.oval(75, 56, 40, 36, lo).oval(72, 53, 38, 34, mid).oval(58, 40, 18, 13, hi).shape(mid, [38, 44], [36, 2], [64, 24]).shape(lo, [84, 24], [112, 2], [112, 44]).shape(hi, [41, 36], [40, 12], [54, 24]);
    p.shape('#6a6a78', [50, 50], [66, 53], [64, 60], [52, 59]).shape('#6a6a78', [102, 50], [86, 53], [88, 60], [100, 59]).shape('#6a6a78', [71, 64], [81, 64], [76, 70]).line(76, 70, 76, 75, '#6a6a78').curve('#6a6a78', 0.8, [76, 75], [70, 80], [64, 78], [62, 75]).curve('#6a6a78', 0.8, [76, 75], [82, 80], [88, 78], [90, 75]);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) p.line(76 + s * 24, 68 + k * 5, 76 + s * 44, 64 + k * 9, hi);
    p.rect(44, 90, 62, 8, '#c98d3b').rect(44, 90, 62, 3, '#f0bb45').oval(75, 102, 8, 8, '#f0bb45').oval(73, 100, 4, 4, '#fff0b0').curve(mid, 8, [116, 200], [146, 190], [144, 150], [132, 140]);
    const roll = dice(2);
    for (let k = 0; k < 40; k++) { const [x, y] = [34 + roll() * 84, 96 + roll() * 108]; if (p.filled(x, y)) p.oval(x, y, 3 + roll() * 3, 2, k % 3 ? moss : '#9cba6a'); }
    p.line(92, 34, 100, 46, '#6a6a78').line(100, 46, 96, 56, '#6a6a78').line(50, 140, 56, 160, '#6a6a78');
    return p.outline(K) as Ink;
  },
  whale(): Ink { const p = new Ink(130, 78); p.oval(56, 56, 50, 22, '#2f5a8a').oval(52, 50, 46, 17, '#4a82b8').oval(38, 42, 22, 7, '#86b8de').shape('#2f5a8a', [98, 50], [116, 40], [112, 24], [122, 34], [130, 26], [126, 46], [106, 62]).rect(20, 54, 3, 4, K).curve(K, 0.8, [8, 62], [18, 68], [28, 68], [36, 64]).oval(48, 68, 34, 6, '#d8e8f4'); for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1, t = k / 14; p.oval(44 + s * t * 16, 30 - Math.sin(t * 2.6) * 24, 3, 3, '#dff4ff'); } return p.outline(K) as Ink; },
  islet(): Ink {
    const p = new Ink(110, 84), roll = dice(4);
    p.shape('#6d4d3c', [6, 78], [2, 56], [24, 42], [70, 38], [104, 52], [106, 78]).shape('#a67d58', [8, 66], [6, 56], [26, 44], [66, 41], [60, 64]).oval(54, 46, 44, 9, '#7d964a').oval(48, 44, 34, 6, '#a9bb5c');
    p.curve('#7a5236', 2, [62, 46], [58, 34], [68, 22], [72, 14]); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3; p.curve(k % 2 ? '#4f8a4a' : '#7fb552', 1.6, [72, 13], [72 + Math.cos(a) * 10, 6 + Math.sin(a) * 4], [72 + Math.cos(a) * 18, 10 + Math.sin(a) * 8], [72 + Math.cos(a) * 24, 18 + Math.sin(a) * 9]); }
    for (let k = 0; k < 10; k++) p.oval(14 + roll() * 78, 44 + roll() * 6, 3, 2, '#8fb552');
    p.rect(26, 22, 6, 22, '#d6bf98').rect(26, 22, 2, 22, '#f4e4c2').rect(24, 19, 10, 4, '#e6d3ae').rect(40, 30, 6, 14, '#d6bf98').rect(40, 30, 2, 14, '#f4e4c2');
    return p.outline(K) as Ink;
  },
  giantskull(): Ink { const p = new Ink(132, 104); p.oval(66, 46, 56, 42, '#5f4f7a').oval(62, 42, 53, 39, '#9a88ac').oval(44, 26, 28, 14, '#cdbdd0').shape('#9a88ac', [34, 70], [98, 70], [92, 100], [40, 100]).oval(44, 50, 14, 14, '#1c1433').oval(88, 50, 14, 14, '#1c1433').oval(44, 52, 5, 5, '#4fe0c4').oval(88, 52, 5, 5, '#4fe0c4').shape('#1c1433', [62, 62], [72, 62], [67, 74]); for (let k = 0; k < 6; k++) p.rect(42 + k * 9, 82, 7, 18, '#d8ccd8').rect(48 + k * 9, 82, 2, 18, '#5f4f7a'); p.line(80, 8, 90, 24, '#5f4f7a').line(90, 24, 84, 32, '#5f4f7a'); return p.outline(K) as Ink; },
  chimney(): Ink { const p = new Ink(84, 160); p.shape('#33202e', [16, 156], [24, 30], [58, 30], [68, 156]).shape('#5a3840', [20, 156], [27, 32], [40, 32], [40, 156]).rect(20, 22, 44, 10, '#6a4448').rect(20, 22, 44, 3, '#a8706a').oval(42, 22, 20, 5, '#ff7a2c').oval(42, 21, 14, 3, '#ffd04a'); for (let y = 44; y < 150; y += 14) p.rect(20, y, 44, 2, '#241620'); for (const y of [60, 88, 116]) p.rect(30, y, 7, 10, '#ff8a3c').rect(48, y, 7, 10, '#ff8a3c').rect(31, y + 1, 3, 8, '#ffe07a').rect(49, y + 1, 3, 8, '#ffe07a'); return p.outline(K) as Ink; },
  moonboat(): Ink { const p = new Ink(110, 104); p.oval(55, 54, 48, 46, '#e8c46a').oval(53, 52, 46, 44, '#ffe9a0').oval(40, 40, 20, 18, '#fff8d8'); for (let y = 0; y < 104; y++) for (let x = 0; x < 110; x++) if (((x - 60) / 44) ** 2 + ((y - 32) / 42) ** 2 < 1) p.data[(y * 110 + x) * 4 + 3] = 0; p.rect(58, 14, 2, 62, '#8a5a34').shape('#ffffff', [60, 16], [92, 54], [60, 62]).shape('#d9d4fa', [60, 40], [84, 56], [60, 62]).shape('#c0b8f0', [57, 22], [30, 56], [57, 62]); return p.outline(K) as Ink; },
};

export function townScenery(): Record<string, Pixels> {
  const glyph = (rows: string[]): Ink => new Ink(12, 14).text(rows.map((r) => r), { '#': '#3a2030', o: '#fff6dc' }, 1, 1).outline('#fff6dc') as Ink;
  return {
    house: house(0), house_1: house(1), ...Object.fromEntries(Object.entries(things).map(([k, draw]) => [k, draw()])), ...Object.fromEntries(Object.entries(far).map(([k, draw]) => [`far_${k}`, draw()])),
    letter_0: glyph(['...##....', '...##....', '..#..#...', '..#..#...', '.######..', '.#....#..', '##....##.']), letter_1: glyph(['..####...', '.#....#..', '#......#.', '#......#.', '.#....#..', '..#..#...', '###..###.']),
    bird_0: new Ink(12, 9).oval(5, 5, 3, 2.4, '#ffffff').rect(8, 3, 2, 2, '#ffffff').set(10, 4, '#ffb43c').rect(5, 7, 1, 2, '#ffb43c').outline(K), bird_1: new Ink(14, 10).shape('#ffffff', [1, 1], [7, 5], [13, 1], [8, 8], [6, 8]).outline(K), bird_2: new Ink(14, 10).shape('#ffffff', [1, 8], [7, 3], [13, 8], [8, 6], [6, 6]).outline(K),
    fly_0: new Ink(9, 7).oval(2, 3, 2, 2.4, '#ffffff').oval(6, 3, 2, 2.4, '#ffffff').rect(4, 1, 1, 5, K), fly_1: new Ink(9, 7).oval(3, 3, 1, 2.4, '#ffffff').oval(5, 3, 1, 2.4, '#ffffff').rect(4, 1, 1, 5, K),
    drop: new Ink(3, 9).line(1, 0, 1, 8, '#cfe8ff'), fishjump: new Ink(18, 12).curve('#8fc4de', 1.8, [2, 10], [5, 1], [12, 1], [15, 9]).shape('#8fc4de', [13, 7], [17, 10], [12, 11]).outline(K),
  };
}
