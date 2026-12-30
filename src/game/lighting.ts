import Phaser from 'phaser';
import { ATLAS, DEPTH } from './art.ts';

const KEY = 'light-map';

/**
 * A small picture the size of the screen in game pixels starts out the colour of the sky, every light is painted onto
 * it, and then the whole world is multiplied by it. Lights pull the colour towards their own rather than adding to it,
 * because blue plus orange is just white.
 */
export class Lighting {
  private readonly scene: Phaser.Scene;
  private map!: Phaser.Textures.DynamicTexture;
  private sheet!: Phaser.GameObjects.Image;
  private x = 0;
  private y = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Size of the visible area, in game pixels. */
  resize(width: number, height: number): void {
    this.sheet?.destroy();
    if (this.scene.textures.exists(KEY)) this.scene.textures.remove(KEY);
    this.map = this.scene.textures.addDynamicTexture(KEY, Math.ceil(width) + 2, Math.ceil(height) + 2)!;
    this.sheet = this.scene.add.image(0, 0, KEY).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH.light);
  }

  begin(viewX: number, viewY: number, ambient: number): void {
    this.x = Math.floor(viewX);
    this.y = Math.floor(viewY);
    this.sheet.setPosition(this.x, this.y);
    this.map.clear().fill(ambient, 1);
  }

  glow(sprite: 'glow_big' | 'glow_mid' | 'glow_small', x: number, y: number, tint: number, alpha = 1, scale = 1): void {
    const reach = 90 * scale;
    if (x < this.x - reach || x > this.x + this.map.width + reach || y < this.y - reach || y > this.y + this.map.height + reach) return;
    this.map.stamp(ATLAS, sprite, Math.round(x) - this.x, Math.round(y) - this.y, { tint, alpha: Math.min(1, alpha), scale });
  }

  end(): void {
    this.map.render();
  }
}
