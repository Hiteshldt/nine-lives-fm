import { CAT_SIZE, DOG_SIZE } from '../shared/spriteSize.ts';
import type Phaser from 'phaser';
import { lerp } from '../sim/geometry.ts';
import type { Cat } from '../sim/cat.ts';
import type { Dog } from '../sim/dog.ts';
import type { Vec } from '../sim/types.ts';
import { ATLAS, DEPTH, PX } from './art.ts';

type Facing = 'side' | 'down' | 'up';

function facingFrom(heading: number, was: Facing): { facing: Facing; flip: boolean } {
  const x = Math.cos(heading);
  const y = Math.sin(heading);
  // Sideways wins on diagonals, and it sticks a little so the sprite doesn't flicker between two views.
  const side = Math.abs(x) > (was === 'side' ? 0.32 : 0.45);
  return { facing: side ? 'side' : y > 0 ? 'down' : 'up', flip: x < 0 };
}

const between = (a: Vec, b: Vec, t: number): Vec => ({ x: lerp(a.x, b.x, t) * PX, y: lerp(a.y, b.y, t) * PX });

export class CatView {
  /** Feet, in world pixels. */
  readonly at: Vec = { x: 0, y: 0 };
  lift = 0;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly loot: Phaser.GameObjects.Image;
  private facing: Facing = 'side';
  private flip = false;
  private travelled = 0;
  private clock = 0;
  private squash = 0;

  constructor(scene: Phaser.Scene) {
    this.shadow = scene.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow);
    this.sprite = scene.add.image(0, 0, ATLAS, 'cat_idle_side_0').setOrigin(0.5, CAT_SIZE.ground / CAT_SIZE.h);
    this.loot = scene.add.image(0, 0, ATLAS, 'aerial').setScale(0.5).setVisible(false);
  }

  /** A little squash on landing. */
  land(): void {
    this.squash = 1;
  }

  draw(cat: Cat, alpha: number, dt: number, caught: boolean): void {
    const before = { ...this.at };
    Object.assign(this.at, between(cat.prev, cat.pos, alpha));
    this.clock += dt;
    this.travelled += Math.min(20, Math.hypot(this.at.x - before.x, this.at.y - before.y));
    this.squash = Math.max(0, this.squash - dt * 6);
    ({ facing: this.facing, flip: this.flip } = facingFrom(cat.heading, this.facing));

    const visible = cat.hiddenIn === null;
    this.lift = cat.pounce ? Math.sin(Math.PI * cat.pounce.t) * 15 : 0;
    const depth = DEPTH.cast(this.at.y + this.lift * 1.7);

    this.sprite
      .setVisible(visible)
      .setPosition(this.at.x, this.at.y - this.lift)
      .setDepth(depth)
      .setFlipX(this.facing === 'side' && this.flip)
      .setScale(this.squash > 0.6 ? 1.06 : 1, this.squash > 0.6 ? 0.92 : 1)
      .setFrame(this.frame(cat, caught));
    this.shadow
      .setVisible(visible)
      .setPosition(this.at.x, this.at.y)
      .setScale(0.85 - this.lift / 50)
      .setAlpha(1 - this.lift / 40);

    const carry =
      this.facing === 'side'
        ? { x: this.flip ? -14 : 14, y: -12, over: 0.001 }
        : this.facing === 'down'
          ? { x: 0, y: -6, over: 0.001 }
          : { x: 0, y: -21, over: -0.001 };
    this.loot
      .setVisible(visible && cat.carrying)
      .setPosition(this.at.x + carry.x, this.at.y - this.lift + carry.y + Math.sin(this.travelled / 4) * 0.8)
      .setFlipX(this.flip)
      .setDepth(depth + carry.over);
  }

  /** The cat sits somewhere particular, for the title and the broadcast. */
  pose(x: number, y: number, dt: number, depth: number): void {
    this.clock += dt;
    this.at.x = x;
    this.at.y = y;
    this.lift = 0;
    this.shadow.setVisible(false);
    this.loot.setVisible(false);
    this.sprite
      .setVisible(true)
      .setPosition(x, y)
      .setDepth(depth)
      .setFlipX(false)
      .setScale(1)
      .setFrame(`cat_sit_side_${Math.floor(this.clock * 5) % 8}`);
  }

  private frame(cat: Cat, caught: boolean): string {
    const step = (count: number, stride: number): number => Math.floor(this.travelled / (stride / count)) % count;
    const time = (count: number, fps: number): number => Math.floor(this.clock * fps) % count;
    if (caught) return `cat_sit_side_${time(8, 6)}`;
    if (cat.pounce) return `cat_leap_${this.facing}_${cat.pounce.t < 0.55 ? 0 : 1}`;
    if (cat.grab !== null) return `cat_gnaw_${this.facing}_${time(4, 14)}`;
    if (cat.gait === 'sprint') return `cat_sprint_${this.facing}_${step(6, 36)}`;
    if (cat.gait === 'walk') return `cat_walk_${this.facing}_${step(8, 24)}`;
    if (!cat.carrying && this.facing === 'side' && cat.idle > 3.5) return `cat_sit_side_${time(8, 5)}`;
    return `cat_idle_${this.facing}_${time(8, 6)}`;
  }
}

