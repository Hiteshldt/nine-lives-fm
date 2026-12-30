import { Ink } from './ink.ts';
import { rgba, type Point } from './pixels.ts';
import type { Role } from '../../src/sim/types.ts';

const ink = '#100e2a',
  indigo = '#30265b',
  blue = '#524588',
  rim = '#ac83bf';
const cream = '#fff1cb',
  white = '#fffbdb',
  rose = '#f4b893',
  lilac = '#b5809e';
const cherry = '#f03449',
  red = '#ac1d46',
  shade = '#601940',
  fire = '#ff7148',
  sun = '#ffce71';

function eye(p: Ink, x: number, y: number, w: number, blink: boolean) {
  if (blink) {
    p.curve(ink, 1.5, [x - w, y - 1], [x - w + 3, y + 5], [x + w - 3, y + 5], [x + w, y - 2]);
    return;
  }
  p.oval(x, y, w + 1, 11, ink)
    .oval(x, y + 1, w, 10, '#a65329')
    .oval(x, y + 3, w - 0.3, 8, '#ff9c28');
  p.oval(x - 1, y + 5, w - 1, 5, '#ffe15d').oval(x - 2, y - 2, w - 2, 9, ink);
  p.oval(x - 4, y - 6, 2.4, 2.6, '#ffffff')
    .rect(x - 1, y - 4, 2, 2, white)
    .rect(x + 3, y + 3, 2, 2, '#fff8a6');
  p.line(x - w + 1, y - 7, x - w - 1, y - 8, ink);
}

/** Two cels share the same pose: eyes open and eyes shut. */
export function portrait(blink: boolean): Ink {
  const p = new Ink(146, 109);
  p.oval(63, 23, 21, 6, ink);
  // Far ear and silhouette.
  p.shape(ink, [17, 51], [15, 8], [18, 4], [23, 4], [51, 24], [72, 21], [101, 6], [106, 8], [110, 48], [115, 70], [91, 91], [34, 87]);
  p.shape(white, [20, 48], [17, 10], [19, 6], [23, 7], [47, 25], [42, 38]);
  p.shape('#e57c76', [23, 43], [20, 12], [24, 13], [43, 30]);
  p.shape('#ffb186', [25, 41], [23, 20], [37, 34]);
  p.shape(cream, [20, 35], [29, 38], [26, 32], [36, 35], [42, 42], [20, 48]);
  p.oval(64, 58, 50, 38, ink).oval(64, 58, 48, 36, lilac);
  p.oval(62, 55, 47, 36, rose).oval(59, 54, 44, 35, cream).oval(54, 49, 37, 30, white);
  p.shape(ink, [17, 58], [8, 54], [13, 66], [8, 67], [22, 78], [33, 85], [24, 57]);
  p.shape(cream, [21, 60], [12, 58], [17, 67], [13, 68], [30, 79], [34, 57]);
  p.shape(rose, [13, 68], [28, 76], [41, 78], [56, 86], [35, 84], [26, 79]);
  // Midnight patch, with a gold rim from the moon.
  p.shape(
    indigo,
    [53, 19],
    [65, 18],
    [71, 20],
    [98, 4],
    [103, 4],
    [106, 8],
    [109, 44],
    [109, 77],
    [96, 87],
    [87, 85],
    [91, 80],
    [77, 81],
    [83, 77],
    [67, 73],
    [60, 64],
    [54, 41],
    [46, 33],
    [51, 33],
    [45, 22],
  );
  p.shape(
    blue,
    [49, 22],
    [65, 19],
    [73, 22],
    [99, 5],
    [104, 7],
    [106, 36],
    [101, 49],
    [85, 44],
    [77, 37],
    [68, 39],
    [59, 29],
    [62, 34],
    [52, 29],
  );
  p.shape(rim, [49, 22], [58, 19], [72, 20], [100, 4], [104, 6], [106, 26], [101, 13], [78, 29], [69, 24], [55, 25]);
  p.shape(sun, [71, 21], [98, 3], [103, 4], [105, 8], [100, 6], [81, 18], [76, 24]);
  p.shape(ink, [77, 31], [84, 22], [99, 10], [101, 37], [99, 46], [89, 39]);
  p.shape('#ac5070', [81, 31], [96, 16], [98, 17], [99, 41]);
  p.shape('#fb937f', [82, 31], [94, 22], [91, 32], [96, 30], [94, 39]);
  p.shape(indigo, [80, 30], [88, 31], [86, 34], [93, 37], [90, 38], [99, 43], [91, 45], [81, 39]);
  p.line(63, 40, 68, 38, '#9976ae').line(64, 41, 67, 40, '#9976ae');
  p.line(26, 38, 31, 39, rose).line(27, 39, 31, 40, rose);
  eye(p, 29, 53, 7, blink);
  eye(p, 67, 55, 9, blink);
  // Blush, muzzle and upturned nose.
  p.oval(24, 67, 6, 2, '#ffaf91').oval(72, 70, 6, 2, '#d05673');
  for (const x of [21, 25, 68, 72, 76]) p.line(x, x < 35 ? 68 : 71, x + 1, x < 35 ? 66 : 69, x < 35 ? '#ec7563' : '#ff9877');
  p.oval(47, 70, 13, 8, white);
  p.shape(ink, [39, 60], [48, 60], [48, 62], [44, 66], [42, 65], [39, 62]).rect(41, 60, 5, 2, '#ed7460');
  p.curve(ink, 0.8, [43, 65], [43, 70], [39, 71], [36, 68]).curve(ink, 0.85, [43, 66], [44, 72], [50, 71], [52, 67]);
  p.line(39, 71, 42, 70, ink).line(46, 71, 50, 70, ink);
  p.line(16, 64, 1, 60, ink).line(18, 69, 3, 71, ink);
  p.line(80, 68, 100, 64, rose).line(81, 71, 99, 74, rose).line(79, 75, 93, 82, rose);
  return p.outline(ink);
}

