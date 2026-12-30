import { HERO } from '../sim/tuning.ts';
import type { BossKind, FoeKind, SimEvent, Vec, ZoneLook } from '../sim/types.ts';
import { bossOf, type World } from '../sim/world.ts';
import { SLASH } from './actors.ts';
import { PX } from './art.ts';
import { SHOT_GLOW } from './marks.ts';
import type { Stage } from './stage.ts';

/** What each creature is made of, for when it comes apart. */
const BITS: Record<FoeKind, number[]> = {
  pot: [0xc86a3c, 0xec9558, 0x8f3f2c], snake: [0x6fd08a, 0x2f8a5b, 0xff7fb0], bones: [0xf0e6d0, 0xcdbda4, 0xb8323f], shade: [0xa5f2dc, 0x4fc8b8, 0xffffff], harpy: [0xe58fae, 0xb0558a, 0xe8a23c],
  cherub: [0xffffff, 0xffd766, 0xffc9a8], statue: [0xb9b3d2, 0xe5b040, 0x8d86ac], satyr: [0x7a4a34, 0xe0a070, 0x7fb562], hedge: [0x4a8a48, 0x86bf5a, 0xe8486a], ember: [0xff8a2c, 0xffd04a, 0xe8402c], golem: [0xc8843c, 0xf4c468, 0x7a7a90],
  crab: [0xf0603c, 0xff9a6a, 0xffe0c0], bee: [0xffd24a, 0x3a2a2c, 0xffffff], bat: [0x7a5aa8, 0xb08ae0, 0x3a2a5c], book: [0xfff6e2, 0xb8323f, 0xffd76a],
};
const PUFFS = ['puff_1', 'puff_2', 'puff_3'];

