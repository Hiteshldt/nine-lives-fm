import { GLYPHS } from './font.ts';
import { hills } from './ground.ts';
import { Ink, mix } from './ink.ts';
import { dice } from './pixels.ts';
import { body, hero, ribbon, tail } from './tuna.ts';

export const TITLE = { w: 1000, h: 400 };
const HORIZON = 236;
const SUN = { x: 560, y: 196 };

/** The view from the cliff: his sea, his islands, and the mountain where they've taken his sunbeam. */
export function vista(): Ink {
  const { w, h } = TITLE;
  const p = new Ink(w, h);
  const roll = dice(4);
  const noise = hills(5);
  const bands = [[0, '#1c1a4a'], [60, '#43307a'], [120, '#8c4590'], [170, '#dd6a7c'], [205, '#ff9f68'], [HORIZON, '#ffd98a']] as const;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let k = 1; k < bands.length; k++) {
    const [a, from] = bands[k - 1]!, [b, to] = bands[k]!;
    for (let y = a; y < b; y++) for (let x = 0; x < w; x++) p.set(x, y, mix(from, to, Math.floor(((y - a) / (b - a)) * 7 + BAYER[(y % 4) * 4 + (x % 4)]! / 16) / 7));
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = [roll() * w, roll() * 110];
    if (roll() > y / 130) p.set(x, y, roll() > 0.6 ? '#ffeccb' : '#9a8ad8');
  }
  p.glow(SUN.x, SUN.y, 210, '#ff9a5a', 0.75);
  p.oval(SUN.x, SUN.y, 58, 58, '#ffe9a8').oval(SUN.x, SUN.y - 2, 54, 54, '#fff6d0');
  // Long flat clouds, lit from below
  for (let i = 0; i < 34; i++) {
    const [x, y, r] = [roll() * w, 54 + roll() * 140, 26 + roll() * 70];
    for (let j = 0; j < 7; j++) p.oval(x + (roll() - 0.5) * r * 1.6, y + (roll() - 0.5) * 5, r * (0.3 + roll() * 0.5), 2 + roll() * 3, y > 150 ? '#ffb07a' : y > 100 ? '#c9628c' : '#5c3c8c');
    p.rect(x - r * 0.7, y + 4, r * 1.4, 1, y > 100 ? '#ffd9a0' : '#a05aa0');
  }
  // The mountain, its weather, and a stolen beam of light going up it
  const peak = 838;
  for (let x = 640; x < w; x++) {
    const d = Math.abs(x - peak);
    const top = 58 + d * 0.92 + noise(x / 9, 1) * 22 + noise(x / 3, 2) * 7;
    for (let y = Math.max(0, Math.floor(top)); y < HORIZON; y++) {
      const left = x + noise(x / 7, y / 9) * 26 < peak + (y - 58) * 0.16;
      const snow = y < top + 20 + noise(x / 5, 9) * 26 && y < 150;
      const haze = Math.max(0, (y - 130) / 130);
      p.set(x, y, mix(snow ? (left ? '#ffe3cf' : '#a48ad0') : left ? '#a85a8c' : '#54357a', '#ff9f7a', haze * 0.7));
    }
  }
  for (let y = 0; y < 74; y++) for (let x = -7 - y * 0.05; x < 7 + y * 0.05; x++) {
    const i = (y * w + Math.floor(peak + 6 + x)) * 4;
    const f = 0.75 - Math.abs(x) / 14;
    for (let c = 0; c < 3; c++) p.data[i + c] = Math.min(255, p.data[i + c]! + [255, 220, 130][c]! * f);
  }
  p.glow(peak + 6, 60, 60, '#ffe08a', 0.8);
  for (let i = 0; i < 60; i++) {
    const [a, r] = [roll() * 6.28, 30 + roll() * 62];
    p.oval(peak + Math.cos(a) * r * 1.5, 46 + Math.sin(a) * r * 0.24, 12 + roll() * 18, 6 + roll() * 7, ['#2a2050', '#3a2c66', '#51408a'][i % 3]!);
  }
  p.line(peak + 56, 58, peak + 48, 78, '#fff3a0').line(peak + 48, 78, peak + 58, 80, '#fff3a0').line(peak + 58, 80, peak + 46, 108, '#fff3a0').line(peak + 57, 58, peak + 49, 78, '#ffffff');
  // Sea
  for (let y = HORIZON; y < h; y++) {
    const t = (y - HORIZON) / (h - HORIZON);
    for (let x = 0; x < w; x++) {
      const ripple = Math.sin(x / (3 + t * 26) + Math.sin(y * 0.9) * 3 + noise(x / 30, y / 4) * 5);
      let c = mix('#e88a72', '#1d3a68', Math.min(1, t * 2.3 + (ripple > 0.5 ? -0.12 : 0.05)));
      if (Math.abs(x - SUN.x) < 26 + t * 120 && ripple > 0.05 + (Math.abs(x - SUN.x) / (30 + t * 120)) * 0.8) c = mix('#ffe9a8', '#ff9a68', t * 1.5);
      p.set(x, y, c);
    }
  }
  // Islands with temples on, getting closer
  for (const [ix, iw, ih, c, lit] of [[330, 60, 13, '#a8567c', '#ff9d86'], [676, 74, 18, '#8a4674', '#f08a82'], [160, 104, 28, '#5c3264', '#d86a78']] as const) {
    for (let x = -iw; x < iw; x++) {
      const t = ih * Math.sqrt(1 - (x / iw) ** 2) * (0.7 + noise((x + ix) / 8, 3) * 0.5);
      for (let y = 0; y < t; y++) p.set(ix + x, HORIZON + 4 - y, y > t - 2 ? lit : c);
      if (Math.abs(x) < iw * 0.95) p.set(ix + x, HORIZON + 5, '#ffd9a0');
    }
    const s = ih / 13, ty = HORIZON + 3 - ih * 0.95;
    for (let k = -3; k <= 3; k++) p.rect(ix + k * 4 * s, ty - 8 * s, 2 * s, 8 * s, lit);
    p.rect(ix - 15 * s, ty - 10 * s, 31 * s, 2 * s, lit).shape(lit, [ix - 16 * s, ty - 10 * s], [ix, ty - 16 * s], [ix + 17 * s, ty - 10 * s]);
  }
  return p;
}

