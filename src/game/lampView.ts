import type Phaser from 'phaser';
import type { Lamp } from '../sim/lamps.ts';
import { ATLAS, DEPTH, PX } from './art.ts';
import type { Lighting } from './lighting.ts';

const PLATES: Record<string, string[]> = {
  L1: ['x....x.', 'x...xx.', 'x....x.', 'x....x.', 'xxx.xxx'],
  L2: ['x...xxx', 'x.....x', 'x...xxx', 'x...x..', 'xxx.xxx'],
  L3: ['x...xxx', 'x.....x', 'x....xx', 'x.....x', 'xxx.xxx'],
  L4: ['x...x.x', 'x...x.x', 'x...xxx', 'x.....x', 'xxx...x'],
};

const WARM = 0xffd693;
const AMBER = 0xffa648;
const RED = 0xff5a4a;

function mix(a: number, b: number, t: number): number {
  const part = (shift: number): number => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t);
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

/** A lamppost, its light and its little sensor box. The light turns amber as the sensor grows suspicious, then red. */
export class LampView {
  private readonly lamp: Lamp;
  private readonly x: number;
  private readonly y: number;
  readonly post: Phaser.GameObjects.Image;
  private readonly panel: Phaser.GameObjects.Graphics;
  private readonly bloom: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, lamp: Lamp) {
    this.lamp = lamp;
    this.x = Math.round(lamp.at.x * PX);
    this.y = Math.round(lamp.at.y * PX);
    const broken = lamp.state === 'broken';
    this.panel = scene.add.graphics().setDepth(DEPTH.standing(this.y) + 0.01);
    this.post = scene.add
      .image(this.x, this.y + 3, ATLAS, broken ? 'lamp_off' : 'lamp_on')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.standing(this.y));
    this.bloom = scene.add
      .image(this.x, this.y - 51, ATLAS, 'glow_small')
      .setDepth(DEPTH.glow)
      .setBlendMode('ADD')
      .setVisible(!broken);
  }

  draw(time: number, light: Lighting): void {
    const pen = this.panel.clear().setAlpha(this.post.alpha);
    const { state, ear } = this.lamp;
    if (state === 'broken') return;
    const flash = state === 'alert' && Math.floor(time * 7) % 2 === 0;
    const color = state === 'alert' ? (flash ? RED : mix(RED, WARM, 0.35)) : mix(WARM, AMBER, Math.min(1, ear.suspicion * 1.4));
    light.glow('glow_lamp', this.x, this.y - 3, color, 0.92 + Math.sin(time * 9 + this.x) * 0.02);
    light.pane(this.x - 9, this.y - 58, 18, 15);
    this.bloom.setTint(color).setAlpha(0.21 * this.post.alpha);
    light.pane(this.x - 6, this.y - 36, 13, 9);

    // Sensor light, and a bar that fills as it makes up its mind.
    const led = state === 'alert' ? RED : ear.suspicion > 0 ? AMBER : 0x6ff0b0;
    const x = this.x - 3,
      y = this.y - 36;
    pen.fillStyle(led, 1);
    for (const [row, pattern] of (PLATES[this.lamp.id] ?? []).entries()) {
      for (let i = 0; i < pattern.length; i++) if (pattern[i] === 'x') pen.fillRect(x + i, y + row, 1, 1);
    }
    const full = state === 'alert' ? 1 : ear.suspicion;
    pen.fillRect(this.x - 6, this.y - 28, Math.max(2, Math.round(13 * full)), 1);
    if (full > 0.02) {
      pen.fillStyle(0x1a1530, 0.94).fillRect(this.x - 12, this.y - 75, 24, 6);
      pen.fillStyle(led, 1).fillRect(this.x - 11, this.y - 74, Math.max(1, Math.round(22 * full)), 4);
    }
  }
}
