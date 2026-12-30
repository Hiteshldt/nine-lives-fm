import { Ink } from './ink.ts';
import { any, capsule, dice, ellipse, Pixels, poly, solid } from './pixels.ts';
import { GLASS, INK, METAL, ROOF, WALL, WOOD, type Paint } from './palette.ts';
import { write } from './font.ts';

/** Where a window sits inside a building picture, so the game can switch its light on and off. */
export interface WindowSpot {
  x: number;
  y: number;
  sprite: string;
}

/** A part of the picture that is always lit: x, y, width, height. */
export type Glow = [number, number, number, number];

export interface Building {
  art: Pixels;
  windows: WindowSpot[];
  glows: Glow[];
}

type Style = 'pane' | 'round' | 'shop';

function windowPane(w: number, h: number, on: boolean, style: Style, seed = 1): Pixels {
  const p = new Pixels(w, h);
  const roll = dice(seed);
  const [main, light, dark] = on ? [GLASS.on, GLASS.onLight, GLASS.onDark] : [GLASS.off, GLASS.offLight, GLASS.offDark];
  p.rect(0, 0, w, h, main);
  p.rect(0, h - 3, w, 3, dark);
  if (on) p.rect(1, 1, w - 2, 3, light);
  else p.line(1, h - 4, w - 3, 1, light).line(3, h - 3, w - 2, 2, light);
  if (style !== 'shop') {
    p.rect(Math.floor(w / 2) - 1, 0, 2, h, WOOD.deep);
    p.rect(0, Math.floor(h / 2) - 1, w, 1, WOOD.deep);
    if (on && roll() > 0.4) p.rect(1, 1, 3, h - 3, '#e58f5b').rect(w - 4, 1, 3, h - 3, '#e58f5b');
  }
  if (style === 'round')
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [w - 1, 0],
      [w - 2, 0],
      [w - 1, 1],
    ] as const)
      p.data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4);
  return p;
}

export function windowSprites(): Record<string, Pixels> {
  const out: Record<string, Pixels> = {};
  for (const [name, w, h, style] of [
    ['pane', 14, 16, 'pane'],
    ['round', 14, 17, 'round'],
  ] as const) {
    out[`win_${name}_off`] = windowPane(w, h, false, style);
    out[`win_${name}_on`] = windowPane(w, h, true, style, 3);
  }
  return out;
}

function roofTiles(p: Pixels, x: number, y: number, w: number, h: number, c: Paint, seed: number): void {
  const roll = dice(seed);
  p.rect(x, y, w, h, c.main);
  for (let row = 0; row * 6 < h; row++) {
    const ry = y + row * 6;
    for (let i = 0; i < w; i++) {
      p.set(x + i, ry, c.light);
      if (ry + 5 < y + h) p.set(x + i, ry + 5, c.deep);
      if (ry + 4 < y + h) p.set(x + i, ry + 4, c.dark);
    }
    for (let i = row % 2 === 0 ? 4 : 0; i < w; i += 8) {
      for (let j = 1; j < 5 && ry + j < y + h; j++) p.set(x + i, ry + j, c.dark);
      if (roll() > 0.82)
        for (let k = 1; k < 7 && i + k < w; k++)
          for (let j = 1; j < 4 && ry + j < y + h; j++) p.set(x + i + k, ry + j, roll() > 0.5 ? c.light : c.dark);
    }
  }
}

function wall(p: Pixels, x: number, y: number, w: number, h: number, c: Paint, brick: boolean): void {
  p.rect(x, y, w, h, c.main);
  if (brick) {
    for (let row = 0; row * 4 < h; row++) {
      p.rect(x, y + row * 4 + 3, w, 1, c.dark);
      for (let i = row % 2 === 0 ? 3 : 7; i < w; i += 8) p.rect(x + i, y + row * 4, 1, 3, c.dark);
    }
  } else for (let row = 7; row < h; row += 8) p.rect(x, y + row, w, 1, c.dark);
  p.rect(x, y, w, 5, c.deep).rect(x, y + 5, w, 2, c.dark);
  p.rect(x, y + h - 4, w, 4, c.deep).rect(x, y + h - 4, w, 1, c.dark);
}