/** Turns one thing the rules say happened into light, noise and flying bits. */
export function react(stage: Stage, e: SimEvent, w: World): void {
  const { fx, lens } = stage;
  const wave = (at: Vec, r: number, power: number, life?: number): void => lens.wave(at.x * PX, at.y * PX - 6, r * PX, power, life);
  switch (e.type) {
    case 'swing': {
      const last = e.stage === 2;
      if (e.weapon === 'fork') for (const s of [-0.14, 0, 0.14]) fx.bolt(e.at, { x: e.at.x + Math.cos(e.angle + s) * e.reach, y: e.at.y + Math.sin(e.angle + s) * e.reach }, 0xffe45c, 0.14);
      else if (e.weapon === 'bow') fx.bit(['puff_2', 'puff_3'], (e.at.x + Math.cos(e.angle) * 0.6) * PX, (e.at.y + Math.sin(e.angle) * 0.6) * PX - 8, { life: 0.2, tint: 0xd8ff9a, add: true });
      else if (e.weapon === 'wand') fx.show('ring', { x: e.at.x + Math.cos(e.angle) * 0.8, y: e.at.y + Math.sin(e.angle) * 0.8 }, { life: 0.2, scale: last ? 0.9 : 0.5, tint: 0xd89aff });
      else if (e.weapon !== 'yarn') fx.slash(e.at, e.angle, e.reach * 0.98, e.arc, SLASH[e.weapon], e.stage % 2 === 0 ? 1 : -1, last ? 0.27 : 0.19);
      if (!['yarn', 'bow', 'wand'].includes(e.weapon)) {
        const cut = stage.grass.mow(e.at, e.angle, e.reach, Math.max(0.5, e.arc));
        for (const at of cut.slice(0, 9)) fx.burst(at, 2, stage.clippings, { angle: e.angle, spread: 1.6, speed: 70, up: 34, gravity: 90, life: 0.8, lift: 4, sprite: 'leaf' });
      }
      if (last && !['bow', 'wand'].includes(e.weapon)) { stage.jolt(2); fx.show('ring', { x: e.at.x + Math.cos(e.angle) * e.reach * 0.7, y: e.at.y + Math.sin(e.angle) * e.reach * 0.7 }, { life: 0.22, tint: SLASH[e.weapon][1], scale: 0.9 }); }
      break;
    }
    case 'special': {
      stage.jolt(6);
      stage.flash = 0.16;
      lens.kick(0.05, 0.6);
      wave(e.at, 6, 7, 0.55);
      fx.ripple(e.at, 3, SLASH[e.weapon][1], 0.4);
      stage.grass.mow(e.at, 0, 3, Math.PI);
      if (e.weapon === 'opener') for (let i = 0; i < 7; i++) stage.time.delayedCall(i * 120, () => { fx.slash(w.hero.at, i * 1.9, 2.4, 2.6, SLASH.opener, 1, 0.24); fx.show('whirl', w.hero.at, { life: 0.3, scale: 1.5 + i * 0.05 }); });
      if (e.weapon === 'herring') { fx.show('ice', e.at, { life: 0.5, scale: 1.5, tint: 0x9adfff }); fx.show('cross', e.at, { life: 0.4, scale: 1.6 }); fx.ripple(e.at, 4.6, 0xa8e4f4, 0.45); }
      if (e.weapon === 'pan') fx.show('whirl', e.at, { life: 0.5, scale: 2.4, tint: 0xffa050 });
      if (e.weapon === 'bow') for (let i = 0; i < 16; i++) fx.bit('quill', e.at.x * PX + (Math.random() - 0.5) * 14, e.at.y * PX - 12, { vx: (Math.random() - 0.5) * 90, vy: -420 - Math.random() * 160, life: 0.5, angle: -Math.PI / 2 });
      if (e.weapon === 'wand') { fx.show('nova', e.at, { life: 0.8, scale: 2.2, tint: 0xd89aff }); fx.show('stars', e.at, { life: 0.7, scale: 1.8, tint: 0xf0d0ff }); fx.ripple(e.at, 4.6, 0xd89aff, 0.5); }
      if (e.weapon === 'fork') fx.show('stars', e.at, { life: 0.5, scale: 1.4, tint: 0xffe45c });
      break;
    }
    case 'hurtFoe':
      if (e.big) fx.number(e.at, String(e.amount), 0xffd24a, 2);
      fx.burst(e.at, e.big ? 14 : 7, [0xffffff, 0xffe08a, 0xff9a4a], { angle: e.angle, spread: 1.3, speed: e.big ? 170 : 110, lift: 12, life: 0.34, add: true });
      fx.show('ring', e.at, { life: e.big ? 0.26 : 0.17, scale: e.big ? 0.9 : 0.5, lift: 12 });
      if (e.big) { fx.show('spark', e.at, { life: 0.3, scale: 1.1, lift: 22 }); stage.jolt(3.5); lens.kick(0.012, 0.14); wave(e.at, 2.2, 2.6, 0.28); }
      break;
    case 'foeDown': {
      const bits = BITS[e.kind as FoeKind] ?? [0xffffff, 0xffe08a];
      fx.burst(e.at, 22, bits, { speed: 130, up: 70, gravity: 280, life: 0.9, sprite: ['shard'] });
      fx.burst(e.at, 8, [0xffffff, 0xffe8b0], { speed: 46, up: 30, gravity: -30, life: 0.7, sprite: PUFFS });
      fx.show('puff', e.at, { life: 0.36, scale: 1.1, add: false, lift: 12 });
      fx.ripple(e.at, 1.6, 0xffe8b0, 0.3);
      fx.orbsFrom(e.at, 6, 0x9affc8);
      wave(e.at, 2, 2.4, 0.3);
      stage.jolt(3);
      break;
    }
    case 'hurtHero':
      fx.burst(e.at, 14, [0xff5a4a, 0xffffff, 0xff9a8a], { speed: 120, add: true });
      fx.show('ember', e.at, { life: 0.35, scale: 0.8 });
      stage.jolt(6);
      stage.flash = -0.24;
      lens.kick(0.02, 1);
      break;
    case 'heroDown': stage.jolt(10); lens.kick(0.08, 1.4); wave(w.hero.at, 7, 8, 0.8); fx.show('petal', w.hero.at, { life: 0.8, scale: 1.2 }); break;
    case 'saved': fx.ripple(w.hero.at, 5, 0xffe08a, 0.6); fx.show('stars', w.hero.at, { life: 0.6, scale: 1.3 }); stage.flash = 0.3; wave(w.hero.at, 6, 6); break;
    case 'dash': fx.burst(e.at, 9, [0xffffff, 0xe8dcc8], { angle: e.angle + Math.PI, spread: 1, speed: 60, up: 8, gravity: 0, life: 0.4, lift: 1, sprite: PUFFS }); break;
    case 'clang': fx.show('cross', e.at, { life: 0.3, scale: 0.8 }); fx.burst(e.at, 12, [0xffffff, 0xffe08a], { angle: e.angle, spread: 1, speed: 180, add: true, sprite: 'star' }); stage.jolt(4); wave(e.at, 3, 4, 0.3); break;
    case 'pop': fx.burst(e.at, 7, [SHOT_GLOW[e.look], 0xffffff], { speed: 70, gravity: 0, life: 0.28, add: true }); fx.show('ring', e.at, { life: 0.18, scale: 0.4, tint: SHOT_GLOW[e.look] }); break;
    case 'boom': boom(stage, e.at, e.look, e.r, w.zones.some((z) => z.mine && z.at.x === e.at.x && z.at.y === e.at.y)); break;
    case 'blink': for (const at of [e.from, e.to]) { fx.burst(at, 10, [0xa5f2dc, 0x4fc8b8, 0xffffff], { speed: 50, gravity: -40, up: 10, life: 0.5, add: true }); fx.show('wisp', at, { life: 0.4, scale: 0.8, tint: 0x9affea }); } break;
    case 'zap': fx.bolt(e.from, e.to, 0xffe45c, 0.24); fx.show('spark', e.to, { life: 0.25, tint: 0xffe45c }); break;
    case 'vase':
      fx.burst(e.at, 16, [0xc86a3c, 0xec9558, 0x3f8a96, 0xfbe6bc], { speed: 110, up: 70, gravity: 300, life: 0.8, sprite: 'shard' });
      fx.burst(e.at, 5, [0xffe08a], { speed: 30, up: 30, gravity: -20, life: 0.6, sprite: 'star', add: true });
      fx.orbsFrom(e.at, 2, 0xffe08a);
      stage.jolt(1.5);
      break;
    case 'chest':
      fx.burst(e.at, 34, [0xffe08a, 0xffffff, 0xf2c14e], { speed: 110, up: 110, gravity: 170, life: 1.2, sprite: 'star', add: true });
      fx.show('nova', e.at, { life: 0.9, scale: 1.5, lift: 14 });
      fx.show('stars', e.at, { life: 1.1, scale: 1.2, lift: 20 });
      wave(e.at, 6, 5, 0.7);
      stage.flash = 0.22;
      break;
    case 'treat':
      fx.show('stars', e.at, { life: 0.9, scale: 1.1 });
      fx.show('cross', e.at, { life: 0.5, scale: 1.2, tint: 0xffe08a });
      fx.burst(e.at, 26, [0xffd24a, 0xfff6c0, 0xffffff], { speed: 90, up: 80, gravity: 60, life: 1.1, sprite: 'star', add: true });
      wave(e.at, 5, 5, 0.6);
      stage.flash = 0.2;
      break;
    case 'post': fx.burst(e.at, 18, [0x9affb0, 0xffffff, 0xffe08a], { speed: 40, up: 70, gravity: -30, life: 1, sprite: 'star', add: true }); fx.show('stars', w.hero.at, { life: 0.8, scale: 1 }); fx.ripple(e.at, 3, 0x9affb0, 0.6); break;
    case 'floored': fx.show('petal', e.at, { life: 0.7, scale: 1 }); wave(e.at, 5, 6, 0.6); stage.jolt(9); break;
    case 'revived': fx.show('stars', e.at, { life: 0.7, scale: 1.2 }); fx.burst(e.at, 14, [0xff7aa8, 0xffffff], { speed: 40, up: 60, gravity: -10, life: 1.2, sprite: 'heart' }); fx.ripple(e.at, 3, 0xffe08a, 0.5); break;
    case 'heal': fx.number(e.at, `+${e.amount}`, 0x8af0a0, 2); fx.burst(e.at, 10, [0x8af0a0, 0xf0d0ff], { speed: 30, up: 50, gravity: -20, life: 0.8, sprite: 'star', add: true }); break;
    case 'lit': fx.burst(e.at, 12, [0xffe08a, 0xffffff], { speed: 30, up: 60, gravity: -20, life: 0.9, lift: 20, sprite: 'star', add: true }); fx.show('ring', e.at, { life: 0.4, scale: 1.1, tint: 0xffe08a, lift: 18 }); break;
    case 'eat': fx.number(w.hero.at, `+${e.amount}`, 0x8af0a0, 2); fx.burst(w.hero.at, 12, [0x8af0a0, 0xffffff], { speed: 30, up: 50, gravity: -20, life: 0.8, sprite: 'star', add: true }); break;
    case 'level':
      stage.flash = 0.25;
      lens.kick(0.03, 0);
      fx.show('stars', w.hero.at, { life: 0.8, scale: 1.6 });
      fx.show('nova', w.hero.at, { life: 0.6, scale: 1.2 });
      fx.burst(w.hero.at, 34, [0xffe08a, 0xffffff, 0xffb43c], { speed: 130, up: 70, gravity: 100, life: 1, sprite: 'star', add: true });
      wave(w.hero.at, 7, 6, 0.6);
      break;
    case 'gate': fx.ripple(e.at, 4, 0xffe08a, 0.6); fx.show('cross', e.at, { life: 0.5, scale: 1.5, tint: 0xffe08a }); wave(e.at, 6, 5, 0.6); stage.jolt(5); break;
    case 'wave':
      for (const at of e.spots) { fx.ripple(at, 1.6, 0xff7a5a, 0.5); fx.show('burst', at, { life: 0.45, add: false, lift: 22, scale: 0.8 }); fx.burst(at, 14, [0x8a6448, 0xd9c39c, 0xffffff], { speed: 70, up: 70, gravity: 220, life: 0.8 }); }
      stage.jolt(6);
      break;
    case 'clash':
      fx.show('ring', e.at, { life: 0.3, scale: 1.2, tint: 0xffe08a, lift: 10 });
      fx.show('cross', e.at, { life: 0.3, scale: 0.8, lift: 12 });
      fx.ripple(e.at, 3.2, 0xffe08a, 0.35);
      wave(e.at, 3.6, 4, 0.35);
      stage.jolt(2.5);
      break;
    case 'freed':
      fx.burst(e.at, 20, [0xc9a24a, 0x8a6a3c, 0xffe6a0], { speed: 130, up: 80, gravity: 300, life: 0.8, sprite: 'shard' });
      fx.burst(e.at, 16, [0xff7aa8, 0xffc0d8, 0xffffff], { speed: 60, up: 70, gravity: -10, life: 1.5, sprite: 'heart' });
      fx.show('stars', e.at, { life: 0.9, scale: 1.3, lift: 14 });
      wave(e.at, 6, 6, 0.6);
      stage.flash = 0.2;
      stage.jolt(5);
      stage.follow(e.coat, e.at);
      break;
    case 'duelWon':
      stage.jolt(10);
      stage.flash = 0.25;
      lens.kick(0.08, 1.4);
      wave(e.at, 14, 12, 1);
      fx.show('nova', e.at, { life: 0.8, scale: 1.8, lift: 16 });
      fx.burst(e.at, 40, [0xffffff, 0xe8dcff, 0xffd76a], { speed: 150, up: 90, gravity: 60, life: 1.6, sprite: ['puff_1', 'puff_2'] });
      fx.orbsFrom(e.at, 24, 0xffe08a);
      break;
    case 'bossWake': stage.jolt(8); lens.kick(0.05, 0.8); wave(bossOf(w)!.at, 12, 9, 0.9); break;
    case 'bossPhase': { const { at } = bossOf(w)!; stage.jolt(10); stage.flash = 0.3; lens.kick(0.06, 1); wave(at, 14, 12, 1); fx.show('nova', at, { life: 0.7, scale: 2.6, lift: 30 }); fx.show('ember', at, { life: 0.8, scale: 2.4, lift: 30 }); break; }
    case 'bossStun': {
      const { at } = bossOf(w)!;
      fx.burst(at, 14, [0xffe08a, 0xffffff], { speed: 70, lift: 50, up: 30, gravity: 40, life: 1, sprite: 'star', add: true });
      if (e.why === 'mirror') { fx.show('ice', at, { life: 0.9, scale: 1.4, lift: 40 }); fx.burst(at, 10, [0xff7aa8, 0xffc0d8], { speed: 40, lift: 60, up: 30, gravity: -20, life: 1.4, sprite: 'heart' }); }
      if (e.why === 'wall') wave(at, 6, 8, 0.5);
      break;
    }
    case 'bossDown': bossDown(stage, e.at, e.kind); break;
    case 'leave': fx.show('stars', w.hero.at, { life: 0.8, scale: 1.8 }); fx.show('petal', w.hero.at, { life: 0.8, scale: 1.4 }); break;
    default:
  }
}

