import Phaser from 'phaser';
import { TAU } from '../sim/geometry.ts';
import type { Vec } from '../sim/types.ts';
import { ATLAS, DEPTH, PX, VFX } from './art.ts';

interface Bit {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  frames: string[];
  spin: number;
  fade: boolean;
}

interface Slash {
  at: Vec;
  angle: number;
  reach: number;
  arc: number;
  age: number;
  life: number;
  colors: [number, number, number];
  way: 1 | -1;
}

interface Number3 {
  x: number;
  y: number;
  vx: number;
  text: string;
  color: number;
  size: number;
  age: number;
}

interface Bolt {
  points: Vec[];
  age: number;
  life: number;
  color: number;
}

/** Frames in each borrowed effect. See tools/art/vfx.ts. */
const SHOWS = { ring: 8, spark: 9, lash: 10, nova: 12, stars: 13, ice: 12, cross: 10, ember: 10, whirl: 10, flame: 12, petal: 10, wisp: 10, blast: 12, burst: 10, puff: 8 };
export type ShowName = keyof typeof SHOWS;

interface Show {
  image: Phaser.GameObjects.Image;
  name: ShowName;
  age: number;
  life: number;
}

/** A bead of light that flies to whoever earned it. */
interface Orb {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  age: number;
}

interface Ghost {
  image: Phaser.GameObjects.Image;
  age: number;
  life: number;
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  color: number;
}

const DIGITS: Record<string, string> = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
  '+': '000010111010000', '-': '000000111000000', '!': '010010010000010',
};

/** Everything that appears for a moment and goes away. Drawn in whole game pixels so it matches the art. */
export class Fx {
  /** Above the light, for things that glow. */
  readonly pen: Phaser.GameObjects.Graphics;
  /** On the ground, under everybody's feet. */
  readonly floor: Phaser.GameObjects.Graphics;
  private readonly scene: Phaser.Scene;
  private bits: Bit[] = [];
  private slashes: Slash[] = [];
  private numbers: Number3[] = [];
  private bolts: Bolt[] = [];
  private ripples: Ripple[] = [];
  private shows: Show[] = [];
  private orbs: Orb[] = [];
  private ghosts: Ghost[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.pen = scene.add.graphics().setDepth(DEPTH.effects);
    this.floor = scene.add.graphics().setDepth(DEPTH.floor);
  }

  bit(sprite: string | string[], x: number, y: number, o: Partial<{ vx: number; vy: number; gravity: number; life: number; tint: number; spin: number; depth: number; alpha: number; scale: number; fade: boolean; add: boolean; angle: number }> = {}): void {
    if (this.bits.length > 420) return;
    const frames = Array.isArray(sprite) ? sprite : [sprite];
    const image = this.scene.add.image(x, y, ATLAS, frames[0]!).setDepth(o.depth ?? DEPTH.effects).setAlpha(o.alpha ?? 1).setScale(o.scale ?? 1);
    if (o.tint !== undefined) image.setTint(o.tint);
    if (o.angle !== undefined) image.setRotation(o.angle);
    if (o.add) image.setBlendMode(Phaser.BlendModes.ADD);
    this.bits.push({ image, frames, vx: o.vx ?? 0, vy: o.vy ?? 0, gravity: o.gravity ?? 0, age: 0, life: o.life ?? 0.4, spin: o.spin ?? 0, fade: o.fade ?? true });
  }

