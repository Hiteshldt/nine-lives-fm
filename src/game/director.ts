import type Phaser from 'phaser';
import { angleTo, dist, lerp } from '../sim/geometry.ts';
import { blocked } from '../sim/terrain.ts';
import type { Vec } from '../sim/types.ts';
import type { World } from '../sim/world.ts';
import { ATLAS, DEPTH, PX } from './art.ts';
import type { ShowName } from './fx.ts';
import { Sunbeam } from './scenes.ts';
import type { Stage } from './stage.ts';

/** Somebody in a scene. Tuna counts, and so does anyone the level put there. */
export interface Actor {
  /** Feet, in tiles. */
  at: Vec;
  /** Height off the ground, in pixels. */
  z: number;
  faces: 1 | -1;
  /** How far above the feet a speech bubble goes, in pixels. */
  tall: number;
  /** Frames to loop through, and how fast. */
  frames: string[];
  fps: number;
  spin: number;
  /** In front of everything. */
  top: boolean;
  image: Phaser.GameObjects.Image | null;
  shadow: Phaser.GameObjects.Image | null;
}

export interface Cues {
  bubble: (text: string, at: () => Vec, seconds: number, loud: boolean) => void;
  sound: (name: string, gain?: number, rate?: number) => void;
  /** Where the camera should look, or null for the usual. */
  focus: (at: Vec | null) => void;
}

/** What each part of the cast looks like: frames for standing and for getting about, and their height. */
const CAST: Record<string, { still: string[]; move: string[]; fps: number; tall: number; foot: number }> = {
  crumb: { still: ['crumb_idle_0', 'crumb_idle_1'], move: ['crumb_run_0', 'crumb_run_1', 'crumb_run_2', 'crumb_run_3'], fps: 14, tall: 22, foot: 21 / 24 },
  icarus: { still: ['icarus_sit_0'], move: ['icarus_run_0', 'icarus_run_1'], fps: 11, tall: 44, foot: 46 / 52 },
  duchess: { still: ['duchess_sit_0', 'duchess_sit_1'], move: ['duchess_move_0', 'duchess_move_1', 'duchess_move_2', 'duchess_move_3'], fps: 11, tall: 40, foot: 38 / 44 },
  vase: { still: ['vase_0'], move: ['vase_0'], fps: 1, tall: 26, foot: 0.94 },
  cushion: { still: ['cushion'], move: ['cushion'], fps: 1, tall: 10, foot: 0.7 },
  hand: { still: ['hand_open'], move: ['hand_open'], fps: 1, tall: 100, foot: 0.86 },
};
for (const coat of ['ginger', 'black', 'grey', 'cream', 'brown']) CAST[coat] = { still: [`kit_${coat}_sit_0`, `kit_${coat}_sit_1`], move: [0, 1, 2, 3].map((i) => `kit_${coat}_run_${i}`), fps: 14, tall: 20, foot: 21 / 24 };

interface Task {
  /** Seconds in. Returns true once it's done. */
  step: (t: number, dt: number) => boolean;
  /** Jumps to how it ends. */
  finish: () => void;
  t: number;
  done: () => void;
}

/**
 * Runs a scene. Scripts are plain async functions: walk here, say this, wait a bit. Skipping one doesn't stop it, it
 * makes everything in it take no time, so whatever the scene was going to change still changes.
 */
export class Director {
  readonly stage: Stage;
  readonly world: World;
  readonly tuna: Actor;
  private readonly cues: Cues;
  private readonly actors: Actor[] = [];
  private tasks: Task[] = [];
  private beams: Sunbeam[] = [];
  private clock = 0;
  hurry = false;

  constructor(stage: Stage, world: World, cues: Cues) {
    this.stage = stage;
    this.world = world;
    this.cues = cues;
    // The story is about whoever's hosting. Everyone else is in it as a friend.
    const hero = world.heroes[0]!;
    this.tuna = { at: hero.at, z: 0, faces: 1, tall: 30, frames: [], fps: 1, spin: 0, top: false, image: null, shadow: null };
    Object.assign(hero, { vel: { x: 0, y: 0 }, swing: null, dash: null, napping: false });
  }

  // ---- putting people on

