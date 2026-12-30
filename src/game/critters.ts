import type Phaser from 'phaser';
import { dist } from '../sim/geometry.ts';
import { Ground } from '../sim/terrain.ts';
import type { RealmDef, RealmId, Vec } from '../sim/types.ts';
import { mulberry32 } from '../sim/world.ts';
import { ATLAS, DEPTH, PX } from './art.ts';
import type { Fx } from './fx.ts';
import type { Lighting } from './lighting.ts';

interface Bird { image: Phaser.GameObjects.Image; home: Vec; x: number; y: number; z: number; vx: number; vz: number; up: boolean; away: number; seed: number }
interface Flutter { image: Phaser.GameObjects.Image; home: Vec; seed: number }

const BIRDS: Partial<Record<RealmId, number[]>> = { ruins: [0xffffff, 0xe8d8c8, 0xc8d0e8], garden: [0xffd8e4, 0xffffff, 0xb8e0ff], above: [0xffffff, 0xfff0c0] };
const WINGS: Partial<Record<RealmId, number[]>> = { ruins: [0xffd76a, 0xffffff], garden: [0xff8ab8, 0xffffff, 0x9ad8ff, 0xffd76a], below: [0x7affe0, 0xc89aff], above: [0xffffff, 0xffe08a] };
const FISH: RealmId[] = ['ruins', 'garden'];

/** Everything alive that wants nothing to do with the plot. */
export class Critters {
  private readonly scene: Phaser.Scene;
  private readonly realm: RealmDef;
  private readonly birds: Bird[] = [];
  private readonly wings: Flutter[] = [];
  private fish: { image: Phaser.GameObjects.Image; x: number; y: number; vx: number; t: number } | null = null;
  private untilFish = 2;

