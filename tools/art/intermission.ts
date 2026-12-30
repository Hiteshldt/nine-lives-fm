import { Ink } from './ink.ts';
import { portrait } from './tuna.ts';

const ink = '#100e28',
  fur = '#d97739',
  side = '#8d3e36',
  rim = '#ffbd62';
const cream = '#ffe3a2',
  white = '#fff6d4',
  blue = '#302756';

/** Gravy is proud of his council job. The torch clips onto the reflective vest. */
export function warden(): Ink {
  const p = new Ink(190, 199);
  p.oval(100, 200, 76, 86, ink).oval(100, 200, 73, 83, '#a3ab34').oval(95, 202, 70, 80, '#f2d948');
  p.oval(95, 187, 46, 72, side).oval(91, 187, 41, 71, cream);
  p.shape('#dc902f', [30, 162], [61, 131], [90, 199], [61, 199]);
  p.shape('#eae95a', [31, 162], [54, 143], [82, 199], [35, 199]);
  p.shape('#98a22b', [145, 131], [162, 155], [130, 199], [103, 199]);
  p.shape('#ebec51', [139, 148], [157, 155], [123, 199], [105, 199]);
  p.shape(white, [29, 175], [37, 161], [60, 199], [44, 199]);
  p.shape(white, [164, 165], [169, 178], [155, 199], [142, 199]);
  p.oval(92, 144, 53, 21, ink).oval(92, 142, 51, 20, '#cc2540');
  p.oval(89, 167, 15, 15, ink).oval(89, 166, 13, 13, '#6a5278').oval(89, 166, 10, 10, blue);
  p.oval(89, 166, 8, 8, rim).oval(87, 164, 5, 5, white);

  // Left ear, skull and cheeks.
  p.oval(33, 87, 25, 45, ink).oval(33, 87, 22, 42, '#4d2033').oval(28, 79, 17, 37, side);
  p.oval(92, 83, 60, 68, ink).oval(93, 91, 66, 58, ink);
  p.oval(92, 82, 58, 66, side).oval(93, 90, 63, 56, side);
  p.oval(87, 81, 56, 60, fur).oval(85, 83, 56, 53, '#ed8841');
  p.shape(rim, [43, 52], [89, 51], [105, 69], [90, 64], [71, 69], [57, 66], [31, 82]);
  p.shape(side, [136, 47], [173, 63], [181, 95], [174, 120], [154, 132], [136, 125], [121, 94], [124, 62]);
  p.oval(151, 86, 28, 43, ink).oval(151, 85, 25, 41, '#522236').oval(147, 78, 21, 38, side);
  p.oval(145, 74, 16, 31, '#af5034');
  p.curve('#d8733a', 2, [141, 60], [152, 63], [158, 74], [158, 88]);
  p.line(162, 108, 168, 98, fur);
  // A light blaze runs down the snout.
  p.shape(cream, [64, 57], [76, 57], [73, 78], [85, 104], [52, 106], [65, 78]);
  for (const x of [47, 95]) {
    p.oval(x, 86, 9, 12, side)
      .oval(x, 84, 9, 12, ink)
      .oval(x, 84, 7, 10, white)
      .oval(x - 2, 84, 6, 9, ink);
    p.oval(x - 4, 80, 2, 2, white).set(x, 86, rim);
    p.oval(x + 1, 66, 7, 3, '#ffbf67');
    p.line(x - 9, 69, x + 8, 71, side);
  }
  // Muzzle and tongue.
  p.oval(68, 125, 25, 18, ink).oval(69, 130, 21, 12, '#781e39');
  p.oval(76, 141, 13, 16, ink).oval(76, 140, 11, 15, '#d94a65').oval(75, 143, 10, 10, '#ff8981');
  p.line(74, 136, 75, 145, '#af3152');
  for (const x of [49, 85]) {
    p.oval(x, 113, 25, 19, ink).oval(x, 112, 24, 17, '#ffa960');
    p.oval(x - 2, 109, 22, 16, cream).oval(x - 3, 105, 19, 12, white);
    for (const dx of [-4, 2, 7]) p.oval(x + dx, 111 + (dx === 2 ? 4 : 0), 1.4, 1.4, side);
  }
  p.oval(65, 100, 15, 11, ink).oval(65, 104, 10, 9, ink).oval(64, 97, 11, 6, blue);
  p.rect(57, 94, 7, 2, '#a082ac').rect(55, 96, 4, 2, '#a082ac');
  // Night watch cap with a brass shield and paw.
  p.shape(ink, [29, 51], [32, 27], [60, 10], [108, 2], [143, 11], [158, 23], [150, 52], [116, 67], [61, 61]);
  p.shape(blue, [32, 48], [35, 28], [61, 13], [108, 5], [140, 13], [153, 24], [148, 48], [121, 62]);
  p.shape('#54487e', [35, 35], [36, 27], [62, 13], [106, 6], [89, 11], [76, 23], [56, 21]);
  p.shape('#514272', [105, 6], [140, 13], [152, 24], [146, 35], [133, 21]);
  p.shape(ink, [30, 38], [104, 40], [142, 50], [117, 64], [69, 53], [14, 56], [4, 48]);
  p.shape('#453865', [7, 48], [33, 40], [81, 42], [64, 48], [14, 53]);
  p.line(31, 37, 105, 40, rim).line(105, 40, 138, 49, rim);
  p.shape(ink, [55, 17], [72, 11], [91, 17], [88, 37], [72, 48], [57, 36]);
  p.shape('#dc7931', [57, 18], [72, 13], [88, 18], [86, 36], [72, 45], [59, 35]);
  p.shape('#ffe47a', [59, 19], [72, 15], [87, 19], [84, 33], [72, 42], [61, 34]);
  p.oval(72, 32, 6, 4, side).oval(72, 30, 4, 4, side);
  for (const x of [64, 69, 75, 80]) p.oval(x, x === 69 || x === 75 ? 22 : 26, 1.8, 2.2, side);
  return p.outline(ink).outline(ink);
}