  add(name: string, at: Vec, faces: 1 | -1 = 1): Actor {
    const { still, fps, tall, foot } = CAST[name]!;
    const actor: Actor = {
      at: { ...at }, z: 0, faces, tall, frames: still, fps: Math.min(fps, 2.4), spin: 0, top: name === 'hand',
      image: this.stage.add.image(0, 0, ATLAS, still[0]).setOrigin(0.5, foot), shadow: this.stage.add.image(0, 0, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(name === 'icarus' || name === 'duchess' ? 1 : 0.7),
    };
    this.actors.push(actor);
    this.place(actor);
    return actor;
  }

  /** Someone who's already standing there. */
  person(id: string, tall: number): Actor {
    const { at } = this.world.realm.people.find((p) => p.id === id)!;
    return { at, z: 0, faces: 1, tall, frames: [], fps: 1, spin: 0, top: false, image: null, shadow: null };
  }

  drop(actor: Actor): void {
    actor.image?.destroy();
    actor.shadow?.destroy();
    actor.image = actor.shadow = null;
    this.actors.splice(this.actors.indexOf(actor), 1);
  }

  beam(at: Vec, fade = 0, strength = 1): Sunbeam {
    const beam = new Sunbeam(this.stage, at, this.hurry ? 0 : fade, strength);
    this.beams.push(beam);
    return beam;
  }

  /** The nearest free spot to where someone would like to stand. */
  clear(want: Vec, r = 0.6): Vec {
    const { terrain, foes, realm } = this.world;
    const free = (p: Vec): boolean => !blocked(terrain, p, r) && !foes.some((f) => f.hp > 0 && dist(f.at, p) < f.r + 0.9);
    // Preferably not behind a tree.
    const seen = (p: Vec): boolean => !realm.props.some((q) => Math.abs(q.at.x - p.x) < 2.2 && q.at.y > p.y && q.at.y < p.y + 3.6);
    for (const fussy of [true, false]) for (let d = 0; d < 6; d += 0.5) for (let k = 0; k < 12; k++) { const p = { x: want.x + Math.cos(k * 0.52) * d, y: want.y + Math.sin(k * 0.52) * d }; if (free(p) && (!fussy || seen(p))) return p; }
    return want;
  }

  // ---- things they do

  private run(step: Task['step'], finish: () => void): Promise<void> {
    if (this.hurry) { finish(); return Promise.resolve(); }
    return new Promise((done) => { this.tasks.push({ step, finish, t: 0, done }); });
  }

  wait(seconds: number): Promise<void> {
    return this.run((t) => t >= seconds, () => {});
  }

  /** One bubble, for as long as it takes to read. */
  say(who: Actor, text: string, loud = false): Promise<void> {
    if (this.hurry) return Promise.resolve();
    const seconds = 1.05 + text.length * 0.045;
    this.cues.bubble(text, () => this.stage.toPage(who.at, who.tall + who.z), seconds, loud);
    if (who === this.tuna) this.sound('meow', loud ? 1 : 0.6, loud ? 0.85 : 1.1);
    return this.wait(seconds);
  }

  look(at: Vec | null): void {
    this.cues.focus(at);
  }

  face(who: Actor, at: Vec): void {
    if (who === this.tuna) this.world.heroes[0]!.heading = angleTo(who.at, at);
    else who.faces = at.x < who.at.x ? -1 : 1;
  }

  /** Runs or walks to a spot, in tiles a second. `hop` is for those who bounce. */
  walk(who: Actor, to: Vec, speed: number, hop = 0): Promise<void> {
    const from = { ...who.at }, seconds = Math.max(0.05, dist(from, to) / speed), hero = this.world.heroes[0]!;
    this.face(who, to);
    const name = this.nameOf(who);
    if (name) { who.frames = CAST[name]!.move; who.fps = CAST[name]!.fps; }
    const end = (): void => {
      Object.assign(who.at, to);
      who.z = 0;
      if (who === this.tuna) hero.vel = { x: 0, y: 0 };
      if (name) { who.frames = CAST[name]!.still; who.fps = 2.4; }
    };
    return this.run((t) => {
      const k = Math.min(1, t / seconds);
      who.at.x = lerp(from.x, to.x, k);
      who.at.y = lerp(from.y, to.y, k);
      if (hop) who.z = Math.abs(Math.sin(t * 9)) * hop;
      // The cat's own picture works out its legs from how fast he's going.
      if (who === this.tuna) { hero.prev = { ...hero.at }; hero.vel = { x: (to.x - from.x) / seconds, y: (to.y - from.y) / seconds }; }
      if (k < 1) return false;
      end();
      return true;
    }, end);
  }

  /** Changes numbers on something over time, easing in, out or neither. */
  move<T extends object>(thing: T, to: Partial<Record<keyof T, number>>, seconds: number, ease: 'in' | 'out' | 'none' = 'none'): Promise<void> {
    const from = Object.fromEntries(Object.keys(to).map((k) => [k, (thing as Record<string, number>)[k]!]));
    const set = (k: number): void => { for (const [key, end] of Object.entries(to) as [string, number][]) (thing as Record<string, number>)[key] = lerp(from[key]!, end, k); };
    return this.run((t) => { const k = Math.min(1, t / seconds); set(ease === 'in' ? k ** 2.2 : ease === 'out' ? 1 - (1 - k) ** 2.2 : k); return k >= 1; }, () => set(1));
  }

  pose(who: Actor, frames: string[], fps = 2.4): void {
    who.frames = frames;
    who.fps = fps;
  }

  // ---- noise and light. None of it happens in a scene that's being skipped.

  sound(name: string, gain?: number, rate?: number): void {
    if (!this.hurry) this.cues.sound(name, gain, rate);
  }

  show(name: ShowName, at: Vec, o: Parameters<Stage['fx']['show']>[2] = {}): void {
    if (!this.hurry) this.stage.fx.show(name, at, o);
  }

  burst(at: Vec, count: number, tints: number[], o: Parameters<Stage['fx']['burst']>[3] = {}): void {
    if (!this.hurry) this.stage.fx.burst(at, count, tints, o);
  }

  thump(at: Vec, size: number): void {
    if (this.hurry) return;
    this.stage.jolt(size);
    this.stage.lens.wave(at.x * PX, at.y * PX - 6, size * 18, size, 0.5);
    this.stage.fx.ripple(at, size * 0.4, 0xffe8b0, 0.4);
    this.stage.fx.burst(at, 18, [0xd9c39c, 0xffffff, 0x8a6448], { speed: 90, up: 60, gravity: 160, life: 0.8 });
  }

  hearts(at: Vec, n = 6): void {
    this.burst(at, n, [0xff7aa8, 0xffc0d8, 0xffffff], { speed: 26, up: 50, gravity: -12, life: 1.3, lift: 18, sprite: 'heart' });
  }

  /** Fish for the road. */
  fish(at: Vec, n: number): void {
    for (let i = 0; i < n; i++) this.world.pickups.push({ at: { x: at.x + (i - (n - 1) / 2) * 0.7, y: at.y + (i % 2) * 0.4 }, age: 0 });
  }

  // ---- keeping it going

  private nameOf(who: Actor): string | null {
    const frame = who.image?.frame.name;
    return frame ? Object.keys(CAST).find((n) => frame.startsWith(n) || frame.startsWith(`kit_${n}`)) ?? null : null;
  }

  private place(a: Actor): void {
    if (!a.image) return;
    a.image.setFrame(a.frames[Math.floor(this.clock * a.fps) % a.frames.length]!).setFlipX(a.faces < 0).setAngle(a.spin).setPosition(a.at.x * PX, a.at.y * PX - a.z).setDepth(a.top || a.z > 60 ? DEPTH.effects - 0.4 : DEPTH.standing(a.at.y * PX));
    a.shadow!.setPosition(a.at.x * PX, a.at.y * PX).setAlpha(Math.max(0.15, 1 - a.z / 160));
  }

  /** Called once a frame, before the stage draws. */
  tick(dt: number): void {
    this.clock += dt;
    const hero = this.world.heroes[0]!;
    hero.prev = { ...hero.at };
    for (const task of [...this.tasks]) {
      task.t += dt;
      if (!task.step(task.t, dt)) continue;
      this.tasks.splice(this.tasks.indexOf(task), 1);
      task.done();
    }
    for (const a of this.actors) this.place(a);
    this.stage.extras = this.actors.map((a) => ({ x: a.at.x * PX, y: a.at.y * PX }));
  }

  skip(): void {
    this.hurry = true;
    for (const task of this.tasks.splice(0)) { task.finish(); task.done(); }
  }

  /** Sends everyone home. */
  close(): void {
    for (const a of [...this.actors]) this.drop(a);
    for (const b of this.beams) b.destroy();
    this.stage.extras = [];
    this.world.heroes[0]!.vel = { x: 0, y: 0 };
    this.world.heroes[0]!.prev = { ...this.world.heroes[0]!.at };
  }
}