export function body(): Ink {
  const p = new Ink(154, 97);
  // Back, haunch and hind paw.
  p.shape(indigo, [40, 18], [99, 12], [111, 33], [116, 33], [115, 39], [126, 54], [129, 74], [121, 89], [110, 92], [40, 91], [34, 55]);
  p.oval(105, 69, 24, 23, ink).oval(105, 67, 23, 21, indigo).oval(110, 65, 17, 17, blue);
  p.shape(blue, [96, 17], [106, 27], [110, 37], [115, 35], [114, 42], [124, 53], [128, 63], [116, 54], [110, 54], [101, 47], [91, 46]);
  p.shape(rim, [102, 22], [111, 34], [116, 33], [115, 39], [126, 53], [129, 64], [119, 50], [110, 45]);
  p.shape(indigo, [108, 52], [127, 61], [117, 61], [123, 67], [110, 61]);
  p.oval(99, 84, 16, 8, ink).oval(99, 84, 14, 6, lilac).oval(96, 83, 12, 5, rose);
  // Chest ruff.
  p.shape(lilac, [38, 22], [80, 25], [90, 56], [76, 85], [48, 87], [35, 68], [29, 66], [32, 59], [25, 57], [30, 45], [28, 42]);
  p.shape(rose, [39, 23], [65, 31], [74, 45], [69, 53], [69, 65], [60, 72], [43, 69], [30, 61], [34, 58], [26, 55], [33, 40]);
  p.shape(cream, [38, 27], [64, 33], [54, 37], [59, 41], [48, 43], [49, 51], [44, 49], [42, 60], [33, 53], [31, 56], [32, 49], [29, 49]);
  const paw = (x: number, y: number) => {
    p.oval(x, y, 13, 7, ink)
      .oval(x, y - 1, 12, 6, lilac)
      .oval(x - 1, y - 2, 11, 5, rose)
      .oval(x - 3, y - 2, 9, 5, cream);
    p.line(x - 7, y - 1, x - 8, y + 3, lilac).line(x - 2, y, x - 3, y + 4, lilac);
  };
  p.shape(indigo, [38, 53], [41, 66], [57, 70], [52, 87], [34, 87]);
  p.shape(rose, [38, 62], [46, 64], [49, 79], [36, 85]);
  paw(41, 85);
  p.shape(ink, [63, 50], [89, 43], [87, 68], [78, 89], [56, 88]);
  p.shape(indigo, [66, 44], [89, 43], [83, 70], [76, 87], [58, 84]);
  p.shape(blue, [72, 48], [84, 44], [79, 66], [75, 71], [77, 62], [67, 64]);
  p.shape(rose, [62, 70], [67, 74], [71, 70], [74, 74], [80, 73], [75, 86], [59, 86]);
  paw(65, 88);
  // Red scarf and a brass tag.
  p.shape(ink, [29, 14], [95, 7], [105, 13], [97, 27], [76, 34], [45, 37], [30, 32], [27, 24]);
  p.shape(red, [32, 15], [99, 10], [99, 21], [80, 31], [47, 35], [31, 30], [29, 23]);
  p.shape(cherry, [31, 18], [96, 17], [85, 25], [62, 31], [38, 31], [29, 26]);
  p.shape(fire, [29, 22], [54, 26], [78, 24], [55, 29], [35, 28], [30, 26]);
  p.oval(48, 36, 6, 6, shade).oval(48, 35, 5, 5, '#eb742d').oval(47, 34, 4, 4, sun).rect(44, 32, 3, 2, white).rect(47, 36, 2, 3, shade);
  return p.outline(ink).outline(ink);
}