export function studio(onAir: boolean): Ink {
  const p = new Ink(196, 150);
  p.oval(135, 146, 59, 63, ink).oval(136, 146, 57, 61, blue).oval(134, 133, 49, 45, '#514180');
  p.oval(118, 127, 36, 42, '#f4b893').oval(111, 123, 33, 38, cream);
  p.oval(116, 98, 45, 22, ink).oval(116, 96, 44, 20, '#d42646').oval(115, 93, 42, 19, '#ff6648');
  const y = onAir ? 2 : 32;
  p.blit(portrait(!onAir), 43, y);
  for (const x of [86, 138]) {
    p.oval(x, 149, 19, 14, ink)
      .oval(x, 148, 17, 12, cream)
      .oval(x - 1, 145, 14, 9, white);
    p.line(x - 8, 145, x - 10, 149, '#d38b89').line(x + 2, 145, x + 1, 149, '#d38b89');
  }
  if (onAir) {
    p.rect(31, 109, 10, 45, ink).rect(33, 110, 4, 45, '#725d8c');
    p.oval(36, 108, 30, 22, ink).oval(36, 105, 28, 21, '#795778').oval(36, 101, 25, 21, ink);
    p.rect(14, 68, 44, 38, ink).oval(36, 69, 22, 19, ink).oval(36, 104, 22, 18, ink);
    p.rect(16, 68, 40, 36, '#7e6595').oval(36, 70, 20, 18, '#c398ab').oval(36, 103, 20, 16, '#70577c');
    p.rect(16, 69, 39, 32, '#c398ab').rect(46, 67, 9, 36, '#906988').rect(19, 64, 4, 37, cream);
    for (let y = 64; y <= 107; y += 7) p.rect(16, y, 16, 4, ink).rect(38, y, 16, 4, ink);
    p.rect(33, 75, 4, 18, rim);
  } else {
    for (const [x, y, r] of [
      [25, 81, 8],
      [7, 54, 12],
      [33, 21, 16],
    ] as const) {
      for (let i = 0; i < 3; i++)
        p.rect(x, y + i, r, 1, white)
          .line(x + r - 1, y + i, x, y + r + i, white)
          .rect(x, y + r + i, r, 1, white);
    }
  }
  return p;
}