export class DogView {
  readonly at: Vec = { x: 0, y: 0 };
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Image;
  private facing: Facing = 'side';
  private flip = false;
  private travelled = 0;
  private clock = 0;
  private barking = 0;
  private sigh = 0;

  constructor(scene: Phaser.Scene) {
    this.shadow = scene.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(1.25, 1);
    this.sprite = scene.add.image(0, 0, ATLAS, 'dog_idle_side_0').setOrigin(0.5, DOG_SIZE.ground / DOG_SIZE.h);
    this.bubble = scene.add.image(0, 0, ATLAS, 'bubble_what').setOrigin(0.5, 1).setDepth(DEPTH.bubbles).setVisible(false);
  }

  bark(): void {
    this.barking = 0.45;
  }

  giveUp(): void {
    this.sigh = 1.8;
  }

  draw(dog: Dog, alpha: number, dt: number, caught: boolean): void {
    const before = { ...this.at };
    Object.assign(this.at, between(dog.prev, dog.pos, alpha));
    this.clock += dt;
    this.barking = Math.max(0, this.barking - dt);
    this.sigh = dog.mode === 'patrol' ? Math.max(0, this.sigh - dt) : 0;
    const moved = Math.min(20, Math.hypot(this.at.x - before.x, this.at.y - before.y));
    this.travelled += moved;
    ({ facing: this.facing, flip: this.flip } = facingFrom(dog.heading, this.facing));

    const time = (count: number, fps: number): number => Math.floor(this.clock * fps) % count;
    const step = (count: number, stride: number): number => Math.floor(this.travelled / (stride / count)) % count;
    const f = this.facing;
    let frame = `dog_idle_${f}_${time(6, caught ? 14 : 6)}`;
    if (this.barking > 0) frame = `dog_bark_${f}_${time(2, 9)}`;
    else if (dog.speed > 3.2 && moved > 0) frame = `dog_run_${f}_${step(6, 54)}`;
    else if (dog.speed > 0.3 && moved > 0) frame = `dog_walk_${f}_${step(8, 38)}`;
    else if (dog.mode === 'search' && !caught) frame = `dog_sniff_${f}_${time(4, 9)}`;

    this.sprite
      .setPosition(this.at.x, this.at.y)
      .setDepth(DEPTH.cast(this.at.y))
      .setFlipX(f === 'side' && this.flip)
      .setFrame(frame);
    this.shadow.setPosition(this.at.x, this.at.y);

    const thought = this.thought(dog);
    this.bubble.setVisible(thought !== null && !caught);
    if (thought) this.bubble.setFrame(thought).setPosition(this.at.x, this.at.y - 34 + Math.sin(this.clock * 5));
  }

  /** The bubble says how he knows, not just that he does. */
  private thought(dog: Dog): string | null {
    switch (dog.mode) {
      case 'chase':
        return 'bubble_eye';
      case 'stare':
        return 'bubble_what';
      case 'search':
        return 'bubble_nose';
      case 'guard':
        return dog.modeTime < 1.6 ? 'bubble_mail' : dog.sight > 0.08 ? 'bubble_what' : null;
      case 'investigate': {
        const why = dog.because.at(-1)?.why;
        return why === 'lamp' ? 'bubble_mail' : why === 'ears' ? 'bubble_ear' : 'bubble_what';
      }
      default:
        return this.sigh > 0 ? 'bubble_sigh' : dog.sight > 0.08 ? 'bubble_what' : null;
    }
  }
}