function door(p: Pixels, x: number, ground: number, color: Paint, glow = false): void {
  p.rect(x - 2, ground - 29, 18, 29, WOOD.deep);
  p.rect(x, ground - 27, 14, 27, color.main)
    .rect(x, ground - 27, 14, 1, color.light)
    .rect(x + 13, ground - 27, 1, 27, color.deep);
  p.rect(x + 2, ground - 13, 4, 9, color.dark).rect(x + 8, ground - 13, 4, 9, color.dark);
  p.rect(x + 3, ground - 24, 8, 7, glow ? GLASS.on : GLASS.off).rect(x + 7, ground - 24, 1, 7, WOOD.deep);
  p.set(x + 11, ground - 14, '#ffdf8a').set(x + 11, ground - 13, '#c98d3b');
  p.rect(x - 3, ground - 2, 20, 2, '#a8adca');
}

function planter(p: Pixels, x: number, y: number, w: number, seed: number): void {
  const roll = dice(seed);
  p.rect(x, y, w, 4, WOOD.dark).rect(x, y, w, 1, WOOD.light);
  for (let i = 0; i < w; i++) {
    p.set(x + i, y - 1, '#417d58');
    if (roll() > 0.4) p.set(x + i, y - 2, ['#f0757d', '#f6e3f0', '#f2c14e', '#5a9c68'][Math.floor(roll() * 4)]!);
  }
}

interface HouseSpec {
  tiles: number;
  roof: keyof typeof ROOF;
  wall: keyof typeof WALL;
  brick?: boolean;
  sign?: { text: string; back: string; ink: string };
  chimney?: number;
  /** Pixel offsets from the left edge. */
  doorAt: number;
  doorColor: keyof typeof ROOF;
  windows: { x: number; y: number; kind: 'pane' | 'round'; box?: boolean }[];
  /** x and width of a lit shop window. */
  shop?: [number, number];
  extra?: (p: Pixels, ground: number) => void;
  seed: number;
}

export const HOUSE_HEIGHT = 112;

