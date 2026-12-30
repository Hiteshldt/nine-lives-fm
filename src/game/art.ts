import type Phaser from 'phaser';
import type { RealmId } from '../sim/types.ts';
import type { Grade } from './lens.ts';

/** Pixels per tile. */
export const PX = 16;
export const ATLAS = 'atlas';

export const VFX = 'vfx';

export function loadArt(scene: Phaser.Scene): void {
  scene.load.setPath('art/');
  scene.load.atlas(ATLAS, 'atlas.png', 'atlas.json');
  scene.load.setPath('vfx/');
  scene.load.atlas(VFX, 'vfx.png', 'vfx.json');
  loadRealm(scene, 'ruins');
}

/** Places where the water is clear enough to see yourself in. */
const SHINY: RealmId[] = ['ruins', 'garden'];

export function loadRealm(scene: Phaser.Scene, id: RealmId): void {
  scene.load.setPath('art/');
  if (!scene.textures.exists(id)) scene.load.image(id, `${id}.png`);
  if (SHINY.includes(id) && !scene.textures.exists(`${id}-mirror`)) scene.load.image(`${id}-mirror`, `${id}_mirror.png`);
}

/** Draw order, back to front. Standing things sort by where their feet are. */
export const DEPTH = {
  deep: -3,
  ground: 0,
  shadow: 2,
  floor: 3,
  standing: (footY: number): number => 10 + footY,
  light: 5000,
  rays: 5001,
  effects: 5002,
};

interface Drift {
  sprite: string;
  tints: number[];
  vx: number;
  vy: number;
  count: number;
  size?: number;
  add?: boolean;
}

/** The mood of each realm: how dark it is, what colour things glow, what's in the air, and how the picture is graded. */
export interface Mood {
  ambient: number;
  fog: number;
  hero: number;
  /** Which way shadows fall, and how long they are. Null where there's no sun. */
  sun: { angle: number; length: number; alpha: number } | null;
  sky: { ray: { color: number; power: number }; cloud: number; mist: { color: number; power: number } };
  drift: Drift[];
  /** Tufts per tile of grass, and per tile of paving. */
  grass: [number, number];
  grade: Grade;
}

export const MOODS: Record<RealmId, Mood> = {
  ruins: {
    ambient: 0xffe2c0, fog: 0x9a7a94, hero: 0xfff4e0, sun: { angle: 1.05, length: 0.62, alpha: 0.24 },
    sky: { ray: { color: 0xffc46a, power: 0.17 }, cloud: 0.26, mist: { color: 0xffe0b0, power: 0 } },
    drift: [{ sprite: 'leaf', tints: [0xd9dc7a, 0xf2c14e, 0xe8a06a], vx: 26, vy: 13, count: 20 }, { sprite: 'dot', tints: [0xfff2c0], vx: 6, vy: -4, count: 26, size: 1, add: true }],
    grass: [1.15, 0.05], grade: { shade: [0.84, 0.9, 1.12], light: [1.07, 1.02, 0.94], color: 1.14, edge: 0.42, haze: 0, bloom: 0.5 },
  },
  garden: {
    ambient: 0xffdce4, fog: 0x94789c, hero: 0xfff0f4, sun: { angle: 1.18, length: 0.72, alpha: 0.24 },
    sky: { ray: { color: 0xffa0b8, power: 0.13 }, cloud: 0.2, mist: { color: 0xffc4d8, power: 0.12 } },
    drift: [{ sprite: 'leaf', tints: [0xffb0cc, 0xffd6e4, 0xff8ab4, 0xffffff], vx: 30, vy: 17, count: 54 }, { sprite: 'dot', tints: [0xffffff, 0xfff0a0], vx: 4, vy: -5, count: 20, size: 1, add: true }],
    grass: [1.3, 0.07], grade: { shade: [0.92, 0.86, 1.14], light: [1.08, 1, 0.98], color: 1.16, edge: 0.42, haze: 0, bloom: 0.55 },
  },
  below: {
    ambient: 0x9080b4, fog: 0x40325e, hero: 0xe6dcff, sun: null,
    sky: { ray: { color: 0x5affd8, power: 0.05 }, cloud: 0.1, mist: { color: 0x5a4aa8, power: 0.34 } },
    drift: [{ sprite: 'puff_3', tints: [0x4fe0c4, 0x9affea, 0x9d7be8], vx: 5, vy: -15, count: 34, add: true }, { sprite: 'dot', tints: [0xc8b0ff], vx: 3, vy: -7, count: 30, size: 1, add: true }],
    grass: [1, 0.04], grade: { shade: [0.92, 0.86, 1.14], light: [1.04, 1.04, 1.02], color: 1.16, edge: 0.62, haze: 0, bloom: 1 },
  },
  forge: {
    ambient: 0xc08c8a, fog: 0x5e3842, hero: 0xffe4c8, sun: null,
    sky: { ray: { color: 0xff7a2c, power: 0.13 }, cloud: 0.12, mist: { color: 0x7a3a2c, power: 0.3 } },
    drift: [{ sprite: 'puff_3', tints: [0xff7a2c, 0xffd04a, 0xff5a3c], vx: 9, vy: -34, count: 50, add: true }, { sprite: 'dot', tints: [0x8a7a80, 0x5a4a54], vx: 12, vy: 10, count: 30, size: 2 }],
    grass: [0.8, 0.04], grade: { shade: [1.02, 0.82, 0.98], light: [1.1, 1, 0.88], color: 1.2, edge: 0.58, haze: 1.2, bloom: 0.9 },
  },
  above: {
    ambient: 0xe6dcfc, fog: 0x8c84cc, hero: 0xffffff, sun: { angle: 1.1, length: 0.6, alpha: 0.18 },
    sky: { ray: { color: 0xffe6a0, power: 0.17 }, cloud: 0.1, mist: { color: 0xffffff, power: 0.2 } },
    drift: [{ sprite: 'star', tints: [0xffffff, 0xffe9a0, 0xf6c0e0], vx: -9, vy: -5, count: 26, add: true }, { sprite: 'leaf', tints: [0xffffff, 0xf4f0ff], vx: -13, vy: 8, count: 16 }],
    grass: [1.05, 0.05], grade: { shade: [0.88, 0.88, 1.16], light: [1.03, 1, 0.98], color: 1.12, edge: 0.36, haze: 0, bloom: 0.36 },
  },
};
