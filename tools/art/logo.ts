import { Ink } from './ink.ts';
import { Pixels } from './pixels.ts';

const line = '#0d0b27';
const alphabet: Record<string, string[]> = {
  N: ['###...##', '####..##', '####..##', '#####.##', '##.##.##', '##.#####', '##..####', '##..####', '##...###', '##...###'],
  I: ['###', '###', '###', '###', '###', '###', '###', '###', '###', '###'],
  E: ['#######', '#######', '###....', '###....', '######.', '######.', '###....', '###....', '#######', '#######'],
  L: ['###....', '###....', '###....', '###....', '###....', '###....', '###....', '###....', '#######', '#######'],
  V: ['###...###', '###...###', '###...###', '###...###', '.###.###.', '.###.###.', '.###.###.', '..#####..', '..#####..', '...###...'],
  S: ['.######', '#######', '###....', '###....', '######.', '.######', '....###', '....###', '#######', '######.'],
  F: ['######', '######', '##....', '##....', '#####.', '#####.', '##....', '##....', '##....', '##....'],
  M: ['##....##', '###..###', '########', '########', '##.##.##', '##.##.##', '##....##', '##....##', '##....##', '##....##'],
};

function letters(word: string, w: number, h: number, gap: number): Pixels {
  const p = new Pixels(210, h * 10);
  let x = 0;
  for (const c of word) {
    const glyph = alphabet[c]!;
    glyph.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === '#') p.rect(x + i * w, j * h, w, h, '#ffffff');
      }),
    );
    x += glyph[0]!.length * w + gap;
  }
  return p;
}

export function logo(): Ink {
  const out = new Ink(220, 132);
  const stamp = (p: Pixels, dx: number, dy: number, k: number, badge = false) => {
    const face = new Ink(out.w, out.h);
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        if (!p.filled(x, y)) continue;
        const hi = !p.filled(x, y - 2);
        const lo = !p.filled(x, y + 2);
        const side = !p.filled(x + 2, y);
        const c = hi ? '#ffffff' : lo ? '#fa9d5a' : side ? '#ffd889' : y > p.h * 0.68 ? '#ffe7a2' : '#fff4cc';
        face.set(dx + x + Math.floor((p.h - y) * 0.13), dy + y - Math.round(x * k), badge ? '#fff9d9' : c);
      }
    if (badge) {
      out.blit(face, 0, 0);
      return;
    }
    const shadow = new Ink(out.w, out.h);
    for (let y = 0; y < out.h; y++)
      for (let x = 0; x < out.w; x++) {
        if (face.filled(x, y)) shadow.rect(x - 2, y, 3, 9, line);
      }
    shadow.outline(line).outline(line).outline(line).outline(line);
    out.blit(shadow, 0, 0);
    for (let d = 7; d > 0; d--)
      for (let y = 0; y < out.h; y++)
        for (let x = 0; x < out.w; x++) {
          if (face.filled(x, y)) out.set(x - Math.floor(d / 3), y + d, d >= 6 ? '#632152' : d >= 3 ? '#b6354b' : '#ed5938');
        }
    out.blit(face, 0, 0);
  };
  stamp(letters('NINE', 5, 4, 6), 16, 26, 0.081);
  stamp(letters('LIVES', 5, 4, 6), 10, 76, 0.081);

  // A little enamel station badge with the signal escaping the top corner.
  const badge = new Ink(48, 40);
  badge.shape(line, [1, 6], [45, 0], [47, 34], [2, 39]);
  badge.shape('#ad2140', [3, 8], [43, 3], [45, 32], [4, 37]);
  badge.shape('#f53e43', [3, 8], [43, 3], [44, 29], [4, 34]);
  badge.line(4, 8, 42, 3, '#ff9b60');
  out.blit(badge, 165, 17);
  stamp(letters('FM', 2, 2, 3), 170, 29, 0.12, true);
  for (const r of [8, 14, 20]) {
    for (let a = -1.35; a < -0.1; a += 0.022) {
      out.rect(196 + Math.cos(a) * r, 20 + Math.sin(a) * r, 3, 3, '#ffb642');
    }
  }
  for (const [x, y, r] of [
    [10, 49, 5],
    [34, 11, 4],
    [118, 122, 3],
    [207, 74, 5],
    [5, 65, 2],
  ] as const) {
    out.shape(
      '#ffc654',
      [x - r, y],
      [x - 1, y - 1],
      [x, y - r - 2],
      [x + 1, y - 1],
      [x + r, y],
      [x + 1, y + 1],
      [x, y + r + 2],
      [x - 1, y + 1],
    );
    out.set(x, y, '#fff8d2');
  }
  return out;
}
