import { along, angleDelta, angleTo, dist } from '../../src/sim/geometry.ts';
import { ringEdge, isBoss } from '../../src/sim/combat.ts';
import { mulberry32, offerGifts, step, takeGift, type World } from '../../src/sim/world.ts';
import type { Hero } from '../../src/sim/hero.ts';
import { DT, HERO, WEAPONS } from '../../src/sim/tuning.ts';
import { NO_INPUT, type InputFrame, type Vec } from '../../src/sim/types.ts';
import { solidBetween } from '../../src/sim/terrain.ts';
import { route } from './path.ts';

/**
 * A scripted player. It can only press what a person can press. `skill` is how often it reacts to danger in time:
 * 0 never dodges, 1 always does. It explores every room, opens every chest, then fights the boss.
 */
export class Bot {
  private readonly w: World;
  private readonly skill: number;
  private readonly roll: () => number;
  private path: Vec[] = [];
  private goal: Vec | null = null;
  private thinkIn = 0;
  private dodge = 0;
  private dodged = new Set<number>();
  private stuckFor = 0;

  private readonly hero: Hero;

  constructor(w: World, skill: number, seed = 1, id = 0) {
    this.w = w;
    this.hero = w.heroes[id]!;
    this.skill = skill;
    this.roll = mulberry32(seed * 7919);
  }

  /** The next place worth walking to, in the order a tidy player would visit them. */
  private errand(): { at: Vec; use: boolean; smash?: boolean } | null {
    const { w } = this;
    const { realm } = w;
    const friend = w.heroes.find((h) => h.down);
    if (friend) return { at: friend.at, use: false };
    if (w.bossDown) return { at: realm.exit, use: true };
    for (const { room, at: middle } of realm.stops) {
      const foe = w.foes.filter((f) => f.hp > 0 && f.room === room).sort((a, b) => dist(a.at, this.hero.at) - dist(b.at, this.hero.at))[0];
      if (foe) return { at: foe.at, use: false };
      if (w.waiting.has(room)) return { at: middle, use: false };
      const chest = w.chests.find((c, i) => !c.open && realm.chests[i]!.room === room);
      if (chest) return { at: chest.at, use: true };
      const cage = w.cages.find((c, i) => c.solid.on && realm.cages[i]!.room === room);
      if (cage) return { at: cage.at, use: false, smash: true };
      const treat = w.treats.find((t) => t.room === room);
      if (treat) return { at: treat.at, use: false };
    }
    const post = realm.posts.at(-1)!;
    if (w.lastPost !== post) return { at: post, use: true };
    return { at: realm.boss.at, use: false };
  }

  /** Something about to hurt, or null. */
  private danger(): { id: number; away: number } | null {
    const { w } = this;
    const { at } = this.hero;
    for (const z of w.zones) {
      if (z.mine || z.warn > 0.3) continue;
      const d = dist(z.at, at);
      if (z.shape === 'ring') {
        const gap = d - ringEdge(z);
        if (z.warn <= 0 && gap > 0 && gap < 0.42 + (z.r / z.liveFor) * 0.1) return { id: z.id, away: angleTo(at, z.at) };
      } else if (z.shape === 'circle' && d < z.r + 0.3) return { id: z.id, away: angleTo(z.at, at) };
      else if (z.shape === 'line') {
        const off = angleDelta(z.angle, angleTo(z.at, at));
        if (Math.cos(off) > 0 && Math.abs(Math.sin(off) * d) < z.width + 0.5) return { id: z.id, away: z.angle + (off > 0 ? Math.PI / 2 : -Math.PI / 2) };
      }
    }
    for (const s of w.shots) {
      if (s.mine || dist(s.at, at) > 1.9 || Math.abs(angleDelta(s.angle, angleTo(s.at, at))) > 0.5) continue;
      return { id: s.id, away: s.angle + Math.PI / 2 };
    }
    for (const f of w.foes) {
      if (f.hp <= 0) continue;
      const close = dist(f.at, at) < f.r + (f.mode === 'strike' ? 1.7 : 1.4);
      const coming = f.mode === 'strike' && f.z < 1 && Math.abs(angleDelta(f.heading, angleTo(f.at, at))) < 0.9;
      if (close && coming) return { id: f.id * 1000 + Math.floor(f.age), away: f.heading + (f.side * Math.PI) / 2 };
    }
    return null;
  }

