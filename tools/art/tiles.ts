import { dice, Pixels } from './pixels.ts';
import { COBBLE, GRASS, GRAVEL, LEAF, SOIL, STONE, TARMAC, WOOD } from './palette.ts';

export const TILE = 16;

const tile = (): Pixels => new Pixels(TILE, TILE);

function speckle(p: Pixels, roll: () => number, count: number, colors: string[]): void {
  for (let i = 0; i < count; i++) p.set(roll() * TILE, roll() * TILE, colors[Math.floor(roll() * colors.length)]!);
}

function cobble(roll: () => number): Pixels {
  // Broad worn setts separated by broken seams. Keep the middle quiet
  // enough to see a moving paw and the outline of a sound ring.
  const p = tile().rect(0, 0, 16, 16, COBBLE.main);
  for (const [x, y] of [
    [0, 0],
    [7, 8],
  ] as const) {
    p.rect(x, y, 1, 7, COBBLE.dark)
      .rect(x + 1, y, 6, 1, COBBLE.light)
      .rect(0, y + 7, 16, 1, COBBLE.dark);
    if (roll() > 0.6) p.rect(x + 1, y + 6, 4, 1, COBBLE.dark);
    if (roll() > 0.5) p.rect(x + 1, y, 2, 1, COBBLE.main);
  }
  return p;
}

function slab(roll: () => number, kerb: 'none' | 'south' | 'north'): Pixels {
  const p = tile().rect(0, 0, TILE, TILE, STONE.main);
  speckle(p, roll, 9, [STONE.dark, STONE.light]);
  p.rect(0, 7, 16, 1, STONE.gap).rect(0, 15, 16, 1, STONE.gap);
  p.rect(0, 0, 16, 1, STONE.light).rect(0, 8, 16, 1, STONE.light);
  p.rect(15, 0, 1, 7, STONE.gap).rect(7, 8, 1, 7, STONE.gap);
  if (roll() > 0.7) p.line(3, 2, 6, 5, STONE.dark).set(7, 5, STONE.dark);
  if (kerb === 'south')
    p.rect(0, 11, 16, 2, STONE.light).rect(0, 13, 16, 2, STONE.dark).rect(0, 15, 16, 1, COBBLE.gap).rect(15, 11, 1, 4, STONE.gap);
  if (kerb === 'north')
    p.rect(0, 0, 16, 1, COBBLE.gap).rect(0, 1, 16, 3, STONE.light).rect(0, 4, 16, 1, STONE.dark).rect(15, 1, 1, 4, STONE.gap);
  return p;
}

function grass(roll: () => number, flowers: boolean): Pixels {
  const p = tile().rect(0, 0, TILE, TILE, GRASS.main);
  speckle(p, roll, 12, [GRASS.dark]);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(roll() * 14) + 1;
    const y = Math.floor(roll() * 12) + 2;
    p.set(x, y, GRASS.light)
      .set(x, y - 1, GRASS.light)
      .set(x + 1, y, GRASS.dark);
  }
  if (flowers) {
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(roll() * 12) + 2;
      const y = Math.floor(roll() * 11) + 2;
      const petal = roll() > 0.5 ? '#f6e3f0' : '#f2c14e';
      p.set(x, y - 1, petal)
        .set(x - 1, y, petal)
        .set(x + 1, y, petal)
        .set(x, y + 1, petal)
        .set(x, y, '#e98a4b');
    }
  }
  return p;
}

function leaves(roll: () => number): Pixels {
  const p = grass(roll, false);
  for (let i = 0; i < 13; i++) {
    const x = Math.floor(roll() * 15);
    const y = Math.floor(roll() * 15);
    const color = [LEAF.a, LEAF.b, LEAF.c, LEAF.d][Math.floor(roll() * 4)]!;
    p.set(x, y, color)
      .set(x + 1, y, color)
      .set(x + 2, y - 1, color)
      .set(x + 1, y - 1, LEAF.c);
    if (roll() > 0.5) p.set(x, y + 1, LEAF.d);
  }
  return p;
}

function soil(roll: () => number): Pixels {
  const p = tile();
  for (let row = 0; row < 4; row++)
    p.rect(0, row * 4, 16, 2, SOIL.main)
      .rect(0, row * 4 + 2, 16, 1, SOIL.dark)
      .rect(0, row * 4 + 3, 16, 1, SOIL.light);
  speckle(p, roll, 8, [SOIL.dark, SOIL.light]);
  for (const x of [3, 11]) {
    if (roll() < 0.25) continue;
    const y = 6 + Math.floor(roll() * 4);
    p.rect(x - 2, y + 1, 6, 2, '#533446')
      .rect(x, y - 2, 1, 4, '#64c06e')
      .line(x, y, x - 3, y - 3, '#48845d')
      .line(x - 1, y - 2, x - 3, y - 4, '#82d965')
      .line(x, y - 1, x + 2, y - 3, '#8ed573')
      .rect(x + 1, y - 3, 3, 2, '#6aaf4c')
      .set(x + 2, y - 3, '#aeef65');
  }
  return p;
}

