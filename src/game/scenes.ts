import Phaser from 'phaser';
import type { Coat, Vec } from '../sim/types.ts';
import type { World } from '../sim/world.ts';
import { Follower } from './actors.ts';
import { ATLAS, DEPTH, PX } from './art.ts';
import type { Stage } from './stage.ts';

/** The sunbeam itself: a leaning shaft of light, a warm patch on the floor, and dust. */
export class Sunbeam {
  private readonly parts: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image)[];
  private readonly dust: Phaser.Time.TimerEvent;

  constructor(stage: Stage, at: Vec, fadeIn = 0, strength = 1) {
    const [x, y] = [at.x * PX, at.y * PX];
    const shaft = stage.add.graphics().setDepth(DEPTH.rays + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    for (const [wide, alpha] of [[30, 0.1], [22, 0.11], [13, 0.12]] as const) shaft.fillGradientStyle(0xffe6a0, 0xffe6a0, 0xffc45c, 0xffc45c, alpha * 0.55 * strength, alpha * 0.55 * strength, alpha * strength, alpha * strength).fillPoints([new Phaser.Math.Vector2(x + 96 - wide * 0.6, y - 230), new Phaser.Math.Vector2(x + 96 + wide * 0.6, y - 230), new Phaser.Math.Vector2(x + wide, y + 2), new Phaser.Math.Vector2(x - wide, y + 2)], true);
    const patch = stage.add.graphics().setDepth(DEPTH.floor + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    for (const [r, a] of [[34, 0.09], [27, 0.1], [18, 0.1]] as const) patch.fillStyle(0xffc45c, a * strength).fillEllipse(x, y, r * 2, r * 1.05);
    this.parts = [shaft, patch];
    if (fadeIn > 0) for (const p of this.parts) stage.tweens.add({ targets: p.setAlpha(0), alpha: 1, duration: fadeIn * 1000 });
    this.dust = stage.time.addEvent({ delay: 90, loop: true, callback: () => { const t = Math.random(); stage.fx.bit('dot', x + t * 90 + (Math.random() - 0.5) * 34, y - t * 210, { vx: -4, vy: 7, life: 1.6, tint: 0xfff2c0, add: true, scale: Math.random() > 0.7 ? 2 : 1 }); } });
  }

  destroy(): void {
    this.dust.destroy();
    for (const p of this.parts) p.destroy();
  }
}

export interface Cues {
  say: (text: string, loud: boolean) => void;
  sound: (name: string, gain?: number, rate?: number) => void;
  done: () => void;
}

/**
 * How it starts. No words: a cat asleep in a sunbeam, and then a very large hand. Returns a way to skip it.
 */
export function theft(stage: Stage, w: World, cues: Cues): () => void {
  const hero = w.heroes[0]!;
  const home = { x: w.realm.start.x, y: w.realm.start.y + 0.6 };
  Object.assign(hero, { at: { ...home }, prev: { ...home }, napping: true, heading: 0 });
  stage.shade = 0xd9b0a8;
  stage.snap({ x: home.x, y: home.y - 1.5 });
  const [x, y] = [home.x * PX, home.y * PX];
  let beam: Sunbeam | null = new Sunbeam(stage, home);
  const hand = stage.add.image(x + 14, y - 250, ATLAS, 'hand_open').setOrigin(0.5, 0.86).setDepth(DEPTH.effects - 0.3);
  const shadow = stage.add.graphics().setDepth(DEPTH.rays - 0.5);
  const stolen = stage.add.image(0, 0, ATLAS, 'glow_small').setTint(0xffd070).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.effects - 0.2).setVisible(false);
  const timers: Phaser.Time.TimerEvent[] = [];
  const at = (seconds: number, act: () => void): void => { timers.push(stage.time.delayedCall(seconds * 1000, act)); };
  let over = false;
  const end = (): void => {
    if (over) return;
    over = true;
    for (const t of timers) t.destroy();
    stage.tweens.killTweensOf([hand, stolen]);
    beam?.destroy();
    for (const thing of [hand, shadow, stolen]) thing.destroy();
    stage.shade = null;
    hero.napping = false;
    cues.done();
  };
  const gloom = { a: 0 };
  at(1.5, () => {
    cues.sound('boom', 0.5, 0.6);
    stage.tweens.add({ targets: hand, y: y - 8, duration: 950, ease: 'Cubic.easeIn' });
    stage.tweens.add({ targets: gloom, a: 0.42, duration: 900, onUpdate: () => shadow.clear().fillStyle(0x140f28, gloom.a).fillEllipse(x, y, 40 + gloom.a * 120, 20 + gloom.a * 58) });
  });
  at(2.55, () => {
    hand.setFrame('hand_shut');
    beam?.destroy();
    beam = null;
    stage.jolt(9);
    stage.flash = 0.16;
    stage.lens.kick(0.05, 0.8);
    stage.lens.wave(x, y - 20, 160, 10, 0.7);
    stage.fx.show('stars', home, { life: 0.6, scale: 1.3, lift: 10, tint: 0xffd070 });
    stage.fx.burst(home, 26, [0xffe08a, 0xfff6c0, 0xffb43c], { speed: 120, up: 60, gravity: 40, life: 1, sprite: 'star', add: true });
    cues.sound('chest', 0.9);
    cues.sound('level', 0.6, 0.8);
    stolen.setVisible(true).setPosition(hand.x, hand.y - 6);
    stage.shade = 0x9080a8;
  });
  at(3, () => {
    cues.sound('dash', 0.7, 0.6);
    stage.tweens.add({ targets: hand, y: y - 330, duration: 800, ease: 'Cubic.easeIn' });
    stage.tweens.add({ targets: stolen, y: y - 336, duration: 800, ease: 'Cubic.easeIn' });
    stage.tweens.add({ targets: gloom, a: 0, duration: 700, onUpdate: () => shadow.clear().fillStyle(0x140f28, gloom.a).fillEllipse(x, y, 40 + gloom.a * 120, 20 + gloom.a * 58) });
  });
  at(3.9, () => { hero.napping = false; cues.say('?', false); cues.sound('meow', 0.5, 1.15); });
  at(4.9, () => { hero.heading = -Math.PI / 2; cues.say('...', false); });
  at(6, () => {
    hero.heading = 0.3;
    cues.say('MEOW!', true);
    cues.sound('meow', 1, 0.8);
    cues.sound('roar', 0.45, 1.1);
    stage.jolt(9);
    stage.lens.kick(0.09, 1.2);
    stage.lens.wave(x, y - 8, 220, 14, 0.9);
    stage.fx.show('ember', home, { life: 0.6, scale: 1.8 });
    stage.shade = null;
  });
  at(7.5, end);
  return end;
}

