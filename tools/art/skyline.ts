import { Ink, mix } from './ink.ts';
import { dice } from './pixels.ts';

// The foreground cat is centred on x=720. The extra skyline on each side is for wide screens.
const W = 1080;
const H = 304;
const moon = 714;

function sky(p: Ink) {
  const rand = dice(99);
  const bands = [
    [0, '#080f35'],
    [37, '#161e58'],
    [82, '#393483'],
    [119, '#7750aa'],
    [151, '#e66c9c'],
    [178, '#ffae79'],
    [211, '#ffcd88'],
  ] as const;
  for (let k = 1; k < bands.length; k++) {
    const [a, first] = bands[k - 1]!,
      [b, last] = bands[k]!;
    for (let j = a; j < b; j++) p.rect(0, j, W, 1, mix(first, last, (j - a) / (b - a)));
  }
  for (let i = 0; i < 920; i++) {
    const x = Math.floor(rand() * W),
      y = Math.floor(rand() * 155);
    if (rand() < y / 180) continue;
    const light = rand();
    p.set(x, y, light > 0.87 ? '#ffeecb' : light > 0.48 ? '#a09cda' : '#5860a3');
    if (light > 0.97) {
      p.rect(x - 1, y, 3, 1, '#ffefa9').rect(x, y - 1, 1, 3, '#ffefa9');
      p.glow(x, y, 6, '#ffa590', 0.45);
    }
  }
  p.glow(moon, 93, 176, '#ff6c5d', 0.69).glow(moon, 93, 94, '#ffa568', 0.95);
  p.oval(moon, 93, 63, 63, '#ffb98b').oval(moon, 93, 62, 62, '#fff8cd');
  for (let y = -60; y <= 61; y++) {
    const reach = Math.floor(Math.sqrt(61 ** 2 - y * y));
    p.rect(moon - reach, 93 + y, reach * 2 + 1, 1, mix('#fffddb', '#ffd489', (y + 50) / 108));
  }
  // Scattered lunar maria, in groups so they read as texture at a distance.
  for (const [x, y, r] of [
    [-35, -34, 7],
    [-41, -23, 4],
    [-28, -28, 4],
    [24, -43, 4],
    [41, -21, 8],
    [49, -9, 4],
    [47, 16, 6],
    [-47, 1, 7],
    [-25, 16, 11],
    [1, -37, 3],
    [28, -17, 2],
  ] as const) {
    for (let j = 0; j < 7; j++) {
      const cy = Math.round(y + (rand() - 0.5) * r * 2);
      p.oval(
        moon + x + Math.round((rand() - 0.5) * r * 2),
        93 + cy,
        1 + rand() * r,
        0.7 + rand() * r * 0.6,
        mix('#ffe8ac', '#ffcb83', (cy + 50) / 86),
      );
    }
  }
}

