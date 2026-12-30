import { Ink } from './ink.ts';
import { dice } from './pixels.ts';
import { write } from './font.ts';

const ink = '#0a0b23';
const edge = '#644279';
const gold = '#ffe497';

function receiver(p: Ink, x: number, y: number) {
  const r = new Ink(78, 60);
  // Telescopic antenna.
  p.line(x + 12, y + 14, x - 9, y - 35, ink)
    .line(x + 13, y + 14, x - 8, y - 35, '#d48691')
    .line(x + 14, y + 14, x - 7, y - 35, ink);
  p.line(x - 8, y - 35, x - 18, y - 59, ink)
    .oval(x - 18, y - 59, 2, 2, ink)
    .set(x - 19, y - 60, gold);
  r.rect(12, 2, 49, 14, ink).rect(15, 4, 43, 10, '#6e4b62').rect(17, 5, 39, 8, ink);
  r.rect(19, 7, 35, 6, '#1b1736');
  // Leave the skyline visible through the handle.
  for (let row = 8; row < 13; row++) r.rect(19, row, 35, 1, '#00000000');
  r.rect(4, 10, 10, 6, ink).rect(6, 11, 6, 2, '#ed7140').rect(64, 10, 7, 5, ink).rect(65, 11, 5, 2, gold);
  r.rect(5, 54, 9, 4, ink).rect(62, 54, 10, 4, ink);
  r.rect(2, 13, 74, 43, ink).rect(0, 15, 78, 39, ink).rect(2, 15, 73, 37, '#a13a36');
  r.rect(3, 15, 68, 35, '#f3842f').rect(3, 15, 68, 31, '#ffba42').rect(4, 15, 66, 2, '#ffea94');
  r.rect(3, 17, 1, 31, '#ffda61').rect(71, 17, 3, 29, '#cf5032');
  for (let j = 22; j < 45; j += 3) r.rect(72, j, 3, 1, '#71233b');
  // Speaker, grille and a little crescent of reflected light.
  r.oval(21, 34, 15, 15, '#b1462f').oval(21, 33, 14, 14, ink).oval(21, 33, 12, 12, edge).oval(21, 34, 12, 11, ink);
  for (let j = -10; j <= 10; j += 2)
    for (let i = -10; i <= 10; i += 2) {
      if (i * i + j * j < 110) r.set(21 + i, 34 + j, '#493358');
    }
  r.oval(21, 33, 5, 5, '#382951').oval(21, 34, 4, 4, ink);
  r.rect(38, 19, 30, 16, '#d85d2d').rect(38, 20, 30, 14, ink).rect(40, 22, 26, 10, '#582441');
  write(r, '99.9', 42, 23, gold);
  r.rect(38, 36, 30, 2, '#c24e2e').rect(40, 36, 11, 1, '#ffefac');
  for (const i of [43, 56])
    r.oval(i, 44, 5, 5, ink)
      .oval(i, 43, 4, 4, edge)
      .oval(i, 44, 3, 3, '#281934')
      .line(i, 43, i - 2, 41, gold);
  r.rect(64, 41, 3, 5, '#ad382a').rect(64, 41, 3, 2, '#fff59c');
  p.blit(r, x, y);
}