/**
 * How it ends. Room for one more, and then for another sixteen. Everyone he let out turns up, finds a warm bit, and
 * goes to sleep. Returns a way to clear them off again.
 */
export function pile(stage: Stage, at: Vec, kittens: Coat[], sound: Cues['sound']): () => void {
  const { sun } = stage;
  const [x, y] = [at.x * PX, at.y * PX];
  const crowd = ['crumb', ...kittens.map((c) => `kit_${c}`)].map((name, i, all) => {
    // Two rows of a half circle, so nobody lies on top of the hero.
    const row = i % 2, n = Math.ceil((all.length - row) / 2), a = -0.3 + (n > 1 ? Math.floor(i / 2) / (n - 1) : 0.5) * (Math.PI + 0.6), reach = row ? 68 : 40;
    return { who: new Follower(stage, name, { x: x + (i % 2 ? 230 : -230), y: y + 20 + (i % 5) * 16 }, sun), to: { x: x + Math.cos(a) * reach, y: y + 5 + Math.sin(a) * reach * 0.46 }, after: 0.4 + i * 0.32, down: false };
  });
  const her = stage.add.image(x + 230, y + 4, ATLAS, 'duchess_move_0').setOrigin(0.5, 38 / 44).setFlipX(true);
  let t = 0;
  const step = (_time: number, ms: number): void => {
    const dt = Math.min(ms, 50) / 1000;
    t += dt;
    for (const c of crowd) {
      if (t < c.after) { c.who.put(c.who.at, dt); continue; }
      if (c.down) { c.who.put(c.to, dt, 'nap'); if (Math.random() < dt * 0.25) stage.fx.bit('z', c.to.x + 4, c.to.y - 12, { vx: 6, vy: -12, life: 1.5, tint: 0xffffff }); continue; }
      c.who.chase(c.to, dt, 0);
      if (Math.hypot(c.who.at.x - c.to.x, c.who.at.y - c.to.y) > 1.5) continue;
      c.down = true;
      if (Math.random() < 0.5) sound('meow', 0.2, 1.9);
    }
    // She's only stopping for a minute.
    const k = Math.min(1, Math.max(0, (t - 1.6) / 3.2));
    const [hx, moving] = [x + 230 - 134 * (1 - (1 - k) ** 1.6), k > 0 && k < 1];
    her.setPosition(hx, y + 4).setDepth(DEPTH.standing(y + 4)).setFrame(moving ? `duchess_move_${Math.floor(t * 10) % 4}` : k < 1 ? 'duchess_move_0' : t < 6 ? `duchess_sit_${Math.floor(t * 2) % 2}` : 'duchess_stun_0');
  };
  stage.events.on('update', step);
  return () => {
    stage.events.off('update', step);
    for (const c of crowd) c.who.destroy();
    her.destroy();
  };
}