function house(o: HouseSpec): Building {
  const w = o.tiles * 16;
  const p = new Ink(w, HOUSE_HEIGHT);
  const g = HOUSE_HEIGHT;
  const eaves = g - 50;
  const r = ROOF[o.roof];
  wall(p, 3, eaves, w - 6, 50, WALL[o.wall], o.brick ?? false);
  roofTiles(p, 0, 14, w, eaves - 10, r, o.seed);
  p.rect(0, 12, w, 3, r.light).rect(0, 15, w, 1, r.deep);
  p.rect(0, eaves + 2, w, 2, r.deep).rect(0, eaves + 4, w, 1, INK);
  p.rect(0, 14, 1, eaves - 10, r.deep).rect(w - 1, 14, 1, eaves - 10, r.deep);
  if (o.chimney !== undefined) {
    p.rect(o.chimney, 2, 14, 22, WALL.brick.main)
      .rect(o.chimney, 2, 14, 3, WALL.brick.light)
      .rect(o.chimney + 11, 5, 3, 19, WALL.brick.dark);
    p.rect(o.chimney - 1, 0, 16, 3, WALL.brick.deep).rect(o.chimney + 3, 0, 8, 1, INK);
  }
  const glints: Glow[] = [];
  // Dormer windows and the cable feeding the sign.
  for (const x of [Math.floor(w * 0.28), Math.floor(w * 0.69)]) {
    p.rect(x - 10, 31, 24, 20, r.deep).rect(x - 9, 30, 19, 18, WALL.brick.dark);
    p.rect(x - 8, 31, 17, 16, WOOD.deep).rect(x - 7, 32, 15, 13, GLASS.off);
    if ((o.seed + x) % 3 !== 0) {
      p.rect(x - 7, 32, 15, 13, GLASS.on)
        .rect(x - 7, 32, 15, 2, GLASS.onLight)
        .rect(x - 7, 42, 15, 3, GLASS.onDark);
      glints.push([x - 7, 32, 15, 13]);
    }
    p.rect(x, 32, 1, 13, WOOD.deep).rect(x - 7, 38, 15, 1, WOOD.deep);
    p.paint(poly([x - 14, 31], [x, 20], [x + 14, 31]), r.deep);
    p.line(x - 14, 30, x, 19, r.light)
      .line(x, 19, x + 14, 30, r.light)
      .rect(x - 10, 47, 21, 2, r.light);
  }
  for (const x of [6, w - 10]) {
    p.rect(x, 69, 3, 43, WOOD.deep).rect(x, 69, 1, 42, METAL.light);
    p.rect(x - 1, 72, 5, 2, INK).rect(x - 1, 99, 5, 2, INK);
  }
  // Deep eaves, stone footings and a few exposed bricks break up the plaster.
  const rand = dice(o.seed * 13);
  p.rect(10, 67, w - 20, 3, r.deep).rect(10, 70, w - 20, 1, r.dark);
  p.rect(9, 105, w - 18, 7, r.deep).rect(9, 105, w - 18, 2, r.main);
  for (let x = 13; x < w - 20; x += 12) p.rect(x, 107, 1, 5, INK).rect(x + 1, 107, 8, 1, r.dark);
  for (let i = 0; i < o.tiles * 2; i++) {
    const x = 11 + Math.floor(rand() * (w - 28)),
      y = 72 + Math.floor(rand() * 28);
    p.rect(x, y, 5, 2, WALL[o.wall].dark).rect(x - 3, y + 2, 4, 1, WALL[o.wall].light);
  }
  for (let x = 14; x < w - 10; x += 21) p.rect(x, 67, 3, 5, r.deep).rect(x, 67, 2, 4, r.main);
  const windows: WindowSpot[] = [];
  for (const win of o.windows) {
    const wy = eaves + win.y;
    p.rect(win.x - 2, wy - 2, 18, 20, WOOD.deep).rect(win.x - 3, wy + 17, 20, 2, WOOD.light);
    p.rect(win.x - 4, wy - 4, 22, 3, r.deep).rect(win.x - 4, wy - 4, 22, 1, r.light);
    for (const x of [win.x - 6, win.x + 16]) {
      p.rect(x, wy - 1, 4, 18, r.dark).rect(x, wy - 1, 1, 17, r.light);
      for (let i = 0; i < 5; i++) p.rect(x + 1, wy + 2 + i * 3, 3, 1, r.deep);
    }
    p.blit(windowPane(14, 16, false, win.kind), win.x, wy);
    if (win.box) planter(p, win.x - 3, wy + 17, 20, o.seed + win.x);
    windows.push({ x: win.x, y: wy, sprite: `win_${win.kind}` });
  }
  door(p, o.doorAt, g, ROOF[o.doorColor]);
  const dx = o.doorAt;
  p.rect(dx - 4, g - 31, 22, 3, r.deep).rect(dx - 4, g - 32, 22, 2, r.light);
  p.rect(dx - 3, g - 27, 2, 25, r.dark).rect(dx + 15, g - 27, 2, 25, r.dark);
  p.rect(dx - 2, g - 2, 19, 1, '#ecd8c5').rect(dx, g - 1, 14, 1, WOOD.dark);
  p.rect(dx + 3, g - 24, 8, 6, '#ffb74a')
    .rect(dx + 3, g - 24, 8, 2, '#fff8a8')
    .rect(dx + 6, g - 24, 1, 6, WOOD.deep);
  glints.push([dx + 3, g - 24, 8, 6]);
  for (const xx of [12, w - 17]) {
    for (let i = 0; i < 17; i++) {
      const x = xx + Math.floor(rand() * 10) - 4,
        y = 67 + Math.floor(rand() * 13);
      p.oval(x, y, 2, 1.7, '#1d5159').line(x - 1, y, x + 1, y - 2, '#40a373');
      if (i % 6 === 0) p.rect(x, y + 1, 2, 2, '#ef6b81');
    }
  }
  o.extra?.(p, g);
  if (o.sign) {
    const sw = o.sign.text.length * 6 + 9;
    const sx = Math.floor((w - sw) / 2);
    p.rect(sx, eaves - 5, sw, 13, INK).rect(sx + 1, eaves - 4, sw - 2, 11, o.sign.back);
    p.rect(sx + 1, eaves - 4, sw - 2, 1, '#ffcc7d').rect(sx + 1, eaves + 6, sw - 2, 1, '#df694a');
    for (const k of [sx + 2, sx + sw - 3]) p.rect(k, eaves, 1, 3, '#ffda65');
    write(p, o.sign.text, sx + 5, eaves - 2, o.sign.ink);
    glints.push([sx + 1, eaves - 4, sw - 2, 11]);
  }
  const glows: Glow[] = o.shop ? [[o.shop[0], g - 29, o.shop[1], 24]] : [];
  return { art: p, windows, glows: [...glows, ...glints] };
}

