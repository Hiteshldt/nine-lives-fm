import type Phaser from 'phaser';
import { lerp } from '../sim/geometry.ts';
import type { Hero } from '../sim/hero.ts';
import { BOSSES, WEAPONS } from '../sim/tuning.ts';
import type { Role, Vec, WeaponId } from '../sim/types.ts';
import type { Foe } from '../sim/world.ts';
import { CAT_SIZE, FOOT } from '../shared/spriteSize.ts';
import { ATLAS, DEPTH, PX, type Mood } from './art.ts';

type Facing = 'side' | 'down' | 'up';

const between = (a: Vec, b: Vec, t: number): Vec => ({ x: lerp(a.x, b.x, t) * PX, y: lerp(a.y, b.y, t) * PX });

/** Null where there's no sun. Otherwise it moves through the day, so it's read afresh every time. */
type Sun = Mood['sun'];

/** A long shadow in the shape of whoever's throwing it. */
class Cast {
  private readonly image: Phaser.GameObjects.Image;
  private readonly sun: NonNullable<Sun>;

  constructor(scene: Phaser.Scene, sun: NonNullable<Sun>) {
    this.sun = sun;
    this.image = scene.add.image(0, 0, ATLAS, 'dot').setTint(0x140f28).setTintMode(1).setDepth(DEPTH.shadow);
  }

  follow(of: Phaser.GameObjects.Image, feet: Vec, lift: number): void {
    this.image.setFrame(of.frame.name).setOrigin(of.originX, of.originY).setFlipX(of.flipX).setScale(of.scaleX, of.scaleY * this.sun.length).setRotation(this.sun.angle).setAlpha(this.sun.alpha).setPosition(feet.x + lift * 0.7, feet.y + lift * 0.4).setVisible(of.visible);
  }

  destroy(): void {
    this.image.destroy();
  }
}

/** What each kind of cat is called in the sprite sheet. */
export const SPRITES: Record<Role, string> = { sword: 'cat', bow: 'bow', mage: 'mage' };

export class HeroView {
  /** Feet, in world pixels. */
  readonly at: Vec = { x: 0, y: 0 };
  readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly cast: Cast | null;
  private readonly weapon: Phaser.GameObjects.Image;
  private facing: Facing = 'side';
  private flip = false;
  private walked = 0;
  private clock = 0;
  private spin = 0;
  private readonly who: string;

