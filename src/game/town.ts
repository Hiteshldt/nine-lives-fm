import type Phaser from 'phaser';
import type { Scenery } from '../content/night1.scenery.ts';
import type { Vec } from '../sim/types.ts';
import { ATLAS, DEPTH, PX, type Layout } from './art.ts';
import type { Effects } from './effects.ts';
import type { Lighting } from './lighting.ts';

/** Things big enough to hide a cat. */
const TALL = ['tree_big', 'tree_small', 'greenhouse', 'tower_0', 'tower_1', 'tower_2', 'compost', 'junk', 'bush'];

interface Pane {
  key: string;
  x: number;
  y: number;
  overlay: Phaser.GameObjects.Image;
  on: boolean;
  /** Seconds until whoever woke up goes back to bed. */
  awake: number;
}

const BULB_COLORS = [0xffd978, 0xff8a7a, 0x8ff0cf, 0xffd978, 0xa9c8ff];

/** The buildings, their windows, the boat and the smoke. None of it matters to the rules, all of it matters to the mood. */
export class Town {
  /** Top-left corner of the boat picture. */
  readonly boat: Vec = { x: 0, y: 0 };
  private rigging!: Phaser.GameObjects.Image;
  private readonly panes: Pane[] = [];
  private readonly tall: Phaser.GameObjects.Image[] = [];
  private readonly shopGlows: { x: number; y: number; w: number; h: number }[] = [];
  private readonly sign: Phaser.GameObjects.Image;
  private readonly aerial: Phaser.GameObjects.Image;
  private readonly layout: Layout;
  private readonly scenery: Scenery;
  private smoke = 0;

  constructor(scene: Phaser.Scene, scenery: Scenery, layout: Layout) {
    this.layout = layout;
    this.scenery = scenery;
    for (const item of scenery.items) {
      const x = Math.round(item.x * PX);
      const y = Math.round(item.y * PX);
      const image = scene.add
        .image(x, y, ATLAS, item.sprite)
        .setOrigin(0.5, 1)
        .setDepth(item.flat ? DEPTH.flat : DEPTH.standing(y));
      const left = x - image.width / 2;
      const top = y - image.height;
      if (item.sprite === 'boat') {
        Object.assign(this.boat, { x: left, y: top });
        // Cut the flag and funnel at the cabin roof. The hull and windows
        // remain solid when a character walks behind the rigging.
        const roof = 55;
        image.setCrop(0, roof, image.width, image.height - roof);
        this.rigging = scene.add.image(left, top, ATLAS, 'boat').setOrigin(0).setDepth(image.depth).setCrop(0, 0, image.width, roof);
      }
      if (TALL.includes(item.sprite)) this.tall.push(image);
      for (const [i, spot] of (layout.windows[item.sprite] ?? []).entries()) {
        const overlay = scene.add
          .image(left + spot.x, top + spot.y, ATLAS, `${spot.sprite}_on`)
          .setOrigin(0)
          .setDepth(DEPTH.standing(y) + 0.5);
        this.panes.push({ key: `${item.sprite}:${i}`, x: left + spot.x, y: top + spot.y, overlay, on: false, awake: 0 });
      }
      for (const [gx, gy, w, h] of layout.glows[item.sprite] ?? []) this.shopGlows.push({ x: left + gx, y: top + gy, w, h });
    }
    const boatDepth = DEPTH.standing(this.boat.y + 150);
    this.sign = scene.add
      .image(this.boat.x + 3, this.boat.y + 73, ATLAS, 'onair_off')
      .setOrigin(0)
      .setDepth(boatDepth + 1);
    this.aerial = scene.add.image(this.boat.x + 64, this.boat.y + 3, ATLAS, 'aerial').setDepth(boatDepth + 1);
    this.reset();
  }

  /** Back to how the town looks when the cat sneaks out. */
  reset(): void {
    for (const pane of this.panes) {
      const [building, index] = pane.key.split(':');
      pane.on = this.scenery.lit[building!]?.includes(Number(index)) ?? false;
      pane.awake = 0;
    }
    this.onAir(false);
    this.rigging.setAlpha(1);
    for (const image of this.tall) image.setAlpha(1);
  }

  onAir(on: boolean): void {
    this.sign.setFrame(on ? 'onair_on' : 'onair_off');
    this.aerial.setVisible(on);
  }

  get isOnAir(): boolean {
    return this.aerial.visible;
  }