function boom(stage: Stage, at: Vec, look: ZoneLook, r: number, mine: boolean): void {
  const { fx, lens } = stage;
  const wave = (reach: number, power: number, life = 0.4): void => lens.wave(at.x * PX, at.y * PX, reach * PX, power, life);
  switch (look) {
    case 'bolt':
      if (r < 5) { fx.bolt({ x: at.x + 1, y: at.y - 10 }, at, 0xffe45c, 0.26); fx.show('spark', at, { life: 0.35, scale: 1.4, tint: 0xfff0a0, lift: 24 }); fx.show('cross', at, { life: 0.3, tint: 0xbcd4ff }); }
      fx.burst(at, 14, [0xfff6b0, 0xffe45c, 0x8fb0ff], { speed: 130, life: 0.4, add: true });
      stage.flash = Math.max(stage.flash, 0.12);
      wave(3, 4, 0.3);
      stage.jolt(3.5);
      break;
    case 'rock': case 'slam':
      fx.ripple(at, r * 1.15, 0xffe0b0, 0.35);
      // Dust all round the rim, so it's big without hiding whoever did it.
      for (let i = 0, n = Math.round(3 + r * 2); i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random(); fx.show(i % 2 ? 'puff' : 'burst', { x: at.x + Math.cos(a) * r * 0.85, y: at.y + Math.sin(a) * r * 0.7 }, { life: 0.4 + Math.random() * 0.15, scale: 0.4 + Math.random() * 0.25, add: false, lift: 10, depth: 10 + (at.y + Math.sin(a) * r * 0.7) * PX }); }
      fx.burst(at, 20, [0x8a6448, 0xd9c39c, 0xb99c74], { speed: 120, up: 80, gravity: 280, life: 0.7, lift: 2 });
      stage.grass.mow(at, 0, r, Math.PI);
      wave(r * 2.2, look === 'slam' ? 6 : 3.5);
      stage.jolt(look === 'slam' ? 7 : 3.5);
      break;
    case 'fire': fx.burst(at, r > 3 ? 16 : 6, [0xff6a2c, 0xffb43c, 0xfff0a0], { speed: 34, up: 50, gravity: -60, life: 0.6, lift: 2, add: true }); if (r < 3 && r > 0.9 && !mine) fx.show('puff', at, { life: 0.35, scale: r * 0.8, alpha: 0.8 }); break;
    case 'geyser':
      fx.show('blast', at, { life: 0.75, scale: 0.9, add: false, lift: 46 });
      fx.burst(at, 20, [0xff6a2c, 0xffd04a, 0xfff0a0], { speed: 50, up: 150, gravity: 260, life: 0.9, lift: 6, add: true });
      wave(3, 3);
      stage.jolt(3);
      break;
    case 'spikes': fx.sprout('trap_spikes_up', at, 0.5); fx.burst(at, 7, [0xeef4ff, 0xb99c74], { speed: 60, up: 40, life: 0.4 }); break;
    case 'thorn': fx.sprout('trap_thorn_up', at, 0.55); fx.burst(at, 9, [0x6aa84a, 0xff8ab8, 0x2c5a3a], { speed: 70, up: 50, life: 0.6, sprite: 'leaf' }); break;
    case 'quills':
      for (let i = 0; i < 3; i++) fx.bit('quill', (at.x + (Math.random() - 0.5) * r) * PX, (at.y + (Math.random() - 0.5) * r * 0.6) * PX - 8, { life: 0.5, angle: Math.PI / 2 + (Math.random() - 0.5) * 0.5, depth: 10 + at.y * PX });
      fx.burst(at, 6, [0xd8ff9a, 0xffffff], { speed: 70, up: 40, life: 0.35, add: true });
      stage.jolt(1.2);
      break;
    case 'magic':
      fx.show('nova', at, { life: 0.6, scale: r * 0.5, tint: 0xd89aff });
      fx.burst(at, 30, [0xd89aff, 0xffffff, 0xffe8a0], { speed: 190, up: 30, gravity: 0, life: 0.6, sprite: 'star', add: true });
      wave(r * 2, 8, 0.6);
      stage.jolt(6);
      break;
    case 'gaze': stage.flash = 0.14; lens.kick(0.02, 0.8); stage.jolt(3); break;
    case 'ring': stage.jolt(4); wave(r, 5, 0.9); break;
    default:
  }
}