  constructor(scene: Phaser.Scene, sun: Sun, role: Role) {
    this.who = SPRITES[role];
    this.cast = sun && new Cast(scene, sun);
    this.shadow = scene.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow);
    this.sprite = scene.add.image(0, 0, ATLAS, `${this.who}_idle_side_0`).setOrigin(0.5, CAT_SIZE.ground / CAT_SIZE.h);
    this.weapon = scene.add.image(0, 0, ATLAS, 'w_opener').setOrigin(0.12, 0.5);
  }

  draw(hero: Hero, alpha: number, dt: number, down: boolean, scene: boolean): void {
    const before = { ...this.at };
    Object.assign(this.at, between(hero.prev, hero.at, alpha));
    this.clock += dt;
    this.walked += Math.min(20, Math.hypot(this.at.x - before.x, this.at.y - before.y));
    const [hx, hy] = [Math.cos(hero.heading), Math.sin(hero.heading)];
    const side = Math.abs(hx) > (this.facing === 'side' ? 0.32 : 0.45);
    this.facing = side ? 'side' : hy > 0 ? 'down' : 'up';
    if (Math.abs(hx) > 0.1) this.flip = hx < 0;

    const time = (n: number, fps: number): number => Math.floor(this.clock * fps) % n;
    const moving = Math.hypot(hero.vel.x, hero.vel.y) > 0.6;
    let frame = `cat_idle_${this.facing}_${time(8, 6)}`;
    if (down || hero.napping) frame = `cat_nap_${time(2, 1.4)}`;
    else if (hero.dash) frame = `cat_leap_${this.facing}_0`;
    else if (hero.hurt > 0) frame = `cat_hurt_${this.facing}_0`;
    else if (hero.swing && hero.swing.t < 0.16) frame = `cat_leap_${this.facing}_1`;
    else if (moving) frame = `cat_walk_${this.facing}_${Math.floor(this.walked / 3.4) % 8}`;
    // He spins on the spot for the Catnado, so cycle through the views.
    if (hero.spin > 0) {
      this.spin += dt * 26;
      const turn = Math.floor(this.spin) % 4;
      this.facing = turn % 2 === 0 ? 'side' : turn === 1 ? 'down' : 'up';
      this.flip = turn === 2;
      frame = `cat_leap_${this.facing}_0`;
    }
    frame = frame.replace('cat', this.who);
    for (const part of [this.sprite, this.shadow]) part.setVisible(!hero.gone);
    const depth = DEPTH.standing(this.at.y);
    const blinkOut = !scene && hero.safe > 0 && !hero.dash && hero.spin <= 0 && Math.floor(this.clock * 16) % 2 === 0 && !down;
    this.sprite.setPosition(this.at.x, this.at.y).setFrame(frame).setFlipX((this.facing === 'side' || hero.napping || down) && this.flip).setDepth(depth).setAlpha(blinkOut ? 0.45 : 1);
    if (hero.hurt > 0.2) this.sprite.setTint(0xff7a6a);
    else this.sprite.clearTint();
    this.shadow.setPosition(this.at.x, this.at.y);
    this.cast?.follow(this.sprite, this.at, 0);
    this.drawWeapon(hero, depth, down || hero.napping || hero.gone);
  }

  private drawWeapon(hero: Hero, depth: number, away: boolean): void {
    const stats = WEAPONS[hero.weapon];
    const s = hero.swing;
    let angle: number;
    let out = 8;
    const bow = hero.weapon === 'bow', wand = hero.weapon === 'wand';
    if (hero.spin > 0) angle = this.spin * 1.6;
    else if (s && (bow || wand)) {
      const t = Math.min(1, s.t / 0.2);
      angle = s.angle + (wand ? Math.sin(t * Math.PI) * -0.7 : 0);
      out = bow ? 6 - Math.sin(t * Math.PI) * 3 : 7;
    } else if (s) {
      const t = Math.min(1, Math.max(0, (s.t - stats.windup * 0.7) / 0.12));
      const way = s.stage % 2 === 0 ? 1 : -1;
      const sweep = Math.min(stats.arc, 1.5);
      angle = hero.weapon === 'fork' ? s.angle : s.angle + way * lerp(-sweep, sweep, t);
      out = hero.weapon === 'fork' ? 4 + Math.sin(t * Math.PI) * 16 : 9;
    } else angle = this.facing === 'up' ? -0.9 : this.flip ? Math.PI + 0.75 : -0.75;
    const flipY = Math.cos(angle) < 0;
    const behind = !s && hero.spin <= 0 ? this.facing === 'up' || this.facing === 'side' : Math.sin(angle) < -0.3;
    const hold = s || hero.spin > 0 ? { x: Math.cos(angle) * out, y: Math.sin(angle) * out - 8 } : { x: this.facing === 'side' ? (this.flip ? 5 : -5) : 9, y: -8 };
    this.weapon.setVisible(!away && !(hero.weapon === 'yarn' && s !== null)).setFrame(`w_${hero.weapon}`).setFlipY(flipY).setRotation(angle).setPosition(this.at.x + hold.x, this.at.y + hold.y).setDepth(depth + (behind ? -0.2 : 0.2));
  }
}