  burst(at: Vec, count: number, tints: number[], o: Partial<{ speed: number; gravity: number; life: number; lift: number; sprite: string | string[]; up: number; add: boolean; angle: number; spread: number }> = {}): void {
    for (let i = 0; i < count; i++) {
      const a = o.angle === undefined ? Math.random() * TAU : o.angle + (Math.random() - 0.5) * (o.spread ?? 1.4);
      const v = (o.speed ?? 60) * (0.35 + Math.random());
      this.bit(o.sprite ?? ['puff_2', 'puff_3'], at.x * PX, at.y * PX - (o.lift ?? 6), { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (o.up ?? 20), gravity: o.gravity ?? 120, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.7), tint: tints[i % tints.length]!, spin: (Math.random() - 0.5) * 12, ...(o.add ? { add: true } : {}) });
    }
  }

  /** Plays one of the borrowed animations once. */
  show(name: ShowName, at: Vec, o: Partial<{ life: number; scale: number; tint: number; add: boolean; lift: number; angle: number; depth: number; flip: boolean; alpha: number }> = {}): void {
    if (this.shows.length > 40) return;
    const image = this.scene.add.image(at.x * PX, at.y * PX - (o.lift ?? 8), VFX, `fx_${name}_0`).setDepth(o.depth ?? DEPTH.effects - 0.2).setScale(o.scale ?? 1).setRotation(o.angle ?? 0).setFlipX(o.flip ?? false).setAlpha(o.alpha ?? 1);
    if (o.tint !== undefined) image.setTint(o.tint);
    if (o.add ?? true) image.setBlendMode(Phaser.BlendModes.ADD);
    this.shows.push({ image, name, age: 0, life: o.life ?? 0.4 });
  }

  /** Something that shoots up out of the floor, stays a moment and goes back. */
  sprout(frame: string, at: Vec, life: number): void {
    const image = this.scene.add.image(at.x * PX, at.y * PX + 9, ATLAS, frame).setOrigin(0.5, 1).setDepth(DEPTH.standing(at.y * PX)).setScale(1, 0);
    this.scene.tweens.chain({ targets: image, tweens: [{ scaleY: 1.15, duration: 60 }, { scaleY: 1, duration: 60 }, { scaleY: 0, delay: life * 1000 - 220, duration: 100 }], onComplete: () => image.destroy() });
  }

  orbsFrom(at: Vec, count: number, tint: number): void {
    for (let i = 0; i < count && this.orbs.length < 60; i++) {
      const a = Math.random() * TAU, v = 60 + Math.random() * 110;
      const image = this.scene.add.image(at.x * PX, at.y * PX - 10, ATLAS, 'puff_2').setDepth(DEPTH.effects).setTint(tint).setBlendMode(Phaser.BlendModes.ADD);
      this.orbs.push({ image, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, age: -Math.random() * 0.12 });
    }
  }

  /** Leaves a fading copy of a sprite behind it. */
  ghost(of: Phaser.GameObjects.Image, tint: number, life = 0.28, alpha = 0.55): void {
    const image = this.scene.add.image(of.x, of.y, of.texture.key, of.frame.name).setOrigin(of.originX, of.originY).setFlip(of.flipX, of.flipY).setScale(of.scaleX, of.scaleY).setRotation(of.rotation).setDepth(of.depth - 0.5).setTint(tint).setTintMode(1).setAlpha(alpha);
    this.ghosts.push({ image, age: 0, life, alpha });
  }

  slash(at: Vec, angle: number, reach: number, arc: number, colors: Slash['colors'], way: 1 | -1, life = 0.17): void {
    this.slashes.push({ at: { ...at }, angle, reach, arc, age: 0, life, colors, way });
  }

  number(at: Vec, text: string, color: number, size: number): void {
    this.numbers.push({ x: at.x * PX + (Math.random() - 0.5) * 10, y: at.y * PX - 20, vx: (Math.random() - 0.5) * 26, text, color, size, age: 0 });
  }

  bolt(from: Vec, to: Vec, color: number, life = 0.2): void {
    const n = Math.max(3, Math.round(Math.hypot(to.x - from.x, to.y - from.y) * 2.2));
    this.bolts.push({ points: Array.from({ length: n + 1 }, (_, i) => ({ x: from.x + ((to.x - from.x) * i) / n + (i % n ? (Math.random() - 0.5) * 0.7 : 0), y: from.y + ((to.y - from.y) * i) / n + (i % n ? (Math.random() - 0.5) * 0.7 : 0) })), age: 0, life, color });
  }

  ripple(at: Vec, r: number, color: number, life = 0.35): void {
    this.ripples.push({ x: at.x * PX, y: at.y * PX, r: r * PX, age: 0, life, color });
  }

  /** A filled oval on the ground, in chunky rows. */
  disc(at: Vec, r: number, color: number, alpha: number): void {
    const [cx, cy, rad] = [Math.round(at.x * PX), Math.round(at.y * PX), r * PX];
    this.floor.fillStyle(color, alpha);
    for (let y = -rad; y < rad; y += 2) {
      const w = Math.sqrt(Math.max(0, rad * rad - (y + 1) ** 2));
      this.floor.fillRect(cx - Math.round(w), cy + Math.round(y), Math.round(w) * 2, 2);
    }
  }

  /** A dotted circle. */
  hoop(pen: Phaser.GameObjects.Graphics, at: Vec, r: number, color: number, alpha: number, size = 2, gap = 5): void {
    const rad = r * PX;
    const n = Math.max(8, Math.round((rad * TAU) / gap));
    pen.fillStyle(color, alpha);
    for (let i = 0; i < n; i++) pen.fillRect(Math.round(at.x * PX + Math.cos((i / n) * TAU) * rad), Math.round(at.y * PX + Math.sin((i / n) * TAU) * rad), size, size);
  }

  /** A strip along the ground. */
  lane(at: Vec, angle: number, length: number, width: number, color: number, alpha: number): void {
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    const w = width * PX;
    this.floor.fillStyle(color, alpha);
    const corner = (d: number, s: number): Phaser.Math.Vector2 => new Phaser.Math.Vector2(at.x * PX + ux * d * PX - uy * s * w, at.y * PX + uy * d * PX + ux * s * w);
    this.floor.fillPoints([corner(0, -1), corner(length, -1), corner(length, 1), corner(0, 1)], true);
  }

  private digits(x: number, y: number, text: string, color: number, size: number, alpha: number): void {
    const left = Math.round(x - (text.length * 4 * size) / 2);
    const top = Math.round(y);
    for (const [dx, dy, c] of [[-1, 0, 0x140f28], [1, 0, 0x140f28], [0, -1, 0x140f28], [0, 1, 0x140f28], [0, 0, color]] as const) {
      this.pen.fillStyle(c, alpha);
      [...text].forEach((ch, i) => [...(DIGITS[ch] ?? '')].forEach((dot, k) => {
        if (dot === '1') this.pen.fillRect(left + (i * 4 + (k % 3)) * size + dx, top + Math.floor(k / 3) * size + dy, size, size);
      }));
    }
  }

  clear(): void {
    for (const b of [...this.bits, ...this.shows, ...this.orbs, ...this.ghosts]) b.image.destroy();
    this.shows = [];
    this.orbs = [];
    this.ghosts = [];
    this.bits = [];
    this.slashes = [];
    this.numbers = [];
    this.bolts = [];
    this.ripples = [];
  }

  /** Call `begin` before anything draws with the pens, and `draw` after. */
  begin(): void {
    this.pen.clear();
    this.floor.clear();
  }

  draw(dt: number, home: Vec): number {
    let caught = 0;
    for (const s of this.shows) {
      s.age += dt;
      s.image.setFrame(`fx_${s.name}_${Math.min(SHOWS[s.name] - 1, Math.floor((s.age / s.life) * SHOWS[s.name]))}`);
      if (s.age >= s.life) s.image.destroy();
    }
    this.shows = this.shows.filter((s) => s.age < s.life);
    for (const g of this.ghosts) {
      g.age += dt;
      g.image.setAlpha(g.alpha * Math.max(0, 1 - g.age / g.life));
      if (g.age >= g.life) g.image.destroy();
    }
    this.ghosts = this.ghosts.filter((g) => g.age < g.life);
    this.orbs = this.orbs.filter((o) => {
      o.age += dt;
      const [dx, dy] = [home.x - o.image.x, home.y - 10 - o.image.y], d = Math.hypot(dx, dy);
      // Out first, then home, faster and faster.
      const pull = Math.max(0, o.age - 0.16) * 3400, drag = Math.exp(-dt * (o.age < 0.16 ? 5 : 3));
      o.vx = o.vx * drag + (dx / Math.max(d, 1)) * pull * dt;
      o.vy = o.vy * drag + (dy / Math.max(d, 1)) * pull * dt;
      o.image.x += o.vx * dt;
      o.image.y += o.vy * dt;
      if (Math.random() < dt * 22) this.bit('puff_3', o.image.x, o.image.y, { life: 0.22, tint: o.image.tint, add: true });
      if ((o.age > 0.2 && d < 9) || o.age > 2) { o.image.destroy(); caught += 1; return false; }
      return true;
    });
    for (const s of this.slashes) {
      s.age += dt;
      const t = Math.min(1, s.age / s.life);
      const [cx, cy] = [s.at.x * PX, s.at.y * PX - 7];
      const front = -s.arc + 2 * s.arc * Math.min(1, t * 1.7);
      const back = -s.arc + 2 * s.arc * Math.max(0, t * 1.9 - 0.9);
      const R = s.reach * PX;
      for (let a = back; a < front; a += 1.5 / R) {
        const along = (a - back) / Math.max(0.01, front - back);
        const thick = Math.max(1, Math.round(along ** 0.8 * 13 * (1 - t * 0.6)));
        const angle = s.angle + a * s.way;
        for (let k = 0; k < thick; k += 2) {
          this.pen.fillStyle(s.colors[k < 3 ? 0 : k < 7 ? 1 : 2], (1 - t * 0.7) * (k > 9 ? 0.35 : k > 6 ? 0.65 : 1));
          this.pen.fillRect(Math.round(cx + Math.cos(angle) * (R - k)), Math.round(cy + Math.sin(angle) * (R - k)), 2, 2);
        }
      }
    }
    this.slashes = this.slashes.filter((s) => s.age < s.life);

    for (const r of this.ripples) {
      r.age += dt;
      const t = Math.min(1, r.age / r.life);
      this.hoop(this.pen, { x: r.x / PX, y: r.y / PX }, (r.r * (1 - (1 - t) ** 2.4)) / PX, r.color, 1 - t, 2, 4);
    }
    this.ripples = this.ripples.filter((r) => r.age < r.life);

    for (const b of this.bolts) {
      b.age += dt;
      const alpha = 1 - b.age / b.life;
      for (const [w, c, a] of [[5, b.color, 0.35], [2, 0xffffff, 1]] as const) {
        this.pen.lineStyle(w, c, Math.max(0, alpha) * a).beginPath().moveTo(b.points[0]!.x * PX, b.points[0]!.y * PX - 8);
        for (const p of b.points.slice(1)) this.pen.lineTo(p.x * PX, p.y * PX - 8);
        this.pen.strokePath();
      }
    }
    this.bolts = this.bolts.filter((b) => b.age < b.life);

    for (const n of this.numbers) {
      n.age += dt;
      const rise = Math.sin(Math.min(1, n.age / 0.32) * (Math.PI / 2)) * 18;
      const pop = n.age < 0.07 ? n.size + 1 : n.size;
      this.digits(n.x + n.vx * n.age, n.y - rise, n.text, n.color, pop, n.age > 0.5 ? Math.max(0, 1 - (n.age - 0.5) / 0.25) : 1);
    }
    this.numbers = this.numbers.filter((n) => n.age < 0.75);

    for (const b of this.bits) {
      b.age += dt;
      const t = Math.min(1, b.age / b.life);
      b.vy += b.gravity * dt;
      b.image.x += b.vx * dt;
      b.image.y += b.vy * dt;
      b.image.rotation += b.spin * dt;
      b.image.setFrame(b.frames[Math.min(b.frames.length - 1, Math.floor(t * b.frames.length))]!);
      if (b.fade) b.image.setAlpha(t < 0.55 ? 1 : (1 - t) / 0.45);
      if (t >= 1) b.image.destroy();
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    return caught;
  }
}