/** The cliff he stands on, with his people's best columns falling off it. */
export function cliff(): Ink {
  const p = new Ink(TITLE.w, 150);
  const noise = hills(12);
  for (let x = 330; x < TITLE.w; x++) {
    const top = 46 + Math.max(0, (470 - x) * 0.5) + noise(x / 26, 1) * 10 - Math.max(0, x - 800) * 0.06;
    for (let y = Math.floor(top); y < 150; y++) {
      const v = noise(x / 11, y / 6) * 0.6 + noise(x / 4, y / 3) * 0.4 - (y - top) / 190;
      p.set(x, y, y < top + 3 ? '#e6c25a' : y < top + 8 + noise(x / 3, 4) * 7 ? '#7a8a3c' : v > 0.56 ? '#a3624e' : v > 0.4 ? '#7c4448' : v > 0.27 ? '#573046' : '#3b2140');
    }
    if (noise(x / 2, 40) > 0.66) p.line(x, top, x + 1, top - 3 - noise(x, 8) * 5, '#b8c85c');
  }
  return p;
}

/** Bronze letters with some weight to them, for a title that takes itself very seriously. */
export function lettering(): Ink {
  const p = new Ink(330, 178);
  const word = (text: string, x: number, y: number, k: number, gap: number): void => {
    const cells = (dx: number, dy: number, paint: (row: number, inner: number) => string): void => {
      [...text].forEach((ch, i) => [...GLYPHS[ch]!].forEach((dot, n) => {
        if (dot !== '#') return;
        const row = Math.floor(n / 5);
        for (let j = 0; j < k; j++) p.rect(x + i * (k * 5 + gap) + (n % 5) * k + dx, y + row * k + j + dy, k, 1, paint(row, j));
      }));
    };
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]] as const) for (let d = 0; d < 9; d++) cells(dx, dy + d, () => '#160f2e');
    for (let d = 8; d > 0; d--) cells(0, d, () => (d > 5 ? '#5a1f3a' : '#8f2f3c'));
    const h = k * 7;
    cells(0, 0, (row, j) => { const v = (row * k + j) / h; return v < 0.07 ? '#fffbe0' : v < 0.36 ? '#ffe48a' : v < 0.5 ? '#ffc04a' : v < 0.56 ? '#fff0b0' : v < 0.8 ? '#f08a34' : '#c9552e'; });
  };
  word('WRATH OF', 24, 12, 6, 5);
  word('TUNA', 14, 72, 12, 14);
  // One of the letters has been to the fish counter
  p.curve('#160f2e', 4, [28, 168], [110, 176], [200, 176], [286, 166]).curve('#fff2cc', 1.6, [28, 168], [110, 176], [200, 176], [286, 166]);
  for (let k = 0; k < 13; k++) { const x = 60 + k * 17, y = 171 + Math.sin(k / 4) * 3; p.line(x, y - 6, x + 3, y, '#160f2e').line(x, y + 6, x + 3, y, '#160f2e').line(x + 1, y - 5, x + 4, y, '#fff2cc').line(x + 1, y + 5, x + 4, y, '#fff2cc'); }
  p.shape('#160f2e', [10, 154], [34, 168], [10, 178], [18, 166]).shape('#fff2cc', [14, 158], [31, 168], [14, 176], [21, 167]).oval(294, 165, 12, 9, '#160f2e').oval(294, 165, 10, 7, '#fff2cc').oval(298, 163, 2, 2, '#160f2e').line(302, 168, 297, 169, '#160f2e');
  return p;
}

/** Everything put together, for the cover picture. */
export function cover(): Ink {
  const p = new Ink(640, 360);
  p.blit(vista(), -330, -10).blit(cliff(), -330, 220);
  const [x, y] = [322, 92];
  p.blit(tail(0.4), x + 116, y + 122).blit(ribbon(0.3), x + 98, y + 88).blit(body(), x, y + 112).blit(hero(false), x, y - 4);
  p.blit(lettering(), 10, 60);
  return p;
}