/** The breeze travels along the fabric. Each frame has a separately drawn silhouette. */
export function ribbon(t: number): Ink {
  const p = new Ink(112, 61);
  for (let x = 0; x < 108; x++) {
    const wind = x / 108;
    const y = Math.round(36 - 20 * wind + Math.sin(t - wind * 7) * wind * 11 - Math.sin(wind * 10) * 6);
    const h = Math.round(13 + 3 * Math.cos(wind * 9) - (x > 89 ? Math.min(x - 89, (108 - x) * 0.7) : 0));
    const fold = Math.sin(t - wind * 7) > 0;
    p.rect(x, y, 1, h, red)
      .rect(x, y, 1, h - 3, fold ? cherry : '#d82349')
      .rect(x, y, 1, 2, fold ? sun : fire);
    if (x > 74 && x < 86) p.rect(x, y, 1, h - 2, fold ? '#ffb04e' : fire);
    if (x > 78 && x < 83) p.rect(x, y + 1, 1, h - 2, cherry);
  }
  return p.outline(ink).outline(ink);
}

export function tail(t: number): Ink {
  const p = new Ink(104, 84);
  const tip: Point = [68 + Math.round(Math.cos(t) * 5), 23 + Math.round(Math.sin(t) * 6)];
  for (const [c, r, dy] of [
    [ink, 11, 0],
    [indigo, 9, 0],
    [blue, 7, -2],
    [rim, 2, -7],
  ] as const) {
    p.curve(c, r, [4, 66 + dy], [51, 82 + dy], [83, 78 + dy], [84, 43 + dy]);
    p.curve(c, r, [84, 43 + dy], [84, 24 + dy], [tip[0] + 10, tip[1] + dy - 5], [tip[0], tip[1] + dy]);
  }
  p.oval(tip[0], tip[1], 9, 9, rose).oval(tip[0] - 2, tip[1] - 2, 7, 7, cream);
  return p;
}

/** The other two are the same shape of cat, in different fur and a different scarf. */
const DYES: Record<Exclude<Role, 'sword'>, Record<string, string>> = {
  bow: { [indigo]: '#8a3f24', [blue]: '#d9743a', [rim]: '#ffc88a', '#9976ae': '#ffb070', [cherry]: '#4fae4a', [red]: '#2f7a44', '#d82349': '#3f9648', [fire]: '#8fd45a', [shade]: '#1f4a34', '#ffb04e': '#e8f07a' },
  mage: { [indigo]: '#46587e', [blue]: '#7f97c2', [rim]: '#d4e8ff', '#9976ae': '#b8cef0', [cherry]: '#8a56d8', [red]: '#5a34a0', '#d82349': '#7444c0', [fire]: '#b88af0', [shade]: '#301a5c', '#ffb04e': '#ffd76a' },
};
export function dye(p: Ink, role: Role): Ink {
  if (role === 'sword') return p;
  const swaps = new Map(Object.entries(DYES[role]).map(([from, to]) => [rgba(from).slice(0, 3).join(), rgba(to)]));
  for (let i = 0; i < p.data.length; i += 4) {
    const to = swaps.get(`${p.data[i]},${p.data[i + 1]},${p.data[i + 2]}`);
    if (to && p.data[i + 3]! > 0) for (let c = 0; c < 3; c++) p.data[i + c] = to[c]!;
  }
  return p;
}

