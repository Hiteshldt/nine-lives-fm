import Phaser from 'phaser';
import { isBoss, ringEdge, type Zone } from '../sim/combat.ts';
import { dist, lerp } from '../sim/geometry.ts';
import { hitsSolid } from '../sim/terrain.ts';
import type { ShotLook, Vec, ZoneLook } from '../sim/types.ts';
import { PARTY } from '../sim/tuning.ts';
import type { World } from '../sim/world.ts';
import type { HeroView } from './actors.ts';
import { DEPTH, PX } from './art.ts';
import type { Fx } from './fx.ts';

const ZONE: Record<ZoneLook, number> = { slam: 0xff5a3c, bolt: 0xffe45c, fire: 0xff8a3c, rock: 0xd99a6a, ring: 0xff7a5a, charge: 0xff5a3c, spikes: 0xff5a3c, thorn: 0xff4a8a, geyser: 0xff8a3c, gaze: 0xfff07a, quills: 0xb8f07a, magic: 0xc88aff };
export const SHOT_GLOW: Record<ShotLook, number> = { soul: 0x8affe8, arrow: 0xffc0d0, fire: 0xffb06a, spark: 0xcfe0ff, yarn: 0xffb0a0, shard: 0xffffff, venom: 0xb8ff6a, coal: 0xffa05a, letter: 0xd8c0ff, quill: 0xd8ff9a, magic: 0xd89aff };

/** Everything drawn on the floor to say "move". Warnings fill up, then go off. */
export function drawZones(fx: Fx, w: World, hero: Vec, time: number): void {
  for (const z of w.zones) {
    const color = z.mine ? (z.look === 'bolt' ? 0xffe45c : z.look === 'fire' ? 0xff8a3c : z.look === 'quills' || z.look === 'magic' ? ZONE[z.look] : 0x8fd8ff) : ZONE[z.look];
    const warning = z.warn > 0;
    const near = warning ? 1 - z.warn / z.warnFor : 1;
    const pulse = 0.5 + 0.5 * Math.sin(time * 22);
    if (z.look === 'gaze') drawGaze(fx, w, z, warning, near, pulse);
    else if (z.shape === 'circle') {
      if (warning && !z.mine) {
        fx.disc(z.at, z.r, color, 0.16 + near * 0.12);
        fx.disc(z.at, z.r * near, color, 0.28);
        fx.hoop(fx.floor, z.at, z.r, 0xffffff, 0.4 + pulse * 0.5, 2, 4);
        if (z.look === 'geyser' && Math.random() < near * 0.6) fx.bit('puff_3', (z.at.x + (Math.random() - 0.5) * z.r) * PX, (z.at.y + (Math.random() - 0.5) * z.r * 0.6) * PX, { life: 0.4, vy: -50, tint: 0xffb43c, add: true });
        if (z.look === 'rock') {
          const y = z.at.y * PX - z.warn * 260;
          fx.pen.fillStyle(0x5a4238, 1).fillRect(z.at.x * PX - 8, y - 14, 16, 14).fillStyle(0xb99c74, 1).fillRect(z.at.x * PX - 7, y - 13, 11, 6);
        }
      } else if (!warning) fx.disc(z.at, z.r, z.look === 'fire' || z.look === 'geyser' ? 0xffb43c : 0xffffff, 0.5 * (1 - z.live / z.liveFor));
      if ((z.look === 'fire' || z.look === 'geyser') && !warning && Math.random() < (z.mine ? 0.14 : 0.5)) fx.show('flame', { x: z.at.x + (Math.random() - 0.5) * z.r * 1.3, y: z.at.y + (Math.random() - 0.5) * z.r }, { life: 0.4, scale: 0.55 + Math.random() * 0.4, lift: 14, alpha: 0.85, depth: DEPTH.standing(z.at.y * PX) });
    } else if (z.shape === 'ring') {
      if (warning) fx.hoop(fx.floor, z.at, 0.6 + near, color, 0.8, 2, 4);
      else {
        const r = ringEdge(z);
        const fade = 1 - (z.live / z.liveFor) * 0.55;
        for (const [d, c, s] of [[0, 0xffffff, 3], [-0.18, color, 4], [-0.42, color, 3], [-0.7, color, 2]] as const) if (r + d > 0.2) fx.hoop(fx.floor, z.at, r + d, c, fade * (d === 0 ? 1 : 0.8 + d * 0.6), s, 4);
      }
    } else if (warning) {
      fx.lane(z.at, z.angle, z.r, z.width, color, 0.18 + near * 0.16);
      fx.lane(z.at, z.angle, z.r * near, z.width * 0.5, color, 0.24);
    } else if (z.look === 'bolt') fx.bolt(z.at, { x: z.at.x + Math.cos(z.angle) * z.r, y: z.at.y + Math.sin(z.angle) * z.r }, 0xffe45c, 0.08);
    else if (z.look === 'fire') {
      fx.lane(z.at, z.angle, z.r, z.width, 0xff8a3c, 0.6 * (1 - z.live / z.liveFor));
      for (let k = 0; k < 2; k++) { const d = Math.random() * z.r; fx.show('flame', { x: z.at.x + Math.cos(z.angle) * d, y: z.at.y + Math.sin(z.angle) * d }, { life: 0.4, scale: 0.7, lift: 14 }); }
    }
  }
  for (const s of w.shots) {
    if (s.look !== 'yarn') continue;
    const b = { x: s.at.x * PX, y: s.at.y * PX - 8 };
    fx.pen.fillStyle(0xf4524d, 0.95);
    const n = Math.ceil(dist(hero, b) / 2);
    for (let i = 0; i < n; i++) fx.pen.fillRect(Math.round(lerp(hero.x, b.x, i / n)), Math.round(lerp(hero.y - 8, b.y, i / n) + Math.sin((i / n) * Math.PI) * 5), 2, 1);
  }
}