function bossDown(stage: Stage, at: Vec, kind: BossKind): void {
  const { fx, lens } = stage;
  stage.jolt(14);
  // It happens in slow motion, so a little flash goes a long way.
  stage.flash = 0.22;
  lens.kick(0.12, 2);
  lens.wave(at.x * PX, at.y * PX - 20, 22 * PX, 16, 1.3);
  fx.show('nova', at, { life: 0.7, scale: 1.9, lift: 36, alpha: 0.7 });
  for (let i = 0; i < 8; i++) {
    stage.time.delayedCall(i * 150, () => {
      const spot = { x: at.x + (Math.random() - 0.5) * 3.6, y: at.y + (Math.random() - 0.5) * 2 };
      fx.show(i % 2 ? 'blast' : 'stars', spot, { life: 0.7, scale: 0.8 + Math.random() * 0.4, lift: 40, add: i % 2 === 0, alpha: 0.85 });
      fx.burst(spot, 14, [0xffe08a, 0xffffff, 0xff9a4a], { speed: 170, up: 90, life: 1.2, sprite: ['star', 'puff_2'] });
      lens.wave(spot.x * PX, spot.y * PX, 5 * PX, 5);
      stage.jolt(6);
    });
  }
  fx.orbsFrom(at, 34, kind === 'maureen' ? 0xff9ac0 : 0xffe08a);
}

/** How long the world should hold its breath for a hit, in seconds. */
export function hitStop(e: SimEvent): number {
  if (e.type === 'hurtFoe') return e.big ? 0.08 : 0.034;
  if (e.type === 'foeDown') return 0.075;
  if (e.type === 'clang') return 0.09;
  if (e.type === 'hurtHero') return 0.1;
  if (e.type === 'freed') return 0.12;
  if (e.type === 'duelWon') return 0.4;
  if (e.type === 'bossDown') return 0.6;
  if (e.type === 'saved') return HERO.mercy * 0.4;
  return 0;
}