/** A shop window with a lit scene inside. Shops leave the lights on. */
function shopfront(p: Pixels, x: number, ground: number, w: number, awning: Paint): void {
  p.rect(x - 2, ground - 31, w + 4, 29, WOOD.deep);
  p.rect(x, ground - 29, w, 24, GLASS.on)
    .rect(x, ground - 29, w, 4, GLASS.onLight)
    .rect(x, ground - 9, w, 4, GLASS.onDark);
  p.rect(x - 2, ground - 5, w + 4, 5, WOOD.dark).rect(x - 2, ground - 5, w + 4, 1, WOOD.light);
  for (let i = 0; i < w + 6; i++) {
    const stripe = Math.floor(i / 5) % 2 === 0;
    const offset = i % 5 === 0 || i % 5 === 4 ? 0 : 1;
    p.rect(x - 3 + i, ground - 38, 1, 10 + offset, INK);
    p.rect(x - 3 + i, ground - 37, 1, 8 + offset, stripe ? awning.dark : '#db997e');
    p.rect(x - 3 + i, ground - 37, 1, 5, stripe ? awning.light : '#fff4c7');
    p.rect(x - 3 + i, ground - 32, 1, 2, stripe ? awning.main : '#ffe0a2');
  }
  p.rect(x - 3, ground - 39, w + 6, 2, awning.deep);
  for (let k = x + 4; k < x + w - 3; k += 10) p.rect(k, ground - 26, 3, 1, '#fffbb2');
}

/** An old television. Screens can be off or showing static. */
export function television(w: number, h: number, screen: 'off' | 'static', body: string, dark: string, seed = 5): Pixels {
  const p = new Ink(w, h),
    r = dice(seed);
  const sw = w - (w >= 24 ? 9 : 7),
    sh = h - 6;
  p.rect(0, 1, w, h - 3, INK)
    .rect(1, 0, w - 2, h - 2, INK)
    .rect(1, 1, w - 2, h - 4, dark)
    .rect(1, 1, w - 4, h - 5, body)
    .rect(2, 1, w - 5, 1, '#f7c388')
    .rect(2, h - 3, w - 4, 1, dark)
    .rect(3, h - 2, 3, 2, INK)
    .rect(w - 7, h - 2, 3, 2, INK);
  for (let y = 0; y < sh; y++) {
    const inset = y === 0 || y === sh - 1 ? 2 : y === 1 || y === sh - 2 ? 1 : 0;
    p.rect(2 + inset, y + 2, sw - inset * 2, 1, INK);
    if (y === 0 || y === sh - 1) continue;
    for (let x = 1 + inset; x < sw - inset - 1; x++) {
      const c =
        screen === 'static'
          ? ['#c3f9ff', '#79bbdc', '#9ed8ea', '#eafef4'][Math.floor(r() * 4)]!
          : x + y < sw * 0.5
            ? '#535780'
            : x + y < sw * 0.6
              ? '#666b98'
              : y < sh * 0.72
                ? '#343559'
                : '#212247';
      p.set(x + 2, y + 2, c);
    }
  }
  const knob = w - 5;
  if (w >= 24) {
    for (const y of [5, 10])
      p.oval(knob, y, 2, 2, INK)
        .oval(knob, y, 1.2, 1.2, '#ffd383')
        .set(knob, y - 1, '#fff0c3');
    for (let y = 13; y < h - 4; y += 2) p.rect(knob - 1, y, 3, 1, INK);
    p.set(knob - 2, h - 5, '#ff542b');
  } else p.rect(w - 4, 4, 2, 2, INK).rect(w - 4, 8, 2, 1, '#e95447');
  return p;
}

