import type Phaser from 'phaser';
import type { RealmId } from '../sim/types.ts';

/** Pixels per tile. */
export const PX = 16;
export const ATLAS = 'atlas';

export function loadArt(scene: Phaser.Scene): void {
  scene.load.setPath('art/');
  scene.load.atlas(ATLAS, 'atlas.png', 'atlas.json');
  loadRealm(scene, 'ruins');
}

export function loadRealm(scene: Phaser.Scene, id: RealmId): void {
  scene.load.setPath('art/');
  for (const name of [id, `${id}_deep`, `${id}_foam`]) if (!scene.textures.exists(name)) scene.load.image(name, `${name}.png`);
}

/** Draw order, back to front. Standing things sort by where their feet are. */
export const DEPTH = {
  deep: -3,
  foam: -2,
  ground: 0,
  shadow: 2,
  floor: 3,
  standing: (footY: number): number => 10 + footY,
  light: 5000,
  rays: 5001,
  effects: 5002,
};

/** The mood of each realm: how dark it is, what colour things glow, and what drifts about in the air. */
export interface Mood {
  ambient: number;
  fog: number;
  lamp: number;
  hero: number;
  rays: number | null;
  drift: { sprite: string; tints: number[]; vx: number; vy: number; count: number };
}

export const MOODS: Record<RealmId, Mood> = {
  ruins: { ambient: 0xf0c8a4, fog: 0x8a6a8c, lamp: 0xffe2a8, hero: 0xfff0d8, rays: 0xffc070, drift: { sprite: 'leaf', tints: [0xc9d07a, 0xf2c14e, 0xe8a06a], vx: 16, vy: 9, count: 16 } },
  below: { ambient: 0x7a6ab8, fog: 0x3a2c66, lamp: 0xffc48a, hero: 0xe6dcff, rays: null, drift: { sprite: 'puff_3', tints: [0xff8a3c, 0xffc45c, 0x4fe0c4], vx: 4, vy: -18, count: 26 } },
  above: { ambient: 0xcabff2, fog: 0x8c84cc, lamp: 0xffeab0, hero: 0xffffff, rays: 0xfff0c0, drift: { sprite: 'star', tints: [0xffffff, 0xffe9a0, 0xf6c0e0], vx: -7, vy: -4, count: 18 } },
};