  /** Somebody heard that. Lights the nearest dark window and says where it is, or returns null if nobody is close. */
  wake(at: Vec): Vec | null {
    const x = at.x * PX;
    const y = at.y * PX;
    const near = this.panes
      .filter((p) => !p.on && !p.key.startsWith('boat'))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!near || Math.hypot(near.x - x, near.y - y) > 210) return null;
    near.awake = 6;
    return { x: near.x + 7, y: near.y };
  }

  /** One more house tunes in. Returns false once the whole street is listening. */
  tuneIn(): boolean {
    const dark = this.panes.find((p) => !p.on);
    if (!dark) return false;
    dark.on = true;
    return true;
  }

  /** Fades anything standing between the player and the characters. */
  seeThrough(feet: Vec[], dt: number, props: Phaser.GameObjects.Image[]): void {
    const obscured = feet.some((point) => {
      const x = point.x - this.boat.x,
        y = point.y - this.boat.y;
      return y <= 70 && ((x > 53 && x < 97 && y > 6) || (x >= 97 && x < 130 && y > 34));
    });
    this.rigging.setAlpha(this.rigging.alpha + ((obscured ? 0.18 : 1) - this.rigging.alpha) * Math.min(1, dt * 18));
    for (const image of [...this.tall, ...props]) {
      const hiding = feet.some(
        (f) => DEPTH.cast(f.y) < image.depth && f.y - 11 > image.y - image.height + 2 && Math.abs(f.x - image.x) < image.width * 0.45,
      );
      image.setAlpha(image.alpha + ((hiding ? 0.46 : 1) - image.alpha) * Math.min(1, dt * 10));
    }
  }

  draw(time: number, dt: number, light: Lighting, pen: Phaser.GameObjects.Graphics, effects: Effects): void {
    for (const pane of this.panes) {
      pane.awake = Math.max(0, pane.awake - dt);
      const lit = pane.on || pane.awake > 0;
      pane.overlay.setVisible(lit);
      if (!lit) continue;
      light.glow('glow_window', pane.x + 7, pane.y + 46, 0xffc078, 0.8);
      light.glow('glow_window', pane.x + 7, pane.y + 9, 0xffc078, 0.55, 0.7);
      light.pane(pane.x, pane.y, 14, 17);
    }
    for (const g of this.shopGlows) {
      if (g.w < 20) light.glow('glow_small', g.x + g.w / 2, g.y + g.h / 2, 0xffc078, 0.6);
      else
        for (let x = 16; x < g.w; x += 34)
          light.glow('glow_window', g.x + x, g.y + g.h + 9, g.h < 14 ? 0xff9a68 : 0xffc078, g.h < 14 ? 0.38 : 0.7);
      light.pane(g.x, g.y, g.w, g.h);
    }

    light.glow('glow_window', this.boat.x + 86, this.boat.y + 77, 0xffb576, 0.82, 1.6);
    light.glow('glow_window', this.boat.x + 65, this.boat.y + 116, 0xff969e, 0.68, 1.65);
    this.layout.bulbs.forEach(([bx, by], i) => {
      const x = this.boat.x + bx;
      const y = this.boat.y + by;
      const color = BULB_COLORS[i % BULB_COLORS.length]!;
      const bright = this.isOnAir ? 0.65 + 0.35 * Math.sin(time * 5 + i * 1.3) : 0.5 * this.rigging.alpha;
      pen.fillStyle(color, 0.55 + bright * 0.45).fillRect(x, y, 3, 3);
      light.glow('glow_tiny', x + 1, y + 1, color, bright, 1.9);
    });
    if (this.isOnAir) {
      light.glow('glow_window', this.sign.x + 23, this.sign.y + 10, 0xff7a62, 0.8 + Math.sin(time * 6) * 0.1, 1.5);
      light.pane(this.sign.x, this.sign.y, 47, 15);
    }

    this.smoke -= dt;
    if (this.smoke <= 0) {
      this.smoke = 0.55;
      const [x, y] = this.scenery.chimneys[Math.floor(Math.random() * this.scenery.chimneys.length)]!;
      effects.bit(['puff_2', 'puff_1', 'puff_0'], x + Math.random() * 4 - 2, y, {
        vx: 5,
        vy: -9,
        sway: 5,
        life: 2.6,
        tint: 0x8590b8,
        alpha: 0.5,
        depth: DEPTH.standing(140),
      });
    }
  }
}