export function streetBuildings(): Record<string, Building> {
  return {
    pub: house({
      tiles: 11,
      roof: 'moss',
      wall: 'cream',
      doorAt: 78,
      doorColor: 'moss',
      chimney: 24,
      seed: 11,
      sign: { text: 'THE QUIET ARMS', back: '#40573a', ink: '#f8eed8' },
      windows: [
        { x: 18, y: 14, kind: 'round', box: true },
        { x: 46, y: 14, kind: 'round', box: true },
        { x: 112, y: 14, kind: 'round', box: true },
        { x: 142, y: 14, kind: 'round', box: true },
      ],
    }),
    red: house({
      tiles: 9,
      roof: 'red',
      wall: 'sky',
      doorAt: 64,
      doorColor: 'mustard',
      chimney: 104,
      seed: 23,
      windows: [
        { x: 16, y: 13, kind: 'pane', box: true },
        { x: 40, y: 13, kind: 'pane' },
        { x: 92, y: 13, kind: 'pane' },
        { x: 116, y: 13, kind: 'pane', box: true },
      ],
    }),
    wash: house({
      tiles: 10,
      roof: 'teal',
      wall: 'mint',
      doorAt: 118,
      doorColor: 'teal',
      seed: 37,
      sign: { text: 'WASHED UP', back: '#255a66', ink: '#d9fbf4' },
      windows: [],
      shop: [16, 88],
      extra: (p, g) => {
        shopfront(p, 16, g, 88, ROOF.teal);
        for (let i = 0; i < 4; i++) {
          const x = 21 + i * 21;
          p.rect(x, g - 24, 17, 18, '#eef3f8')
            .rect(x, g - 24, 17, 1, '#ffffff')
            .rect(x + 16, g - 24, 1, 18, METAL.light)
            .rect(x, g - 21, 17, 1, METAL.light);
          p.paint(ellipse(x + 8.5, g - 13, 5.6, 5.6), METAL.main).paint(ellipse(x + 8.5, g - 13, 4.2, 4.2), i === 2 ? '#e58f5b' : '#56609a');
          p.set(x + 7, g - 15, '#ffffff')
            .set(x + 3, g - 23, '#f4524d')
            .set(x + 5, g - 23, '#f2c14e');
        }
      },
    }),
    plum: house({
      tiles: 9,
      roof: 'plum',
      wall: 'rose',
      doorAt: 22,
      doorColor: 'plum',
      chimney: 20,
      seed: 41,
      windows: [
        { x: 52, y: 13, kind: 'pane', box: true },
        { x: 78, y: 13, kind: 'pane', box: true },
        { x: 112, y: 13, kind: 'pane', box: true },
      ],
    }),
    chips: house({
      tiles: 10,
      roof: 'slate',
      wall: 'sand',
      doorAt: 16,
      doorColor: 'red',
      chimney: 126,
      seed: 53,
      sign: { text: 'PROBABLY COD', back: '#2f4a7a', ink: '#fff1b8' },
      windows: [],
      shop: [46, 98],
      extra: (p, g) => {
        shopfront(p, 46, g, 98, ROOF.red);
        // A fish who has seen things.
        solid(p, any(ellipse(94, g - 17, 13, 5.5), poly([106, g - 17], [116, g - 23], [116, g - 11])), '#5f93bd', '#41719a', '#8fc0de', 2);
        p.paint(ellipse(86, g - 18, 1.8, 1.8), '#ffffff')
          .set(85, g - 18, INK)
          .line(82, g - 15, 85, g - 15, INK);
        for (const x of [56, 62, 68, 126, 132]) p.rect(x, g - 13, 2, 7, '#f2c14e').rect(x + 2, g - 11, 2, 5, '#dca03a');
      },
    }),
    volta: house({
      tiles: 15,
      roof: 'mustard',
      wall: 'brick',
      brick: true,
      doorAt: 178,
      doorColor: 'slate',
      chimney: 206,
      seed: 67,
      sign: { text: 'VOLTA & SONS TV REPAIRS', back: '#7a2f3f', ink: '#ffe9c0' },
      windows: [{ x: 206, y: 14, kind: 'pane' }],
      shop: [14, 146],
      extra: (p, g) => {
        shopfront(p, 14, g, 146, ROOF.mustard);
        [
          [18, 26, 17],
          [46, 22, 15],
          [70, 30, 19],
          [102, 24, 16],
          [128, 28, 18],
        ].forEach(([x, w, h], i) => {
          p.blit(television(w!, h!, i % 2 === 0 ? 'static' : 'off', '#a56f4a', '#6b432f', i + 3), x!, g - 6 - h!);
        });
      },
    }),
  };
}