/** A felt cap with a feather in it. */
function felt(p: Ink): void {
  const [lo, mid, hi] = ['#2f6a3c', '#4f9e4a', '#8fd45a'];
  p.curve(ink, 7, [44, 58], [30, 40], [22, 22], [28, 4]).curve('#c0392f', 5, [44, 57], [31, 40], [24, 22], [29, 7]).curve('#ff6a4a', 2.6, [43, 55], [31, 39], [24, 22], [29, 8]).curve('#ffc09a', 0.8, [44, 57], [32, 40], [25, 22], [29, 7]);
  for (let k = 0; k < 7; k++) p.line(27 + k * 1.6, 14 + k * 6, 21 + k * 2, 12 + k * 6, '#8f2a2a');
  p.shape(ink, [34, 72], [40, 50], [56, 33], [84, 28], [118, 40], [100, 52], [96, 70]).shape(mid, [38, 70], [43, 52], [58, 36], [84, 31], [111, 41], [97, 50], [92, 68]).shape(lo, [74, 33], [84, 31], [111, 41], [97, 50], [92, 68], [78, 69], [82, 48]).shape(hi, [44, 60], [48, 50], [60, 40], [72, 36], [60, 46], [52, 62]);
  p.shape(ink, [28, 68], [98, 62], [106, 70], [98, 79], [36, 81], [26, 76]).shape(lo, [30, 71], [98, 65], [103, 70], [97, 76], [37, 78], [29, 75]).shape(mid, [30, 71], [98, 65], [101, 69], [36, 74]).shape(hi, [32, 71], [70, 67], [70, 69], [34, 73]);
  p.oval(44, 62, 4, 4, '#ffd76a').oval(43, 61, 2, 2, '#fff6c8');
}

/** The hat. It came with the job. */
function pointy(p: Ink): void {
  const [lo, mid, hi] = ['#4a2c8c', '#7a4cc8', '#b48af0'];
  p.shape(ink, [36, 70], [46, 44], [54, 20], [44, 4], [58, 0], [76, 10], [84, 36], [96, 66]).shape(mid, [40, 68], [50, 44], [58, 20], [49, 6], [58, 3], [73, 12], [80, 37], [92, 65]).shape(lo, [66, 8], [73, 12], [80, 37], [92, 65], [76, 67], [72, 38]).shape(hi, [46, 60], [54, 40], [61, 22], [54, 7], [66, 20], [58, 44], [52, 62]);
  p.shape(ink, [38, 60], [94, 56], [98, 68], [36, 72]).shape('#e0a53c', [41, 62], [92, 58], [94, 66], [40, 70]).shape('#ffdf7a', [41, 62], [92, 58], [92, 61], [41, 65]);
  p.shape(ink, [18, 70], [100, 60], [116, 68], [104, 79], [30, 83], [14, 78]).shape(lo, [20, 73], [100, 63], [111, 68], [102, 76], [31, 80], [18, 77]).shape(mid, [20, 73], [100, 63], [108, 67], [30, 76]).shape(hi, [24, 73], [66, 68], [66, 70], [28, 75]);
  for (const [x, y, r] of [[62, 34, 3], [74, 48, 2], [56, 50, 2]] as const) p.rect(x - r, y, r * 2 + 1, 1, '#ffe88a').rect(x, y - r, 1, r * 2 + 1, '#ffe88a').rect(x - 1, y - 1, 3, 3, '#fff6c8');
}

