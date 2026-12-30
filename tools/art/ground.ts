import { Ground } from '../../src/sim/terrain.ts';
import type { RealmDef, RealmId } from '../../src/sim/types.ts';
import { CLIFF } from '../../src/shared/spriteSize.ts';
import { mix } from './ink.ts';
import { dice, Pixels } from './pixels.ts';

const PX = 16;

/** Smooth random hills, for making things look less like a grid. */
export function hills(seed: number): (x: number, y: number) => number {
  const at = (x: number, y: number): number => {
    let h = Math.imul(x + seed * 131, 374761393) ^ Math.imul(y + seed * 17, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - ix, y - iy].map((t) => t * t * (3 - 2 * t)) as [number, number];
    const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
    return top * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
  };
}

interface Look {
  /** From dark to light. */
  grass: string[];
  stone: string[];
  path: string[];
  mosaic: string[];
  bridge: string[];
  accent: string;
  accent2: string;
  cliff: string[];
  rim: string;
  tuft: [string, string];
  flowers: string[];
}

const LOOKS: Record<RealmId, Look> = {
  ruins: {
    grass: ['#5f7a3d', '#6d8843', '#7d964a', '#8fa553'], stone: ['#b79d78', '#c9b08a', '#d9c39c', '#e6d3ae'], path: ['#a9855a', '#b99567', '#c7a476', '#d4b387'],
    mosaic: ['#c4ab86', '#d6c09a', '#e6d4ae', '#f0e2c0'], bridge: ['#7a5638', '#94693f', '#ab7f4d', '#c39a62'], accent: '#b8503a', accent2: '#2f7f8c',
    cliff: ['#6d4d3c', '#8a6448', '#a67d58', '#c0986c'], rim: '#b9c767', tuft: ['#a9bb5c', '#4f6a38'], flowers: ['#f4e3c4', '#e8794e', '#f2c14e', '#c97bb0'],
  },
  garden: {
    grass: ['#357a4e', '#429158', '#57a862', '#74c072'], stone: ['#c0a8ac', '#d2bdbf', '#e2d1d0', '#f2e6e2'], path: ['#c98f8a', '#d9a59c', '#e6bbae', '#f2d2c2'],
    mosaic: ['#d0b4bc', '#e0c8cc', '#eedcdc', '#fbeeea'], bridge: ['#7a4a50', '#985f5c', '#b67a6c', '#d49a82'], accent: '#d84a86', accent2: '#3f9a8c',
    cliff: ['#4a3a4e', '#6a5262', '#8a6c76', '#b08e8c'], rim: '#a8e07a', tuft: ['#9adf7c', '#2c6a46'], flowers: ['#ffffff', '#ff8ab8', '#ffd766', '#c88af0', '#ff8ab8'],
  },
  forge: {
    grass: ['#3a2430', '#482c36', '#58363c', '#6c4444'], stone: ['#4a3a4c', '#5a485a', '#6c5868', '#826c78'], path: ['#5a3c3c', '#6c4a44', '#80584e', '#946a5a'],
    mosaic: ['#4c3844', '#5e4650', '#72565c', '#88686a'], bridge: ['#5a4238', '#7c5a44', '#a07650', '#c8975c'], accent: '#ff8a3c', accent2: '#c8843c',
    cliff: ['#1c1018', '#2c1922', '#40242c', '#583238'], rim: '#a05a48', tuft: ['#8a4a40', '#2c1a22'], flowers: ['#ff7a2c', '#ffd04a', '#ff5a3c', '#ff7a2c'],
  },
  below: {
    grass: ['#33264f', '#3d2e5c', '#48376a', '#544179'], stone: ['#453c63', '#524872', '#605583', '#6f6394'], path: ['#5a4a6e', '#68567c', '#77648b', '#86739a'],
    mosaic: ['#3a3158', '#483d69', '#574a7a', '#675a8c'], bridge: ['#8a7f92', '#a59aa8', '#c0b5bd', '#d8cfd0'], accent: '#38c7b4', accent2: '#e0594a',
    cliff: ['#1c1433', '#291e47', '#37295a', '#48376d'], rim: '#7f5fb0', tuft: ['#7b5bb0', '#2a1f45'], flowers: ['#4fe0c4', '#9d7be8', '#e08adf', '#4fe0c4'],
  },
  above: {
    grass: ['#6fae9c', '#82c0aa', '#97d0b7', '#aee0c6'], stone: ['#b4acd6', '#c5bee4', '#d6d0f0', '#e6e2fa'], path: ['#c4b8dc', '#d3c8e8', '#e1d8f2', '#efe8fa'],
    mosaic: ['#cfc5ea', '#ded6f4', '#ebe5fb', '#f7f3ff'], bridge: ['#c79a45', '#ddb254', '#efc969', '#fbe08a'], accent: '#e0ab3e', accent2: '#5b7fd6',
    cliff: ['#7a6bb0', '#9284c4', '#ab9fd8', '#c6bcea'], rim: '#ffffff', tuft: ['#c8f0d8', '#5f9c8c'], flowers: ['#ffffff', '#ffd36b', '#f6a5c8', '#a5c4ff'],
  },
};