export const BOAT_SIZE = { w: 144, h: 150 };

/** A little landing where the player spawns and the broadcast begins. */
export function gangplank(): Pixels {
  const p = new Ink(54, 68),
    r = dice(985);
  p.rect(3, 5, 47, 59, '#462342').rect(2, 7, 51, 53, '#6d3949');
  for (let i = 0; i < 8; i++) {
    const y = 3 + i * 7;
    const start = 2 + Math.floor(r() * 2),
      w = 49 - Math.floor(r() * 2);
    p.rect(start, y, w, 6, i % 3 ? '#ad6254' : '#a65d56')
      .rect(start, y, w, 1, '#ee9f72')
      .rect(start, y + 5, w, 1, '#7d484e');
    for (let j = 0; j < 6; j++) p.rect(8 + r() * 31, y + 1 + r() * 4, 2 + r() * 9, 1, r() > 0.5 ? '#bd755c' : '#905354');
    for (const x of [6, 45]) p.rect(x, y + 2, 1, 2, '#663345').set(x, y + 2, '#fed090');
  }
  for (const x of [2, 44])
    for (const y of [3, 53]) {
      p.oval(x + 3, y + 2, 4, 2.8, '#51243b')
        .oval(x + 3, y, 4, 2.5, '#f0bd76')
        .oval(x + 3, y, 2, 1.5, '#ad6750');
    }
  return p.outline(INK);
}