export const SLASH: Record<WeaponId, [number, number, number]> = {
  opener: [0xffffff, 0xffe9a8, 0xff9a4a],
  herring: [0xffffff, 0xa8e4f4, 0x4f8fc4],
  pan: [0xffffff, 0xd8dcf0, 0xff8a4a],
  yarn: [0xffffff, 0xff9a8a, 0xe8483f],
  fork: [0xffffff, 0xfff0a0, 0x7fa8ff],
  bow: [0xffffff, 0xd8ff9a, 0x6ab84a],
  wand: [0xffffff, 0xf0b8ff, 0x9a5aff],
};

const HOVERS = ['shade', 'harpy', 'cherub', 'bee', 'bat', 'book'];
/** Wingbeats, in frames a second. */
const FLAP: Record<string, number> = { harpy: 11, bee: 22, bat: 14, book: 9 };

export class FoeView {
  readonly at: Vec = { x: 0, y: 0 };
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly name: string;
  private walked = 0;
  private clock = Math.random() * 3;
  private flip = false;
  private rise = 0;
  private readonly cast: Cast | null;
  /** False for things in the air, which don't tread on the grass. */
  readonly solid: boolean;

  constructor(scene: Phaser.Scene, foe: Foe, late: boolean, sun: Sun) {
    this.cast = sun && new Cast(scene, sun);
    this.solid = !HOVERS.includes(foe.kind);
    this.name = foe.kind;
    this.rise = late ? 1 : 0;
    const boss = foe.kind in BOSSES;
    this.shadow = scene.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale((foe.r / 0.38) * (boss ? 0.95 : 0.95), (foe.r / 0.38) * 0.9);
    this.sprite = scene.add.image(0, 0, ATLAS, `${foe.kind}_move_0`);
    Object.assign(this.at, { x: foe.at.x * PX, y: foe.at.y * PX });
  }

  draw(foe: Foe, alpha: number, dt: number): void {
    const before = { ...this.at };
    Object.assign(this.at, between(foe.prev, foe.at, alpha));
    this.clock += dt;
    this.rise = Math.max(0, this.rise - dt * 1.6);
    const moved = Math.hypot(this.at.x - before.x, this.at.y - before.y);
    this.walked += moved;
    const hx = Math.cos(foe.heading);
    if (Math.abs(hx) > 0.15) this.flip = hx < 0;
    const boss = foe.kind in BOSSES;
    const hovers = !this.solid;
    let frame = `${this.name}_move_${hovers ? Math.floor(this.clock * (FLAP[foe.kind] ?? 6)) % 4 : Math.floor(this.walked / (boss && foe.kind !== 'duchess' ? 9 : 4.5) + (boss ? this.clock * 1.4 : 0)) % 4}`;
    if (foe.mode === 'windup' && foe.plan !== 'argue') frame = `${this.name}_windup_0`;
    else if (foe.mode === 'strike' || (foe.mode === 'recover' && foe.kind === 'statue' && foe.t > 0.7)) frame = `${this.name}_strike_${Math.floor(this.clock * 12) % 2}`;
    else if (foe.mode === 'stun' && boss) frame = `${this.name}_stun_${Math.floor(this.clock * 7) % 2}`;

    if (foe.kind === 'hedge' && !foe.awake) frame = 'hedge_sleep_0';

    // Beaten bosses stay to talk.
    const beaten = foe.hp <= 0;
    if (beaten) frame = `${this.name}_stun_0`;
    const size = FOOT[this.name]!;
    const lift = foe.z * PX + (hovers ? 7 + Math.sin(this.clock * 3) * 2 : 0);
    const shake = foe.mode === 'windup' ? Math.sin(this.clock * 60) * (boss ? 1.2 : 0.8) : 0;
    const squash = foe.hurt > 0 && !beaten ? 1 + foe.hurt * 0.8 : 1;
    const grow = foe.champion ? 1.9 : foe.elite ? 1.25 : 1;
    const cx = size.cx / size.w;
    this.sprite
      .setFrame(frame)
      .setOrigin(this.flip ? 1 - cx : cx, size.ground / size.h)
      .setFlipX(this.flip)
      .setPosition(this.at.x + shake, this.at.y - lift + this.rise * 22)
      .setScale(squash * grow, (2 - squash) * grow * (1 - this.rise * 0.6))
      .setDepth(DEPTH.standing(this.at.y));
    // Bosses get hit constantly, so theirs is a blush rather than a white-out.
    if (boss && !beaten && foe.hurt > 0.1) this.sprite.setTint(0xffa890).setTintMode(0);
    else if (!boss && foe.hurt > 0.07) this.sprite.setTint(0xffffff).setTintMode(1);
    else if (!beaten && foe.mode === 'windup' && Math.floor(this.clock * 12) % 2 === 0) this.sprite.setTint(0xffb0a0).setTintMode(0);
    else if (foe.elite) this.sprite.setTint(0xffd890).setTintMode(0);
    else this.sprite.clearTint().setTintMode(0);
    this.cast?.follow(this.sprite, this.at, lift);
    this.shadow.setPosition(this.at.x, this.at.y).setAlpha(1 - Math.min(0.6, foe.z * 0.25));
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.cast?.destroy();
  }
}

