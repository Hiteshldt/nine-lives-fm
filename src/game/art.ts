import type Phaser from 'phaser';

/** Pixels per tile. */
export const PX = 16;
export const ATLAS = 'atlas';

/** Extra facts about the art that the art script knows and the game needs. */
export interface Layout {
  ground: Record<string, number[]>;
  windows: Record<string, { x: number; y: number; sprite: string }[]>;
  glows: Record<string, [number, number, number, number][]>;
  bulbs: [number, number][];
}

export function loadArt(scene: Phaser.Scene): void {
  scene.load.setPath('art/');
  scene.load.atlas(ATLAS, 'atlas.png', 'atlas.json');
  scene.load.image('street', 'street.png');
  scene.load.image('ground', 'ground.png');
  scene.load.json('layout', 'layout.json');
}

/** Draw order, back to front. Standing things sort by where their feet are. */
export const DEPTH = {
  ground: 0,
  fringe: 1,
  flat: 2,
  shadow: 3,
  standing: (footY: number): number => 10 + footY,
  light: 5000,
  glow: 5001,
  // The whole town shares one depth axis. An airborne cat clears low scenery.
  cast: (footY: number): number => 10 + footY + 0.1,
  effects: 5002,
  bubbles: 5003,
};
