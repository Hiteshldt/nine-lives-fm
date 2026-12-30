import Phaser from 'phaser';
import type { Grid } from '../sim/grid.ts';
import { audibleRadius, soundOutline } from '../sim/noise.ts';
import { clamp, TAU } from '../sim/geometry.ts';
import { LAMP } from '../sim/tuning.ts';
import type { Heard, Surface, Vec } from '../sim/types.ts';
import { ATLAS, DEPTH, PX } from './art.ts';

interface Ring {
  x: number;
  y: number;
  /** How far the sound carries on each ray, in pixels. */
  reach: number[];
  furthest: number;
  age: number;
  life: number;
  color: number;
}

interface Bit {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  frames: string[];
  sway: number;
  fade: boolean;
}

const DUST: Record<Surface, number> = {
  grass: 0x77b06c, soil: 0x956c5a, stone: 0xa8adca, tarmac: 0x686d8d, cobble: 0x8a8eb0, planks: 0xcfa478, gravel: 0xb8b2c5, leaves: 0xd08544,
};

/** Everything that appears for a moment and goes away. */
export class Effects {
  readonly pen: Phaser.GameObjects.Graphics;
  private readonly scene: Phaser.Scene;
  private rings: Ring[] = [];
  private bits: Bit[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.pen = scene.add.graphics().setDepth(DEPTH.effects);
  }

  clear(): void {
    for (const bit of this.bits) bit.image.destroy();
    this.bits = [];
    this.rings = [];
  }

  /** A ring that spreads exactly as far as a lamppost could hear it, dented by whatever is in the way. */
  ring(grid: Grid, heard: Heard): void {
    const threshold = LAMP.ear.threshold;
    const furthest = audibleRadius(heard.db, threshold) * PX;
    if (furthest < 8) return;
    const rays = clamp(Math.ceil((furthest * TAU) / 7), 20, 240);
    this.rings.push({
      x: heard.at.x * PX,
      y: heard.at.y * PX,
      reach: soundOutline(grid, heard.at, heard.db, threshold, rays).map((r) => r * PX),
      furthest,
      age: 0,
      life: 0.35 + furthest / 420,
      color: furthest > 200 ? 0xff9468 : furthest > 60 ? 0xffcf7a : 0xa9c8ff,
    });
  }

  bit(sprite: string | string[], x: number, y: number, o: Partial<{ vx: number; vy: number; gravity: number; life: number; tint: number; sway: number; depth: number; alpha: number; fade: boolean }> = {}): void {
    const frames = Array.isArray(sprite) ? sprite : [sprite];
    const image = this.scene.add.image(x, y, ATLAS, frames[0]!).setDepth(o.depth ?? DEPTH.standing(y)).setAlpha(o.alpha ?? 1);
    if (o.tint !== undefined) image.setTint(o.tint);
    this.bits.push({ image, frames, vx: o.vx ?? 0, vy: o.vy ?? 0, gravity: o.gravity ?? 0, age: 0, life: o.life ?? 0.4, sway: o.sway ?? 0, fade: o.fade ?? true });
  }

  dust(at: Vec, surface: Surface, count: number, speed = 16): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.5 + Math.random());
      if (surface === 'leaves') this.bit('leaf', at.x * PX, at.y * PX - 2, { vx: Math.cos(a) * v * 1.4, vy: -18 - Math.random() * 22, gravity: 90, life: 0.6 });
      else this.bit(['puff_1', 'puff_2'], at.x * PX, at.y * PX - 1, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 6, life: 0.35, tint: DUST[surface], alpha: 0.8 });
    }
  }

  shards(at: Vec, tints: number[]): void {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU;
      const v = 24 + Math.random() * 50;
      this.bit('puff_2', at.x * PX, at.y * PX - 6, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 60, gravity: 240, life: 0.6 + Math.random() * 0.3, tint: tints[i % tints.length]!, fade: false });
    }
  }

  notes(x: number, y: number, tint: number): void {
    this.bit('note', x, y, { vx: 5 + Math.random() * 8, vy: -14 - Math.random() * 8, life: 1.5, sway: 10, tint, depth: DEPTH.effects });
  }

  draw(dt: number): void {
    this.pen.clear();
    for (const ring of this.rings) {
      ring.age += dt;
      const t = ring.age / ring.life;
      if (t >= 1) continue;
      const front = ring.furthest * (1 - (1 - t) ** 2.2);
      const size = ring.furthest > 60 ? 2 : 1;
      // Keep the dots about the same distance apart while the ring is still small.
      const skip = Math.max(1, Math.round(6 / ((TAU * front) / ring.reach.length)));
      ring.reach.forEach((limit, i) => {
        if (i % skip !== 0) return;
        const angle = (i / ring.reach.length) * TAU;
        const r = Math.min(front, limit);
        // Dots that have hit something stay behind, faintly, so you can see what blocked the sound.
        this.pen.fillStyle(ring.color, (1 - t) * (r < front ? 0.45 : 0.95));
        this.pen.fillRect(Math.round(ring.x + Math.cos(angle) * r), Math.round(ring.y + Math.sin(angle) * r), size, size);
      });
    }
    this.rings = this.rings.filter((r) => r.age < r.life);

    for (const bit of this.bits) {
      bit.age += dt;
      const t = Math.min(1, bit.age / bit.life);
      bit.vy += bit.gravity * dt;
      bit.image.x += (bit.vx + Math.sin(bit.age * 4) * bit.sway) * dt;
      bit.image.y += bit.vy * dt;
      bit.image.setFrame(bit.frames[Math.min(bit.frames.length - 1, Math.floor(t * bit.frames.length))]!);
      if (bit.fade) bit.image.setAlpha(t < 0.6 ? 1 : (1 - t) / 0.4);
      if (t >= 1) bit.image.destroy();
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
  }
}