function clouds(p: Ink) {
  const rand = dice(811);
  const cloud = (x: number, y: number, width: number, height: number, deep: string, mid: string, light: string) => {
    // A scalloped silhouette, rim light, flat wind-sheared underside and a second bank of shadows.
    const edge: number[] = Array.from({ length: width }, () => 0);
    for (let i = 0; i < width / 2; i++) {
      const cx = rand() * width;
      const r = 2 + rand() * height * 0.6;
      const h = height * (0.25 + rand() * 0.75) * Math.sin((cx / width) * Math.PI) ** 2;
      for (let u = Math.max(0, Math.floor(cx - r)); u < Math.min(width, cx + r); u++) {
        edge[u] = Math.max(edge[u]!, h - r * 0.72 + Math.sqrt(Math.max(0, r * r - (cx - u) ** 2)) * 0.85);
      }
    }
    for (let u = 0; u < width; u++) {
      const h = Math.round(edge[u]!);
      if (!h) continue;
      const top = y - h;
      p.rect(x + u, top, 1, h, light);
      if (h > 1) p.rect(x + u, top + 1, 1, h - 1, mid);
      const offset = Math.max(1, Math.round(1 + h * 0.2 + Math.sin(u / 6) * 1.5));
      if (h > offset) p.rect(x + u, top + offset, 1, h - offset, deep);
    }
    for (let i = 0; i < width / 4; i++) {
      const start = Math.floor((rand() * 1.12 - 0.06) * width);
      const h = Math.floor(rand() ** 2 * height * 0.28);
      p.rect(x + start, y - h + Math.floor(rand() * 3), 1 + Math.floor(rand() ** 2 * width * 0.2), 1, rand() > 0.3 ? deep : mid);
    }
  };
  for (let x = 0; x < W; x += 65) cloud(x - 10, 165 + Math.floor(rand() * 16), 105, 10 + rand() * 16, '#d06999', '#ff987b', '#ffc285');
  for (const [x, y, w, h] of [
    [110, 99, 260, 36],
    [212, 136, 192, 52],
    [505, 104, 165, 22],
    [587, 130, 108, 14],
    [752, 91, 168, 30],
    [755, 123, 255, 52],
    [708, 148, 161, 19],
    [302, 153, 163, 25],
    [465, 150, 139, 18],
  ] as const) {
    cloud(x, y, w, h, y < 115 ? '#403778' : '#754790', y < 115 ? '#765096' : '#ad5695', y < 115 ? '#bc70ab' : '#fb86a2');
  }
  for (const [x, y, w, h] of [
    [55, 145, 253, 64],
    [210, 90, 161, 57],
    [796, 111, 230, 74],
    [821, 145, 189, 58],
    [316, 146, 136, 35],
    [530, 133, 125, 24],
  ] as const) {
    cloud(x, y, w, h, '#292660', '#453477', '#8353a3');
  }
  for (const [x, y, w] of [
    [619, 84, 52],
    [640, 88, 19],
    [743, 69, 49],
    [773, 67, 35],
    [649, 113, 49],
    [643, 116, 32],
    [722, 128, 52],
  ] as const) {
    p.line(x, y, x + w, y, '#ffbe93').line(x + 6, y - 1, x + w - 8, y - 1, '#ffdaac');
  }
}

function transmitter(p: Ink, cx: number) {
  const c = '#312555',
    copper = '#c05779',
    dark = '#18193e';
  for (const s of [-1, 1]) {
    const post = (y: number) => cx + s * Math.round(1 + (y - 93) ** 2 * 0.0019);
    let last = 93;
    for (const bottom of [101, 109, 117, 126, 136, 147, 161, 179, 199]) {
      const a = post(last),
        b = post(bottom);
      p.line(a, last, 2 * cx - b, bottom, c)
        .line(a, last, b, bottom, dark)
        .line(a + 1, last, b + 1, bottom, c);
      p.line(b, bottom, cx, bottom, dark);
      if (s === 1) p.line(a + 2, last, b + 2, bottom, copper);
      last = bottom;
    }
  }
  p.rect(cx, 57, 1, 47, c)
    .rect(cx - 1, 71, 3, 28, c)
    .rect(cx - 1, 74, 3, 6, '#ef7778')
    .rect(cx - 1, 86, 3, 6, '#f88776');
  for (const [y, w] of [
    [131, 10],
    [117, 6],
    [97, 5],
  ] as const) {
    p.rect(cx - w, y - 5, w * 2 + 1, 6, dark)
      .rect(cx - w, y - 4, w * 2 + 1, 2, copper)
      .rect(cx - w - 1, y, w * 2 + 3, 2, dark);
    for (let i = -w; i <= w; i += 3) p.set(cx + i, y - 4, '#ffda89');
  }
  for (const y of [56, 94, 128])
    p.glow(cx, y, 10, '#ff382b', 1)
      .rect(cx - 1, y, 3, 2, '#ff5b51')
      .set(cx, y, '#fff3ac');
}