/** Her stare, in strips. Each strip stops at the first thing in its way, so you can see what's safe. */
function drawGaze(fx: Fx, w: World, z: Zone, warning: boolean, near: number, pulse: number): void {
  const [ux, uy] = [Math.cos(z.angle), Math.sin(z.angle)];
  const strips = 9;
  for (let i = 0; i < strips; i++) {
    const side = ((i + 0.5) / strips) * 2 - 1;
    const from = { x: z.at.x - uy * side * z.width, y: z.at.y + ux * side * z.width };
    let far = 0.9;
    while (far < z.r && !hitsSolid(w.terrain, { x: from.x + ux * far, y: from.y + uy * far }, 0.02)) far += 0.25;
    if (warning) fx.lane(from, z.angle, far, z.width / strips, i % 2 ? 0xffe07a : 0xfff6c0, 0.14 + near * 0.3 + pulse * near * 0.12);
    else {
      const fade = 1 - z.live / z.liveFor;
      fx.lane(from, z.angle, far, z.width / strips, Math.abs(side) < 0.5 ? 0xffffff : 0xfff07a, 0.9 * fade);
      if (Math.random() < 0.5) fx.bit('star', (from.x + ux * far * Math.random()) * PX, (from.y + uy * far * Math.random()) * PX - 6, { life: 0.4, vy: -18, tint: 0xfff6c0, add: true });
    }
  }
}

/** Golden ropes of light until the room is clear. */
export function drawGates(fx: Fx, w: World, time: number): void {
  const bars = [...w.gates.filter((g) => !g.open), ...(w.arenaGate.some((s) => s.on) ? [w.gates.at(-1)!] : [])];
  for (const g of bars) {
    const n = Math.ceil((dist(g.from, g.to) * PX) / 3);
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = lerp(g.from.x, g.to.x, t) * PX;
        const y = lerp(g.from.y, g.to.y, t) * PX - 6 - k * 9 + Math.sin(time * 5 + i * 0.5 + k * 2) * 1.6;
        fx.pen.fillStyle(i % 3 === 0 ? 0xffffff : k === 1 ? 0xffb43c : 0xffe08a, 0.85).fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    }
    for (const end of [g.from, g.to]) fx.pen.fillStyle(0x8a5a2c, 1).fillRect(end.x * PX - 2, end.y * PX - 30, 5, 32).fillStyle(0xf2c868, 1).fillRect(end.x * PX - 2, end.y * PX - 30, 2, 32).fillRect(end.x * PX - 4, end.y * PX - 34, 9, 5);
  }
}

/** A gold arrow at his feet, pointing down the road. */
export function drawPointer(fx: Fx, w: World, hero: Vec, time: number, a: number): void {
  if (w.phase !== 'playing' || w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, w.hero.at) < 10)) return;
  const out = 30 + Math.sin(time * 5) * 3;
  const [x, y] = [hero.x + Math.cos(a) * out, hero.y - 8 + Math.sin(a) * out];
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  for (const [dx, dy, c] of [[1, 1, 0x1a1230], [0, 0, 0xffe08a]] as const) {
    fx.pen.fillStyle(c, 0.9).fillPoints([new Phaser.Math.Vector2(x + ux * 6 + dx, y + uy * 6 + dy), new Phaser.Math.Vector2(x - ux * 3 - uy * 5 + dx, y - uy * 3 + ux * 5 + dy), new Phaser.Math.Vector2(x - ux + dx, y - uy + dy), new Phaser.Math.Vector2(x - ux * 3 + uy * 5 + dx, y - uy * 3 - ux * 5 + dy)], true);
  }
}

