import Phaser from 'phaser';
import type { Vec } from '../sim/types.ts';
import { ATLAS, DEPTH, PX } from './art.ts';

const KEY = 'light-map';

/**
 * Night. A small picture the size of the screen in game pixels starts out moonlit blue, every light is painted onto it,
 * and then the whole street is multiplied by it. Drawing it at game resolution keeps the light as chunky as the art.
 * Lights pull the colour towards their own rather than adding to it, because blue plus orange is just white.
 */
export class Lighting {
  private readonly scene: Phaser.Scene;
  private readonly cones: Phaser.GameObjects.Graphics;
  private map!: Phaser.Textures.DynamicTexture;
  private sheet!: Phaser.GameObjects.Image;
  private x = 0;
  private y = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.cones = scene.make.graphics({}, false);
  }

  /** Size of the visible area, in game pixels. */
  resize(width: number, height: number): void {
    this.sheet?.destroy();
    if (this.scene.textures.exists(KEY)) this.scene.textures.remove(KEY);
    this.map = this.scene.textures.addDynamicTexture(KEY, Math.ceil(width) + 2, Math.ceil(height) + 2)!;
    this.sheet = this.scene.add.image(0, 0, KEY).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH.light);
  }

  begin(viewX: number, viewY: number, moonlight: number): void {
    this.x = Math.floor(viewX);
    this.y = Math.floor(viewY);
    this.sheet.setPosition(this.x, this.y);
    // Move the beams, not the texture's camera: in Phaser 4.3 a scrolled camera shifts stamps as well.
    this.cones.clear().setPosition(-this.x, -this.y);
    this.map.clear().fill(moonlight, 1);
  }

  glow(sprite: string, x: number, y: number, tint: number, alpha = 1, scale = 1): void {
    const reach = 90 * scale;
    if (x < this.x - reach || x > this.x + this.map.width + reach || y < this.y - reach || y > this.y + this.map.height + reach) return;
    this.map.stamp(ATLAS, sprite, Math.round(x) - this.x, Math.round(y) - this.y, { tint, alpha, scale });
  }

  /** Lights a rectangle fully, so what's painted there shows in its own colours. Used for windows and screens. */
  pane(x: number, y: number, w: number, h: number, tint = 0xffffff, alpha = 1): void {
    if (x > this.x + this.map.width || x + w < this.x || y > this.y + this.map.height || y + h < this.y) return;
    this.map.stamp(ATLAS, 'dot', x - this.x, y - this.y, { tint, alpha, originX: 0, originY: 0, scaleX: w, scaleY: h });
  }

  /** A torch beam. `shape` starts at the torch and runs around the edge of what it can reach, in tiles. */
  beam(shape: Vec[], tint: number): void {
    const from = shape[0]!;
    // Three layers, each shorter than the last, so the beam is brightest near the torch.
    for (const [share, strength] of [[1, 0.42], [0.74, 0.34], [0.44, 0.4]] as const) {
      this.cones.fillStyle(tint, strength);
      this.cones.beginPath();
      this.cones.moveTo(from.x * PX, from.y * PX);
      for (const p of shape.slice(1)) this.cones.lineTo((from.x + (p.x - from.x) * share) * PX, (from.y + (p.y - from.y) * share) * PX);
      this.cones.closePath();
      this.cones.fillPath();
    }
  }

  end(): void {
    this.map.draw(this.cones).render();
  }
}