export function rooftop(): Ink {
  const p = new Ink(1080, 304),
    rand = dice(317);
  // Coping stones, with old brickwork and the terminal's wiring underneath.
  const yAt = (x: number) => 258 - Math.floor((x - 720) * 0.075);
  for (let x = 556; x < p.w; x++) {
    const y = yAt(x);
    const joint = (x + 20) % 69;
    p.rect(x, y - 20, 1, 100, ink)
      .rect(x, y - 19, 1, 15, '#664068')
      .rect(x, y - 19, 1, 2, '#ff936e');
    p.rect(x, y - 16, 1, 7, '#99506d')
      .rect(x, y - 10, 1, 5, '#58345d')
      .rect(x, y - 6, 1, 1, '#f07a69');
    p.rect(x, y - 4, 1, 7, '#302049').rect(x, y + 6, 1, 42, '#161131');
    if (joint < 2) p.rect(x, y - 5, 1, 8, ink).line(x, y - 6, x + 6, y - 19, '#422148');
    if (rand() < 0.22) p.rect(x, y - 9 + Math.floor(rand() * 9), 1, 1, edge);
    if (rand() < 0.09) p.rect(x, y - 6, 1, 1, '#ffd878');
  }
  for (let x = 557; x < p.w; x++) {
    const y = yAt(x);
    if ((x + 20) % 69 === 0) p.line(x, y - 6, x + 10, y - 19, '#291c46').line(x + 1, y - 6, x + 11, y - 19, '#f5886a');
    for (let k = 0; k < 4; k++) {
      if ((x + 17 * k) % 35 < 33) p.rect(x, y + 8 + 12 * k, 1, 10, (x + 17 * k) % 35 >= 30 ? '#1a1438' : '#22183e');
    }
  }
  p.oval(710, 245, 99, 7, ink).oval(633, 252, 50, 5, ink);
  // Leading cables drape over the far edge.
  for (const d of [0, 6]) {
    p.curve(ink, 2, [575 + d, 257], [609 + d, 244], [625 + d, 281], [619 + d, 304]);
    p.curve('#523159', 0, [575 + d, 255], [609 + d, 242], [625 + d, 279], [619 + d, 304]);
  }
  receiver(p, 589, 195);

  // Wild roof garden, tiny bell flowers and trailing vines.
  for (const [origin, height] of [
    [565, 12],
    [834, 27],
    [853, 51],
    [869, 59],
    [894, 32],
    [940, 69],
    [1010, 41],
  ] as const) {
    for (let i = 0; i < 22; i++) {
      const x = origin + Math.round((rand() - 0.5) * height * 1.9),
        y = yAt(x) - 11;
      const h = 6 + Math.round(rand() * height),
        sway = Math.floor((rand() - 0.5) * h * 1.4);
      const c = rand() > 0.5 ? '#132341' : '#102038';
      p.line(x, y, x + sway, y - h, c);
      for (let j = 1; j < h; j += 3) {
        const cx = x + Math.floor((sway * j) / h),
          side = rand() > 0.5 ? 1 : -1;
        p.shape(c, [cx, y - j], [cx + side * 4, y - j - 1], [cx + side * 7, y - j - 6], [cx + side * 2, y - j - 4]);
        if (rand() > 0.4) p.line(cx + side * 2, y - j - 4, cx + side * 6, y - j - 6, '#366073');
      }
      if (rand() > 0.82) p.oval(x + sway, y - h, 2, 2, '#fc586f').rect(x + sway - 1, y - h - 1, 2, 2, gold);
    }
  }
  for (const x of [562, 571, 816, 826, 832, 847, 863, 871, 890, 925]) {
    const len = Math.floor(35 + rand() * 38);
    for (let i = 0; i < len; i++) {
      const cx = x + Math.floor(Math.sin(i / 9) * 4),
        cy = yAt(x) - 15 + i;
      p.set(cx, cy, '#071632');
      if (i % 4 === 0) {
        const s = i % 8 === 0 ? 1 : -1;
        p.shape('#0d2b45', [cx, cy], [cx + s * 5, cy - 1], [cx + s * 6, cy + 5], [cx + s * 2, cy + 4]);
        p.line(cx + s, cy, cx + s * 4, cy - 1, '#255068');
      }
    }
  }
  return p;
}

export function cable(): Ink {
  const p = new Ink(145, 141);
  for (const [c, r, dy] of [
    [ink, 1.7, 0],
    ['#754563', 0, -1],
  ] as const) {
    p.curve(c, r, [107, 3 + dy], [107, 27 + dy], [143, 42 + dy], [109, 83 + dy]);
    p.curve(c, r, [109, 83 + dy], [83, 117 + dy], [33, 125 + dy], [22, 79 + dy]);
    p.curve(c, r, [22, 79 + dy], [14, 46 + dy], [20, 51 + dy], [6, 51 + dy]);
  }
  return p;
}