/** The face, with whatever goes on top. Tuna's helmet is a soup bowl, and the crest was a brush. */
export function hero(blink: boolean, role: Role = 'sword'): Ink {
  if (role !== 'sword') {
    const p = new Ink(150, 152).blit(dye(portrait(blink), role), 0, 43) as Ink;
    if (role === 'bow') felt(p); else pointy(p);
    return p;
  }
  const p = new Ink(150, 152);
  const q = new Ink(150, 152);
  const [dark, bronze, shine, pale] = ['#8a4a1e', '#d08a32', '#ffca5c', '#fff2b0'];
  // Crest behind everything, swept back
  const crest = (c: string, d: number): void => { q.shape(c, [40 - d, 46 + d], [34 - d, 26], [44 - d, 8 - d], [68, 0 - d], [96 + d, 6 - d], [116 + d, 26], [122 + d, 52 + d], [108, 40], [92, 28], [70, 24], [54, 30], [48, 46 + d]); };
  crest(ink, 2);
  crest(red, 0);
  q.shape(cherry, [42, 42], [38, 26], [47, 11], [68, 4], [94, 9], [111, 27], [114, 42], [98, 26], [72, 18], [54, 24]).shape(fire, [44, 24], [50, 13], [68, 6], [90, 10], [100, 18], [84, 13], [66, 11], [52, 18]);
  for (let k = 0; k < 9; k++) q.line(50 + k * 7, 25 - Math.sin(k / 3) * 6, 47 + k * 8, 8 + Math.abs(k - 3) * 2, shade);
  p.blit(q, 0, 13).blit(portrait(blink), 0, 43);
  // Bowl between the ears, with a nose guard
  p.shape(ink, [38, 70], [42, 50], [54, 38], [74, 37], [88, 47], [94, 68], [78, 73], [56, 74]);
  p.shape(bronze, [41, 68], [45, 51], [55, 41], [73, 40], [85, 49], [91, 66], [77, 70], [56, 71]).shape(shine, [45, 62], [49, 51], [58, 43], [68, 42], [58, 50], [53, 66]).shape(pale, [50, 55], [54, 48], [60, 45], [56, 53]).shape(dark, [75, 41], [85, 49], [91, 66], [80, 69], [80, 54]);
  p.shape(ink, [37, 68], [93, 65], [95, 74], [38, 77]).shape(shine, [39, 70], [92, 67], [93, 72], [40, 75]).shape(dark, [40, 74], [93, 71], [93, 73], [40, 76]);
  p.shape(ink, [43, 74], [54, 74], [52, 93], [47, 96]).shape(bronze, [45, 75], [52, 75], [50, 91], [48, 93]).shape(shine, [45, 75], [48, 75], [48, 90]);
  for (const x of [50, 62, 74, 84]) p.oval(x, 71, 1.4, 1.4, dark).set(x - 1, 70, pale);
  return p;
}

/** The Chorus: three masks who have seen every tragedy going and would like you to know it. */
export function chorus(): Ink {
  const p = new Ink(150, 104);
  const mask = (x: number, y: number, face: string, lo: string, hi: string, mood: 'sad' | 'glad' | 'bored'): void => {
    p.shape(ink, [x - 25, y - 30], [x, y - 36], [x + 25, y - 30], [x + 26, y + 4], [x + 13, y + 32], [x, y + 38], [x - 13, y + 32], [x - 26, y + 4]);
    p.shape(lo, [x - 22, y - 28], [x, y - 33], [x + 22, y - 28], [x + 23, y + 3], [x + 11, y + 30], [x, y + 35], [x - 11, y + 30], [x - 23, y + 3]).shape(face, [x - 22, y - 28], [x, y - 33], [x + 16, y - 29], [x + 16, y + 3], [x + 6, y + 28], [x - 2, y + 33], [x - 12, y + 28], [x - 23, y + 3]).shape(hi, [x - 19, y - 25], [x - 2, y - 30], [x - 6, y - 14], [x - 17, y - 10]);
    const tilt = mood === 'sad' ? 4 : mood === 'glad' ? -3 : 0;
    for (const s of [-1, 1]) {
      p.shape(ink, [x + s * 4, y - 8 - tilt], [x + s * 18, y - 9 + tilt], [x + s * 16, y - 1 + tilt], [x + s * 6, y - 1]);
      p.curve(lo, 1.4, [x + s * 4, y - 15 - tilt], [x + s * 9, y - 18 - tilt], [x + s * 14, y - 17 + tilt], [x + s * 19, y - 13 + tilt]);
    }
    p.shape(lo, [x - 2, y - 4], [x + 3, y - 4], [x + 5, y + 7], [x - 4, y + 7]);
    if (mood === 'sad') p.shape(ink, [x - 13, y + 23], [x - 9, y + 13], [x, y + 10], [x + 9, y + 13], [x + 13, y + 23], [x + 5, y + 17], [x - 5, y + 17]);
    if (mood === 'glad') p.shape(ink, [x - 14, y + 10], [x + 14, y + 10], [x + 9, y + 21], [x, y + 25], [x - 9, y + 21]);
    if (mood === 'bored') p.rect(x - 10, y + 15, 20, 4, ink);
  };
  mask(34, 52, '#7fb4e0', '#4a78b8', '#b8dcf4', 'sad');
  mask(116, 52, '#f2b48c', '#c97a5c', '#ffd8ba', 'bored');
  mask(75, 58, '#f6d878', '#cf9a3c', '#fff2b8', 'glad');
  return p;
}