  private walkTo(to: Vec, near: number): Partial<InputFrame> {
    const { w } = this;
    const { hero } = this;
    this.thinkIn -= DT;
    this.stuckFor = dist(hero.at, hero.prev) < 0.01 ? this.stuckFor + DT : 0;
    if (this.thinkIn <= 0 || !this.goal || dist(this.goal, to) > 1.5 || this.stuckFor > 0.4) {
      this.goal = { ...to };
      this.path = route(w.terrain, hero.at, to, near) ?? [];
      this.thinkIn = 1;
      this.stuckFor = 0;
    }
    while (this.path.length > 1 && dist(this.path[0]!, hero.at) < 0.45) this.path.shift();
    const next = this.path[0] ?? to;
    const a = angleTo(hero.at, next);
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  press(): InputFrame {
    const { w, hero } = this;
    const input: InputFrame = { ...NO_INPUT };
    this.dodge -= DT;
    const danger = this.danger();
    if (danger && !this.dodged.has(danger.id)) {
      this.dodged.add(danger.id);
      if (this.roll() < this.skill && hero.dashCool === 0) {
        const to = along(hero.at, danger.away, 1);
        return { ...input, x: to.x - hero.at.x, y: to.y - hero.at.y, dash: true };
      }
    }
    if (hero.hp < hero.maxHp * 0.4 && hero.sardines > 0) input.eat = true;

    const foe = w.foes.filter((f) => f.hp > 0 && f.awake).sort((a, b) => dist(a.at, hero.at) - dist(b.at, hero.at))[0];
    if (foe && dist(foe.at, hero.at) < 9) {
      const d = dist(foe.at, hero.at);
      const reach = Math.min(6.5, WEAPONS[hero.weapon].reach) + foe.r - 0.25;
      const a = angleTo(hero.at, foe.at);
      if (hero.fury >= HERO.fury.cost && d < ({ bow: 8, wand: 3.6 }[hero.weapon as 'bow'] ?? 2.2) + foe.r && (isBoss(foe) || w.foes.filter((f) => f.awake && f.hp > 0 && dist(f.at, hero.at) < 3).length > 1)) return { ...input, power: true };
      // No good shooting at a wall.
      if (hero.role !== 'sword' && solidBetween(w.terrain, hero.at, foe.at)) return { ...input, ...this.walkTo(foe.at, 1.6) };
      if (hero.role !== 'sword' && d < 3 && w.tick % 30 < 22) return { ...input, x: -Math.cos(a) + Math.sin(a) * foe.side, y: -Math.sin(a) - Math.cos(a) * foe.side, attack: w.tick % 9 === 0, aim: a };
      if (d < reach) return { ...input, x: d < foe.r + 0.6 ? 0 : Math.cos(a) * 0.3, y: d < foe.r + 0.6 ? 0 : Math.sin(a) * 0.3, attack: w.tick % 9 === 0 };
      // Half-health and nobody near enough to hit: hang back from something mid-swing.
      if (foe.mode === 'windup' && d < 3 && this.roll() < this.skill * 0.4) return { ...input, x: -Math.cos(a), y: -Math.sin(a) };
      return { ...input, ...this.walkTo(foe.at, reach * 0.8) };
    }
    const errand = this.errand();
    if (!errand) return input;
    if (errand.use && dist(errand.at, hero.at) < 1.2) return { ...input, use: w.tick % 10 === 0 };
    if (errand.smash && dist(errand.at, hero.at) < 1.9) return { ...input, attack: w.tick % 10 === 0, aim: angleTo(hero.at, errand.at) };
    return { ...input, ...this.walkTo(errand.at, errand.use ? 1.05 : errand.smash ? 1.6 : 0.7) };
  }
}

export interface Run {
  world: World;
  finished: boolean;
}

/** Plays one realm from start to exit, or until time or lives run out. Everyone in the party gets a scripted player. */
export function playRealm(w: World, skill: number, seed: number, maxSeconds = 900, watch?: (w: World) => void): Run {
  const bots = w.heroes.map((h) => new Bot(w, skill, seed + h.id, h.id));
  while (w.phase !== 'done' && w.phase !== 'over' && w.tick < maxSeconds / DT) {
    step(w, bots.map((b) => [b.press()]));
    watch?.(w);
    for (const h of w.heroes) while (h.gifts > 0) takeGift(w, offerGifts(w, h)[0]!, h);
  }
  return { world: w, finished: w.phase === 'done' };
}