function blocks(p: Ink) {
  const rand = dice(177);
  const colors = [
    ['#ad568b', '#da7091', '#ffa186', '#ffc890'],
    ['#704588', '#905399', '#e5849b', '#ffae85'],
    ['#443577', '#634185', '#af6b9a', '#ffbf86'],
    ['#252557', '#393477', '#89519a', '#ff9775'],
    ['#151943', '#202258', '#5b4282', '#ffbd7d'],
    ['#0c102f', '#14193e', '#373068', '#ff926c'],
  ] as const;
  for (let layer = 0; layer < 6; layer++) {
    if (layer === 2) transmitter(p, 594);
    const [face, side, edge, lit] = colors[layer]!;
    let x = -5;
    while (x < W) {
      const w = 5 + Math.floor(rand() * (9 + layer * 5)) + layer * 2;
      const skyline = Math.cos(x / 42) * 7 + Math.sin(x / 17) * 5;
      const y = Math.floor([177, 188, 192, 210, 232, 273][layer]! + skyline - rand() * (layer < 2 ? 23 : 51));
      const end = x + w,
        split = end - Math.ceil(w * (0.17 + 0.2 * rand()));
      p.rect(x, y, w, H - y, face)
        .rect(split, y, end - split, H - y, side)
        .rect(split, y, end - split, 1, edge);
      p.rect(x + 1, y - 2, Math.floor(w * 0.6), 2, face);
      if (rand() > 0.34) p.rect(x + 3, y - 4, Math.floor(w * 0.36), 3, face);
      if (layer > 1 && rand() > 0.53) {
        const tx = x + Math.floor(w * 0.3),
          ty = y - 6 - Math.floor(rand() * 16);
        p.rect(tx, ty, 1, y - ty, face);
        if (rand() > 0.4) p.rect(tx - 3, ty + 3, 7, 1, face).rect(tx - 2, ty + 5, 5, 1, face);
        else p.set(tx, ty, '#ff787c').glow(tx, ty, 4, '#ff3029', 0.6);
      }
      const dx = layer <= 2 ? 3 : 4 + Math.floor(rand() * 3),
        dy = layer <= 2 ? 4 : 6 + Math.floor(rand() * 3);
      const glass = rand() > 0.7 ? '#7aeade' : rand() > 0.55 ? '#ffd987' : lit;
      const neon = layer > 2 && rand() > 0.77;
      for (let j = y + 3; j < Math.min(H, y + 64); j += dy) {
        if (rand() < 0.15) continue;
        for (let i = x + 2; i < end - 2; i += dx) {
          const light = rand();
          if (light < 0.46) continue;
          const c = light > 0.9 ? glass : light > 0.77 ? lit : i >= split ? edge : side;
          p.rect(i, j, dx - 2, layer > 2 ? 2 : 1, c);
          if (light > 0.94 && layer > 2) p.glow(i, j, 5, glass, 0.26);
        }
      }
      if (neon) {
        p.rect(x + 1, y + 1, w - 2, 1, glass).rect(x + 1, y + 3, w - 2, 1, edge);
        for (let i = x + 2; i < x + w; i += 4) p.glow(i, y + 1, 5, glass, 0.28);
      }
      if (layer > 3 && rand() > 0.55) {
        const sign = rand() > 0.5 ? '#fb506c' : '#56c4d7';
        p.rect(x - 2, y + 4, 8, 23, '#231540')
          .rect(x - 1, y + 5, 6, 21, sign)
          .rect(x, y + 6, 4, 19, '#472559');
        for (let j = 0; j < 4; j++) p.rect(x + 1, y + 7 + 5 * j, 2, 3, sign).rect(x, y + 8 + 5 * j, 3, 1, '#ffcd9f');
        p.glow(x, y + 14, 14, sign, 0.4);
      }
      x += w - 1;
    }
  }
}

function lines(p: Ink, x: number, y: number, sign: number) {
  const ink = '#0b0d2b';
  p.rect(x - 2, y, 5, H - y, ink).rect(x - 3, y + 7, 2, H - y, '#302651');
  for (const height of [y + 5, y + 20]) {
    p.rect(x - 17, height, 35, 3, ink);
    for (const i of [-14, -9, 8, 14]) {
      p.rect(x + i, height - 5, 2, 5, ink).rect(x + i - 1, height - 4, 4, 2, ink);
      p.curve(
        ink,
        0,
        [x + i, height - 3],
        [x + sign * 52, height + 58 + i],
        [x + sign * 139, height + 23],
        [x + sign * 233, height - 118 + i * 4],
      );
    }
  }
  p.rect(x - 6, y + 29, 11, 18, ink).rect(x - 5, y + 30, 2, 15, '#472e62');
  p.curve(ink, 0, [x, y + 23], [x + sign * 52, y + 88], [x + sign * 136, y + 70], [x + sign * 225, y + 18]);
}

export function skyline(): Ink {
  const p = new Ink(W, H);
  sky(p);
  clouds(p);
  blocks(p);
  lines(p, 339, 132, -1);
  lines(p, 838, 139, 1);
  return p;
}