/** Paints a whole realm's floor as one picture, so no two steps look the same. */
export function paintGround(realm: RealmDef): Pixels {
  const look = LOOKS[realm.id];
  const w = realm.width * PX;
  const h = realm.height * PX;
  const p = new Pixels(w, h);
  const wobX = hills(3), wobY = hills(9), broad = hills(21), fine = hills(33);
  const roll = dice(realm.chapter * 77 + 5);
  const cell = (x: number, y: number): number => {
    const cx = Math.floor(x / PX), cy = Math.floor(y / PX);
    return cx < 0 || cy < 0 || cx >= realm.width || cy >= realm.height ? 0 : realm.cells[cy * realm.width + cx]!;
  };
  const kind = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) kind[y * w + x] = cell(x + (wobX(x / 9, y / 9) - 0.5) * 11, y + (wobY(x / 9, y / 9) - 0.5) * 11);
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : kind[y * w + x]!);
  // How far each pixel is from a drop, up to 12.
  const edge = new Uint8Array(w * h).fill(12);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < w * h; j++) {
      const k = pass === 0 ? j : w * h - 1 - j, x = k % w, back = pass === 0 ? 1 : -1;
      if (kind[k] === Ground.none) { edge[k] = 0; continue; }
      const side = x - back >= 0 && x - back < w ? edge[k - back]! : 12, up = k - back * w >= 0 && k - back * w < w * h ? edge[k - back * w]! : 12;
      edge[k] = Math.min(edge[k]!, side + 1, up + 1);
    }
  }
  const { x: ax, y: ay, rx, ry } = realm.boss.arena;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const shade = (ramp: string[], v: number, x: number, y: number): string => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length + (BAYER[(y % 4) * 4 + (x % 4)]! / 16 - 0.5) * 0.55)))]!;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = at(x, y);
      if (k === Ground.none) continue;
      const v = broad(x / 46, y / 46) * 0.62 + fine(x / 7, y / 7) * 0.38;
      let color: string;
      if (k === Ground.grass) color = shade(look.grass, v, x, y);
      else if (k === Ground.path) {
        color = shade(look.path, v, x, y);
        if (fine(x / 3, y / 3) > 0.8) color = look.path[0]!;
      } else if (k === Ground.bridge) {
        const plank = Math.floor((x + y * 0.35) / 9);
        const edge = (x + Math.floor(y * 0.35)) % 9;
        color = edge === 0 ? look.cliff[0]! : edge === 1 ? look.bridge[3]! : look.bridge[1 + (Math.imul(plank, 7) & 1)]!;
        if (fine(x / 2, y / 9) > 0.8) color = look.bridge[0]!;
      } else {
        // Paving: rows of slabs of uneven width, some of them cracked.
        const row = Math.floor(y / 14);
        const off = (Math.imul(row, 37) % 23) + 100;
        const slab = Math.floor((x + off) / 24);
        const sx = (x + off) % 24, sy = y % 14;
        const tone = ((Math.imul(slab * 31 + row * 17, 2654435761) >>> 0) / 4294967296) * 0.5 + v * 0.5;
        const ramp = k === Ground.mosaic ? look.mosaic : look.stone;
        color = shade(ramp, tone, x, y);
        if (sx === 0 || sy === 0) color = mix(ramp[0]!, look.cliff[1]!, 0.45);
        else if (sx === 1 || sy === 1) color = ramp[3]!;
        if (tone > 0.62 && Math.abs(sx - 6 - sy * 0.8 - Math.sin(sy) * 2) < 0.7) color = mix(ramp[0]!, look.cliff[1]!, 0.25);
        if (k === Ground.stone && broad(x / 20 + 50, y / 20) > 0.72 && fine(x / 4, y / 4) > 0.45) color = shade(look.grass, v, x, y);
      }
      // The boss ring: bands, a running key pattern, and spokes.
      const ex = (x / PX - ax) / rx, ey = (y / PX - ay) / ry;
      const d = Math.hypot(ex, ey);
      if (k === Ground.mosaic && d < 0.75) {
        const a = Math.atan2(ey, ex);
        const beat = Math.floor((a / (Math.PI * 2)) * 72);
        if (d > 0.6 && d < 0.625) color = look.accent;
        else if (d > 0.5 && d < 0.515) color = look.accent;
        else if (d > 0.515 && d < 0.6) {
          const band = (d - 0.515) / 0.085;
          const key = beat % 4 === 0 || (beat % 4 === 1 && band > 0.72) || (beat % 4 === 2 && (band > 0.72 || (band > 0.3 && band < 0.55))) || (beat % 4 === 3 && band < 0.28);
          if (key) color = look.accent2;
        } else if (d < 0.2 && d > 0.17) color = look.accent;
        else if (d < 0.17 && Math.cos(a * 8) > 0.2 + d * 3) color = look.accent;
        else if (d > 0.22 && d < 0.47 && Math.abs(Math.sin(a * 6)) < 0.05 / d) color = mix(color, look.accent2, 0.65);
      }
      // Sun and shade in big soft patches, a warmer tone here and there, and darker towards the edges.
      const patch = broad(x / 90 + 7, y / 90) - 0.5, near = edge[y * w + x]!;
      const dim = near < 9 ? 0.2 * (1 - near / 9) : 0;
      color = mix(color, patch > 0 ? look.rim : look.cliff[1]!, Math.abs(patch) * 0.34);
      if (dim > 0) color = mix(color, look.cliff[0]!, Math.floor(dim * 12) / 12);
      p.set(x, y, color);
    }
  }

  // Edges: a bright lip, then rock falling away underneath.
  for (let x = 0; x < w; x++) {
    for (let y = 1; y < h; y++) {
      if (at(x, y - 1) === Ground.none || at(x, y) !== Ground.none) continue;
      const drop = CLIFF + Math.floor(broad(x / 14, 5) * 12);
      const wood = at(x, y - 1) === Ground.bridge;
      for (let k = 0; k < (wood ? 7 : drop) && at(x, y + k) === Ground.none && y + k < h; k++) {
        const strata = fine(x / 6, (y + k) / 3 + x / 60);
        const v = Math.max(0, 0.95 - k / drop) * 0.75 + strata * 0.3;
        const crack = Math.abs(((x + Math.floor(fine(x / 30, k / 8) * 8)) % 19) - 9) < 0.6 && k > 4;
        const ledge = (k + Math.floor(broad(x / 22, 9) * 9)) % 15;
        let c = wood ? look.bridge[k < 2 ? 0 : 1]! : crack ? look.cliff[0]! : shade(look.cliff, v, x, y + k);
        if (!wood && k > 5 && ledge === 0) c = mix(c, look.cliff[3]!, 0.6);
        if (!wood && k > 5 && ledge === 1) c = mix(c, look.cliff[0]!, 0.6);
        // Things that hang over the side: roots, ivy, or molten drips.
        const hang = broad(x / 5 + 40, 3) > 0.62 ? 6 + fine(x / 2, 8) * 22 : 0;
        if (!wood && k < hang && at(x, y - 1) !== Ground.mosaic) c = (x + k) % 3 === 0 ? look.tuft[0] : (x + k) % 3 === 1 ? look.grass[2]! : look.tuft[1];
        p.set(x, y + k, c);
      }
      if (!wood) p.set(x, y - 1, look.rim).set(x, y - 2, mix(look.rim, look.grass[3]!, 0.5));
    }
    for (let y = 0; y < h - 1; y++) if (at(x, y) === Ground.none && at(x, y + 1) !== Ground.none && at(x, y + 1) !== Ground.bridge) p.set(x, y + 1, look.rim);
  }
  // Grass grows over the edges of paving, and little things grow in the grass.
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const k = at(x, y);
      const n = roll();
      if (k !== Ground.grass) {
        if (k === Ground.none || k === Ground.bridge) continue;
        // Loose stones, moss in the cracks, fallen petals, a glow from below.
        if (n < 0.0016) p.set(x, y, look.cliff[2]!).set(x + 1, y, look.cliff[3]!).set(x, y + 1, look.cliff[0]!).set(x + 1, y + 1, look.cliff[1]!);
        else if (n < 0.0036 && broad(x / 24 + 3, y / 24) > 0.52) p.set(x, y, look.tuft[0]).set(x + 1, y, look.grass[2]!).set(x, y + 1, look.tuft[1]);
        else if (n < 0.0046 && realm.id !== 'ruins' && realm.id !== 'below') p.set(x, y, look.flowers[Math.floor(roll() * look.flowers.length)]!).set(x + 1, y, look.flowers[0]!);
        continue;
      }
      if (n < 0.018) p.set(x, y, look.tuft[0]).set(x, y - 1, look.tuft[0]).set(x + 1, y, look.tuft[1]).set(x - 1, y - 1, look.tuft[0]);
      else if (n < 0.0212 && broad(x / 30 + 9, y / 30) > 0.45) {
        const c = look.flowers[Math.floor(roll() * look.flowers.length)]!;
        p.set(x, y - 1, c).set(x - 1, y, c).set(x + 1, y, c).set(x, y + 1, c).set(x, y, '#fff3c4');
      }
      if (at(x, y + 1) !== Ground.grass && at(x, y + 1) !== Ground.none && n > 0.45) p.set(x, y + 1, look.grass[1]!).set(x, y + 2, look.tuft[1]);
    }
  }
  return p;
}