  constructor(scene: Phaser.Scene, realm: RealmDef) {
    this.scene = scene;
    this.realm = realm;
    const roll = mulberry32(realm.chapter * 31);
    const land = (): Vec | null => {
      for (let tries = 0; tries < 60; tries++) {
        const p = { x: roll() * realm.width, y: roll() * realm.height };
        if ([[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([dx, dy]) => { const g = realm.cells[Math.floor(p.y + dy!) * realm.width + Math.floor(p.x + dx!)]; return g !== undefined && g !== Ground.none && g !== Ground.bridge; }) && dist(p, realm.boss.at) > 14) return p;
      }
      return null;
    };
    const [feathers, wings] = [BIRDS[realm.id], WINGS[realm.id]];
    for (let flock = 0; feathers && flock < 22; flock++) {
      const at = land();
      if (!at) continue;
      for (let i = 0, n = 3 + Math.floor(roll() * 4); i < n; i++) {
        const home = { x: at.x + (roll() - 0.5) * 2.6, y: at.y + (roll() - 0.5) * 1.8 };
        this.birds.push({ image: scene.add.image(0, 0, ATLAS, 'bird_0').setOrigin(0.5, 1).setTint(feathers[i % feathers.length]!).setVisible(false), home, x: home.x * PX, y: home.y * PX, z: 0, vx: 0, vz: 0, up: false, away: 0, seed: roll() * 9 });
      }
    }
    for (let i = 0; wings && i < 60; i++) {
      const home = land();
      if (home) this.wings.push({ image: scene.add.image(0, 0, ATLAS, 'fly_0').setTint(wings[i % wings.length]!).setVisible(false), home, seed: roll() * 90 });
    }
  }

  draw(view: { x: number; y: number; w: number; h: number }, t: number, dt: number, scare: Vec[], night: number, fx: Fx, light: Lighting): void {
    const seen = (x: number, y: number): boolean => x > view.x - 40 && x < view.x + view.w + 40 && y > view.y - 40 && y < view.y + view.h + 60;
    for (const b of this.birds) {
      if (b.away > 0) {
        b.away -= dt;
        if (b.away <= 0 && !seen(b.home.x * PX, b.home.y * PX)) Object.assign(b, { up: false, x: b.home.x * PX, y: b.home.y * PX, z: 0, away: 0 });
        else if (b.away <= 0) b.away = 2;
        continue;
      }
      if (!b.up && !seen(b.x, b.y)) { b.image.setVisible(false); continue; }
      if (!b.up) {
        const from = scare.find((s) => Math.hypot(s.x - b.x, s.y - b.y) < 46);
        if (from) {
          Object.assign(b, { up: true, vx: (b.x < from.x ? -1 : 1) * (60 + (b.seed * 7) % 40), vz: 60 + b.seed * 5 });
          fx.bit('puff_3', b.x, b.y - 4, { vx: 0, vy: -8, life: 0.5, tint: 0xffffff });
        }
        // Mostly standing about, sometimes a peck and a hop.
        const mood = Math.sin(t * 0.9 + b.seed * 3);
        const hop = mood > 0.86 ? Math.abs(Math.sin(t * 14)) * 2 : 0;
        b.image.setVisible(true).setFrame('bird_0').setPosition(Math.round(b.x), Math.round(b.y - hop)).setFlipX(Math.sin(t * 0.35 + b.seed) > 0).setDepth(DEPTH.standing(b.y)).setAlpha(1).setAngle(mood < -0.7 && Math.sin(t * 9) > 0 ? 22 : 0);
        continue;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y -= b.vz * dt * 0.15;
      b.image.setAngle(0).setFrame(`bird_${1 + (Math.floor(t * 14 + b.seed) % 2)}`).setPosition(b.x, b.y - b.z).setFlipX(b.vx < 0).setDepth(DEPTH.effects - 0.6);
      if (b.z > 260) { b.away = 25; b.image.setVisible(false); }
    }
    for (const f of this.wings) {
      const [x, y] = [f.home.x * PX + Math.sin(t * 0.6 + f.seed) * 34 + Math.sin(t * 2.3 + f.seed * 2) * 9, f.home.y * PX - 14 + Math.sin(t * 0.8 + f.seed * 3) * 18 + Math.sin(t * 3.7 + f.seed) * 5];
      const on = seen(x, y);
      f.image.setVisible(on);
      if (!on) continue;
      // After dark the butterflies go home and the fireflies come out.
      if (night > 0.6) {
        const glow = Math.max(0, Math.sin(t * 1.9 + f.seed * 5));
        f.image.setFrame('puff_3').setPosition(x, y).setDepth(DEPTH.effects - 0.6).setTint(0xe8ff7a).setAlpha(glow);
        if (glow > 0.2) light.glow('glow_small', x, y, 0xd8ff8a, glow * 0.8, 0.9);
      } else f.image.setFrame(`fly_${Math.floor(t * 9 + f.seed) % 2}`).setPosition(Math.round(x), Math.round(y)).setDepth(DEPTH.standing(y + 14)).setAlpha(1);
    }
    if (FISH.includes(this.realm.id)) this.jump(view, dt, fx);
  }

  private jump(view: { x: number; y: number; w: number; h: number }, dt: number, fx: Fx): void {
    this.untilFish -= dt;
    if (!this.fish && this.untilFish < 0) {
      this.untilFish = 1.5 + Math.random() * 4;
      const [x, y] = [view.x + Math.random() * view.w, view.y + Math.random() * view.h];
      const wet = [[0, 0], [2, 0], [-2, 0], [0, 1], [0, -4], [2, -4], [-2, -4]].every(([dx, dy]) => !this.realm.cells[Math.floor(y / PX + dy!) * this.realm.width + Math.floor(x / PX + dx!)]);
      if (!wet) return;
      this.fish = { image: this.scene.add.image(x, y, ATLAS, 'fishjump').setDepth(-0.5), x, y, vx: Math.random() > 0.5 ? 34 : -34, t: 0 };
      splash(fx, x, y);
    }
    const f = this.fish;
    if (!f) return;
    f.t += dt / 0.75;
    const lift = Math.sin(Math.min(1, f.t) * Math.PI) * 24;
    f.image.setPosition(f.x + f.vx * f.t * 0.75, f.y - lift).setFlipX(f.vx < 0).setAngle((f.vx < 0 ? -1 : 1) * (-50 + f.t * 100));
    if (f.t < 1) return;
    splash(fx, f.image.x, f.y);
    f.image.destroy();
    this.fish = null;
  }
}

function splash(fx: Fx, x: number, y: number): void {
  for (let i = 0; i < 7; i++) fx.bit('drop', x, y, { vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, gravity: 190, life: 0.45, tint: 0xe8fbff, depth: -0.4, scale: 0.6 });
  fx.bit(['puff_1', 'puff_2', 'puff_3'], x, y, { life: 0.5, tint: 0xffffff, depth: -0.6 });
}