/** Crumb, or a kitten: something small that keeps up. */
export class Follower {
  /** Feet, in world pixels. */
  readonly at: Vec;
  readonly image: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly cast: Cast | null;
  private readonly name: string;
  private readonly seed = Math.random() * 9;
  private clock = 0;
  private flip = false;

  constructor(scene: Phaser.Scene, name: string, at: Vec, sun: Sun) {
    this.name = name;
    this.at = { ...at };
    this.cast = sun && new Cast(scene, sun);
    this.shadow = scene.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(0.6, 0.6);
    const still = name === 'crumb' ? 'crumb_idle_0' : `${name}_sit_0`;
    this.image = scene.add.image(at.x, at.y, ATLAS, still).setOrigin(0.5, name === 'crumb' ? 21 / 24 : 21 / 24);
  }

  /** Puts it somewhere. How it looks follows from how far it had to go. */
  put(to: Vec, dt: number, pose: 'free' | 'clash' | 'nap' = 'free'): void {
    this.clock += dt;
    const moved = Math.hypot(to.x - this.at.x, to.y - this.at.y);
    if (Math.abs(to.x - this.at.x) > 0.15) this.flip = to.x < this.at.x;
    Object.assign(this.at, to);
    const running = dt > 0 && moved / dt > 12;
    const beat = (n: number, fps: number): number => Math.floor((this.clock + this.seed) * fps) % n;
    const still = this.name === 'crumb' ? 'idle' : 'sit';
    const frame = pose === 'clash' ? 'clash_0' : pose === 'nap' && still === 'sit' ? `nap_${beat(2, 1.2)}` : running ? `run_${beat(4, 14)}` : `${still}_${beat(2, 2.2)}`;
    const hop = running ? Math.abs(Math.sin((this.clock + this.seed) * 13)) * 3 : 0;
    this.image.setFrame(`${this.name}_${frame}`).setFlipX(this.flip).setPosition(this.at.x, this.at.y - hop).setDepth(DEPTH.standing(this.at.y));
    this.shadow.setPosition(this.at.x, this.at.y);
    this.cast?.follow(this.image, this.at, hop);
  }

  /** Runs after something, but not faster than its legs go. */
  chase(target: Vec, dt: number, near: number): void {
    const [dx, dy] = [target.x - this.at.x, target.y - this.at.y], d = Math.hypot(dx, dy);
    const step = d > 260 ? d : Math.min(Math.max(0, d - near), (90 + d * 1.6) * dt);
    this.put(d < 0.01 ? this.at : { x: this.at.x + (dx / d) * step, y: this.at.y + (dy / d) * step }, dt);
  }

  destroy(): void {
    this.image.destroy();
    this.shadow.destroy();
    this.cast?.destroy();
  }
}