/** The station: a small tug that has never been near the sea. The mast has an obvious gap where an aerial should go. */
export function boat(): Building & { bulbs: [number, number][] } {
  const p = new Ink(BOAT_SIZE.w, BOAT_SIZE.h);
  const g = BOAT_SIZE.h - 4;
  // Trestles, because there is no water in a car park.
  for (const x of [34, 64, 96]) {
    p.paint(poly([x, g - 24], [x + 4, g - 24], [x - 5, g], [x - 9, g]), WOOD.dark).paint(
      poly([x + 8, g - 24], [x + 12, g - 24], [x + 21, g], [x + 17, g]),
      WOOD.main,
    );
    p.rect(x - 4, g - 10, 22, 3, WOOD.light).rect(x - 4, g - 8, 22, 1, WOOD.deep);
  }
  const hull = poly([2, g - 50], [138, g - 46], [130, g - 14], [30, g - 12], [12, g - 24]);
  p.paint(hull, '#2f5d7e');
  p.paint((x, y) => hull(x, y) && y > g - 24, '#a8434a');
  p.paint((x, y) => hull(x, y) && y > g - 15.5, '#84323f');
  p.paint((x, y) => hull(x, y) && y < g - 40, '#f1e6d2');
  p.paint((x, y) => hull(x, y) && y < g - 40 && y > g - 42, '#cbbda5');
  p.paint((x, y) => hull(x, y) && y > g - 40 && y < g - 37, '#4380a3');
  p.paint((x, y) => hull(x, y) && y > g - 26 && y < g - 24, '#234a66');
  p.rect(29, g - 36, 68, 11, '#162547').rect(30, g - 35, 66, 9, '#24315a');
  write(p, '99.9 FM', 43, g - 34, '#ffeb87');
  for (const x of [32, 35, 38, 86, 89, 92]) {
    const d = x === 35 || x === 89 ? 3 : 1;
    p.rect(x, g - 31 - d, 2, d * 2 + 1, '#ff5372');
  }
  for (const x of [22, 104, 120])
    p.paint(ellipse(x, g - 31, 4.4, 4.4), '#c98d3b')
      .paint(ellipse(x, g - 31, 3, 3), GLASS.on)
      .set(x - 1, g - 33, GLASS.onLight);
  for (const x of [39, 90])
    p.paint(ellipse(x, g - 19, 5, 5), '#2a2741')
      .paint(ellipse(x, g - 19, 2.2, 2.2), '#a8434a')
      .line(x, g - 25, x, g - 24, '#cbbda5');
  // Deck rail
  p.rect(6, g - 56, 38, 1, '#f1e6d2');
  for (let x = 8; x < 44; x += 7) p.rect(x, g - 55, 1, 5, '#cbbda5');
  // Cabin
  const windows: WindowSpot[] = [];
  p.rect(50, g - 84, 70, 37, WALL.cream.main)
    .rect(50, g - 84, 70, 2, WALL.cream.light)
    .rect(117, g - 84, 3, 37, WALL.cream.dark)
    .rect(50, g - 51, 70, 4, WOOD.dark);
  for (let y = g - 78; y < g - 51; y += 7) p.rect(50, y, 70, 1, WALL.cream.dark);
  p.rect(45, g - 91, 80, 8, '#c5473f')
    .rect(45, g - 91, 80, 2, '#e36a55')
    .rect(45, g - 84, 80, 1, '#7e2c38');
  for (const x of [57, 77]) {
    p.rect(x - 2, g - 77, 18, 20, WOOD.deep).blit(windowPane(14, 16, false, 'round'), x, g - 75);
    windows.push({ x, y: g - 75, sprite: 'win_round' });
  }
  p.rect(99, g - 78, 15, 29, WOOD.deep)
    .rect(101, g - 76, 11, 27, '#2f5d7e')
    .rect(101, g - 76, 11, 1, '#4380a3')
    .paint(ellipse(106.5, g - 68, 3.2, 3.2), GLASS.on)
    .set(110, g - 60, '#ffdf8a');
  // Funnel, in station colours
  p.rect(108, g - 106, 13, 16, '#f1e6d2')
    .rect(108, g - 102, 13, 5, '#c5473f')
    .rect(118, g - 106, 3, 16, '#cbbda5')
    .rect(107, g - 108, 15, 3, '#2a2741');
  // A satellite dish that used to be a colander
  p.paint(capsule(94, g - 91, 94, g - 97, 1), METAL.deep)
    .paint(ellipse(94, g - 101, 7, 6), METAL.main)
    .paint(ellipse(93, g - 102, 5.4, 4.4), METAL.light);
  for (const [x, y] of [
    [91, 103],
    [94, 104],
    [96, 102],
    [92, 100],
    [95, 99],
  ] as const)
    p.set(x, g - y, METAL.deep);
  // Mast, with a bracket holding nothing
  p.rect(62, g - 140, 3, 50, WOOD.main)
    .rect(64, g - 140, 1, 50, WOOD.deep)
    .rect(54, g - 122, 19, 2, WOOD.dark);
  p.rect(60, g - 142, 7, 3, METAL.main).rect(60, g - 142, 7, 1, METAL.light);
  // Rope for the string lights
  const bulbs: [number, number][] = [];
  const rope = (x0: number, y0: number, x1: number, y1: number, sag: number, count: number): void => {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      p.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag, WOOD.deep);
    }
    for (let i = 1; i < count; i++) {
      const t = i / count;
      bulbs.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag) + 1]);
    }
  };
  rope(62, g - 138, 4, g - 56, 9, 8);
  rope(65, g - 138, 134, g - 50, 10, 9);
  // A slightly disreputable flag and a life ring.
  p.paint(poly([66, 7], [91, 10], [86, 17], [91, 25], [66, 22]), '#1c1335');
  p.line(71, 14, 84, 16, '#ffe9b6').rect(74, 12, 1, 6, '#ffe9b6').rect(77, 13, 1, 6, '#ffe9b6');
  p.line(72, 14, 69, 11, '#ffe9b6')
    .line(72, 14, 69, 17, '#ffe9b6')
    .paint(ellipse(82, 16, 3.2, 2.5), '#ffe9b6')
    .set(82, 15, INK);
  p.paint(ellipse(115, 119, 7, 7), '#ff5436')
    .rect(113, 112, 4, 14, '#fff1c9')
    .rect(108, 117, 14, 4, '#fff1c9')
    .paint(ellipse(115, 119, 3.6, 3.6), '#20435a');
  // A deep coaming, rivets, brass vents, and worn paint around the rubbing strip.
  p.rect(5, 99, 132, 2, '#fff7cc').rect(7, 102, 130, 2, '#dc6e43').rect(10, 105, 124, 2, '#172444');
  for (let x = 16; x <= 130; x += 8) p.rect(x, 103, 2, 2, '#75374b').rect(x, 102, 2, 1, '#ffcf78');
  for (let x = 27; x < 127; x += 14) p.rect(x, 125, 9, 1, '#df5551').rect(x + 4, 129, 5, 1, '#7e2944');
  p.rect(46, 55, 78, 1, '#ffd583')
    .rect(46, 56, 78, 2, '#ff6941')
    .rect(46, 60, 78, 1, '#862543')
    .rect(50, 63, 70, 3, '#bd6650')
    .rect(49, 95, 70, 3, '#8a3545')
    .rect(49, 95, 70, 1, '#ffd080');
  for (const x of [49, 95, 116]) {
    p.rect(x, 66, 3, 29, '#743343').rect(x, 66, 1, 29, '#ffe084').rect(x, 92, 4, 2, '#ffa54e');
  }
  for (const x of [57, 77]) p.rect(x - 2, 88, 18, 3, '#7b3546').rect(x - 2, 88, 18, 1, '#ffe098');
  p.rect(102, 86, 9, 7, '#164263')
    .rect(103, 87, 7, 5, '#23658a')
    .oval(106, 78, 5, 5, INK)
    .oval(106, 78, 4.2, 4.2, '#f6ad45')
    .oval(106, 78, 3, 3, '#e65132')
    .oval(106, 77, 2.7, 2.2, '#ffed82');
  for (const x of [108, 118]) p.rect(x, 41, 2, 13, '#813743');
  p.rect(111, 42, 2, 11, '#fff1c9').rect(106, 37, 16, 2, '#241b39').rect(107, 37, 13, 1, '#e19983');
  for (const x of [21, 104]) {
    p.oval(x, 115, 6, 6, INK)
      .oval(x, 115, 5, 5, '#bd5c37')
      .oval(x, 114, 4.4, 4.4, '#ffdf81')
      .oval(x, 115, 3.7, 3.7, '#eb642d')
      .oval(x, 114, 2.5, 2.3, '#ffed9e')
      .rect(x - 2, 112, 2, 1, '#fff9be');
  }
  // A line of festival pennants is tied between the mast and the smokestack.
  p.curve(INK, 0, [64, 31], [81, 42], [99, 38], [112, 36]);
  for (const [x, y, col] of [
    [68, 33, '#ff6645'],
    [78, 36, '#ffe382'],
    [88, 37, '#45d6cd'],
    [98, 37, '#ff685f'],
  ] as const)
    p.shape(col, [x, y], [x + 7, y + 1], [x + 3, y + 8]).line(x, y, x + 6, y, '#fff0b3');
  p.rect(59, 24, 10, 2, '#f59f62').rect(60, 25, 8, 1, '#ffdf86');
  // Mooring rope and an enamel life ring.
  p.curve('#29203d', 1, [88, 101], [92, 130], [119, 125], [130, 101])
    .curve('#ffcb78', 0, [88, 101], [92, 130], [119, 125], [130, 101])
    .oval(118, 118, 9, 9, INK)
    .oval(118, 117, 8, 8, '#ba283c')
    .oval(118, 116, 7.8, 7, '#ff5137')
    .rect(116, 109, 4, 16, '#fff3c5')
    .rect(110, 115, 16, 4, '#fff3c5')
    .oval(118, 117, 4.5, 4.5, INK)
    .oval(118, 118, 3.5, 3.5, '#214368');
  p.rect(124, 106, 8, 9, '#337093');
  // Parking ticket
  p.rect(127, g - 40, 6, 8, '#ffcf72')
    .rect(128, g - 38, 4, 1, INK)
    .rect(128, g - 36, 3, 1, INK);
  p.outline(INK);
  const portholes = [21, 104].map((x): Glow => [x - 3, g - 34, 6, 6]);
  return {
    art: p,
    windows,
    bulbs,
    glows: [...portholes, [103, g - 72, 7, 7], [30, g - 35, 66, 9], [67, 9, 23, 12], [68, 33, 37, 13], [110, 109, 16, 16]],
  };
}
