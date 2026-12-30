import { Ink } from './ink.ts';
import type { Point } from './pixels.ts';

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

function headset(p: Ink) {
  p.oval(112, 64, 21, 24, ink).oval(112, 63, 19, 22, indigo).oval(115, 62, 17, 22, ink);
  p.oval(116, 62, 16, 20, shade).oval(117, 61, 15, 19, red).oval(117, 59, 15, 17, cherry);
  p.oval(117, 55, 14, 13, fire).oval(118, 58, 14, 13, cherry);
  p.oval(119, 61, 12, 15, shade).oval(119, 60, 11, 14, ink).oval(119, 60, 10, 13, indigo);
  p.oval(120, 61, 9, 12, '#221739');
  p.line(108, 46, 112, 43, sun).rect(113, 43, 4, 1, sun).rect(130, 58, 2, 7, fire);
  // A paw stamped into the ear cup.
  p.oval(120, 64, 4, 3, sun).oval(120, 62, 2, 2, sun);
  for (const [x, y] of [
    [115, 60],
    [118, 56],
    [122, 56],
    [125, 59],
  ] as const)
    p.oval(x, y, 1.2, 1.6, sun);
  p.rect(109, 37, 10, 7, ink).rect(110, 38, 8, 4, blue).rect(111, 39, 4, 3, rim);
  p.rect(108, 81, 6, 7, ink).rect(109, 82, 2, 4, rim);
}

/** Two cels share the same pose, so the blink doesn't disturb the headphone cable. */
export function portrait(blink: boolean): Ink {
  const p = new Ink(146, 109);
  p.oval(22, 58, 16, 19, ink).oval(22, 58, 14, 17, red).oval(22, 56, 14, 15, fire).oval(22, 58, 13, 15, cherry);
  // Band behind the ears.
  for (const [c, r] of [
    [ink, 6],
    [red, 4.5],
    [cherry, 3.5],
    [fire, 1.5],
  ] as const) {
    p.curve(c, r, [24, 47], [29, -1], [108, -6], [114, 49]);
  }
  p.curve(sun, 1, [39, 18], [55, 2], [90, 5], [103, 19]);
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
  headset(p);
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