function gravel(roll: () => number): Pixels {
  const p = tile().rect(0, 0, TILE, TILE, GRAVEL.main);
  speckle(p, roll, 11, [GRAVEL.dark, GRAVEL.light, GRAVEL.deep]);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(roll() * 14);
    const y = Math.floor(roll() * 14);
    p.set(x, y, GRAVEL.light)
      .set(x + 1, y, GRAVEL.light)
      .set(x, y + 1, GRAVEL.deep)
      .set(x + 1, y + 1, GRAVEL.deep);
  }
  return p;
}

function tarmac(roll: () => number): Pixels {
  const p = tile().rect(0, 0, TILE, TILE, TARMAC.main);
  for (const y of [0, 8]) {
    const x = y ? 7 : 0;
    p.rect(0, y, 16, 1, TARMAC.dark)
      .rect(x, y, 1, 8, TARMAC.dark)
      .rect(x + 1, y + 1, 7, 1, TARMAC.light);
    if (roll() > 0.72) p.rect(x + 2, y + 6, 4, 1, TARMAC.dark);
  }
  speckle(p, roll, 5, [TARMAC.dark, TARMAC.light]);
  return p;
}

function planks(roll: () => number, across: boolean): Pixels {
  const p = tile();
  for (let n = 0; n < 4; n++) {
    const tone = roll() > 0.5 ? WOOD.main : WOOD.light;
    for (let a = 0; a < 16; a++) {
      for (let b = 0; b < 4; b++) {
        const color = b === 3 ? WOOD.deep : b === 0 ? WOOD.light : roll() > 0.93 ? WOOD.dark : tone;
        if (across) p.set(a, n * 4 + b, color);
        else p.set(n * 4 + b, a, color);
      }
    }
    if (across) p.set(1, n * 4 + 1, WOOD.deep).set(14, n * 4 + 1, WOOD.deep);
    else p.set(n * 4 + 1, 1, WOOD.deep).set(n * 4 + 1, 14, WOOD.deep);
  }
  return p;
}

/** Tufts that grass grows over its neighbours, so ground types don't meet in a hard line. Bits: 1 north, 2 east, 4 south, 8 west. */
function fringe(roll: () => number, sides: number): Pixels {
  const p = tile();
  for (let i = 0; i < 16; i++) {
    const reach = (): number => 1 + Math.floor(roll() * 3);
    const put = (x: number, y: number, k: number, n: number): void => {
      p.set(x, y, k === n - 1 ? GRASS.dark : GRASS.main);
    };
    if (sides & 1) for (let n = reach(), k = 0; k < n; k++) put(i, k, k, n);
    if (sides & 4) for (let n = reach(), k = 0; k < n; k++) put(i, 15 - k, k, n);
    if (sides & 2) for (let n = reach(), k = 0; k < n; k++) put(15 - k, i, k, n);
    if (sides & 8) for (let n = reach(), k = 0; k < n; k++) put(k, i, k, n);
  }
  return p;
}

/** The ground sheet. Returns the tiles in order, plus which indexes belong to which name. */
export function groundTiles(): { tiles: Pixels[]; index: Record<string, number[]> } {
  const tiles: Pixels[] = [];
  const index: Record<string, number[]> = {};
  const add = (name: string, count: number, draw: (roll: () => number, i: number) => Pixels): void => {
    index[name] = [];
    for (let i = 0; i < count; i++) {
      index[name].push(tiles.length);
      tiles.push(draw(dice(tiles.length * 977 + 13), i));
    }
  };
  add('empty', 1, () => tile());
  add('cobble', 6, cobble);
  add('stone', 4, (r) => slab(r, 'none'));
  add('kerbSouth', 3, (r) => slab(r, 'south'));
  add('kerbNorth', 3, (r) => slab(r, 'north'));
  add('grass', 8, (r, i) => grass(r, i === 7));
  add('leaves', 5, leaves);
  add('soil', 4, soil);
  add('gravel', 5, gravel);
  add('tarmac', 4, tarmac);
  add('planksAcross', 2, (r) => planks(r, true));
  add('planksAlong', 2, (r) => planks(r, false));
  add('fringe', 16, (r, i) => fringe(r, i));
  return { tiles, index };
}