/** A sliver of health over anything that's lost some. */
export function drawHealth(fx: Fx, w: World, height: (kind: string) => number): void {
  for (const f of w.foes) {
    if (f.hp <= 0 || f.hp >= f.maxHp || isBoss(f)) continue;
    const wide = f.champion ? 44 : f.elite ? 22 : 16;
    const [x, y] = [Math.round(f.at.x * PX - wide / 2), Math.round(f.at.y * PX - height(f.kind) * (f.champion ? 1.85 : f.elite ? 1.2 : 1) - 5)];
    fx.pen.fillStyle(0x140f28, 0.9).fillRect(x - 1, y - 1, wide + 2, 4).fillStyle(f.elite || f.champion ? 0xffc04a : 0xf0483e, 1).fillRect(x, y, Math.max(1, Math.round((wide * f.hp) / f.maxHp)), 2);
  }
}

/** Champions stand in a ring of their own importance. */
export function drawChampions(fx: Fx, w: World, time: number): void {
  for (const f of w.foes) {
    if (!f.champion || f.hp <= 0) continue;
    fx.disc(f.at, f.r * 1.5, 0xffb43c, 0.13 + 0.05 * Math.sin(time * 4));
    fx.hoop(fx.floor, f.at, f.r * 1.55 + Math.sin(time * 3) * 0.08, 0xffd76a, 0.85, 2, 6);
  }
}

/** One colour each, the same on everybody's screen. */
export const PLAYER_COLORS = [0xff6a5a, 0x7fe05a, 0xc08aff];

/** A bobbing arrow over each friend, one at the edge of the picture for anybody out of it, and a ring round anyone who needs a paw up. */
export function drawFriends(fx: Fx, w: World, cats: HeroView[], time: number, view: { x: number; y: number; w: number; h: number }): void {
  if (w.heroes.length < 2) return;
  for (const h of w.heroes) {
    if (h.gone) continue;
    const { x, y } = cats[h.id]!.at, color = PLAYER_COLORS[h.id]!;
    if (h.down) {
      const done = h.up / PARTY.revive;
      fx.hoop(fx.floor, { x: x / PX, y: y / PX }, 1.1, 0xffffff, 0.35 + 0.25 * Math.sin(time * 6), 2, 5);
      for (let k = 0; k < 40 * done; k++) { const a = (k / 40) * Math.PI * 2 - Math.PI / 2; fx.pen.fillStyle(color, 1).fillRect(Math.round(x + Math.cos(a) * 18) - 1, Math.round(y - 6 + Math.sin(a) * 18) - 1, 3, 3); }
      if (Math.sin(time * 5) > 0) fx.pen.fillStyle(0x140f28, 1).fillRect(x - 5, y - 40, 11, 15).fillStyle(color, 1).fillRect(x - 1, y - 38, 3, 7).fillRect(x - 1, y - 29, 3, 2);
    }
    if (h.id === w.me) continue;
    const [left, right, top, bottom] = [view.x + 12, view.x + view.w - 12, view.y + 40, view.y + view.h - 12];
    const away = x < left - 8 || x > right + 8 || y < top - 20 || y > bottom + 24;
    const [px, py] = away ? [Math.min(right, Math.max(left, x)), Math.min(bottom, Math.max(top, y - 10))] : [x, y - 34 + Math.sin(time * 4 + h.id) * 1.5];
    const a = away ? Math.atan2(y - py, x - px) : Math.PI / 2;
    const [ux, uy, s] = [Math.cos(a), Math.sin(a), away ? 1.5 : 1];
    for (const [grow, c] of [[2, 0x140f28], [0, color]] as const) fx.pen.fillStyle(c, 1).fillPoints([new Phaser.Math.Vector2(px + ux * (5 * s + grow), py + uy * (5 * s + grow)), new Phaser.Math.Vector2(px - ux * (3 * s + grow) - uy * (5 * s + grow), py - uy * (3 * s + grow) + ux * (5 * s + grow)), new Phaser.Math.Vector2(px - ux * (3 * s + grow) + uy * (5 * s + grow), py - uy * (3 * s + grow) - ux * (5 * s + grow))], true);
  }
}
