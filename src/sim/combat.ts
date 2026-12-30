import { along, angleDelta, angleTo, dist } from './geometry.ts';
import { hitsSolid, slide, solidBetween } from './terrain.ts';
import { BOSSES, CHAPTER, DIFFICULTY, DT, FOES, HERO, PARTY, ROLES } from './tuning.ts';
import type { Hero } from './hero.ts';
import type { ShotLook, Vec, ZoneLook } from './types.ts';
import type { Foe, World } from './world.ts';

/** Something flying through the air at somebody. */
export interface Shot {
  id: number;
  look: ShotLook;
  at: Vec;
  prev: Vec;
  angle: number;
  speed: number;
  r: number;
  damage: number;
  mine: boolean;
  left: number;
  hit: Set<number>;
  rage: number;
  /** Yarn comes back. True once it has turned round. */
  returning?: boolean;
  /** Goes through people. */
  pierce: boolean;
  /** Which player threw it, if one did. */
  owner: number;
  by: string;
}

/** A patch of ground that is about to hurt. It always warns first. */
export interface Zone {
  id: number;
  look: ZoneLook;
  shape: 'circle' | 'ring' | 'line';
  at: Vec;
  angle: number;
  /** Radius of a circle, furthest reach of a ring, length of a line. */
  r: number;
  width: number;
  warn: number;
  warnFor: number;
  /** Time since it went off. */
  live: number;
  liveFor: number;
  damage: number;
  mine: boolean;
  /** Traps hurt whoever is standing there, monsters included. */
  both: boolean;
  /** Players it has already hurt. */
  spent: Set<number>;
  hit: Set<number>;
  owner: number;
  by: string;
}

/** Does something on one player's behalf, and puts their name on whatever comes of it. */
export function as(w: World, hero: Hero, act: () => void): void {
  const [from, before] = [w.events.length, w.hero];
  w.hero = hero;
  act();
  for (let i = from; i < w.events.length; i++) w.events[i]!.who ??= hero.id;
  w.hero = before;
}

export const isBoss = (foe: Foe): boolean => foe.kind in BOSSES;
export const steady = (foe: Foe): boolean => isBoss(foe) || foe.elite || foe.champion || !!FOES[foe.kind as keyof typeof FOES].steady;

export function shoot(w: World, o: { look: ShotLook; at: Vec; angle: number; speed: number; damage: number; mine?: boolean; seconds?: number; r?: number; rage?: number; pierce?: boolean; by: string }): Shot {
  const shot: Shot = { id: w.nextId++, look: o.look, at: { ...o.at }, prev: { ...o.at }, angle: o.angle, speed: o.speed, r: o.r ?? 0.24, damage: o.damage, mine: o.mine ?? false, left: o.seconds ?? 2.6, hit: new Set(), rage: o.rage ?? 0, pierce: o.pierce ?? false, owner: w.hero.id, by: o.by };
  if (w.echo === 'replay') return shot;
  w.shots.push(shot);
  w.events.push({ type: 'shot', at: { ...o.at }, look: o.look });
  return shot;
}

export function zone(w: World, o: { look: ZoneLook; shape?: Zone['shape']; at: Vec; angle?: number; r: number; width?: number; warn: number; live?: number; damage: number; mine?: boolean; both?: boolean; by: string }): Zone {
  const warn = o.mine ? o.warn : o.warn * DIFFICULTY[w.difficulty].warning;
  const z: Zone = { id: w.nextId++, look: o.look, shape: o.shape ?? 'circle', at: { ...o.at }, angle: o.angle ?? 0, r: o.r, width: o.width ?? 0.6, warn, warnFor: warn, live: 0, liveFor: o.live ?? 0.12, damage: o.damage, mine: o.mine ?? false, both: o.both ?? false, spent: new Set(), hit: new Set(), owner: w.hero.id, by: o.by };
  if (w.echo) return z;
  w.zones.push(z);
  w.events.push({ type: 'warn', at: { ...o.at }, look: o.look });
  return z;
}

/** `rage` is how much this kind of hit feeds the meter. Specials feed it nothing, or one special would pay for the next. */
export function hurtFoe(w: World, foe: Foe, amount: number, angle: number, push: number, big: boolean, rage = 0): void {
  if (foe.hp <= 0 || w.echo) return;
  if (isBoss(foe) && !foe.awake) return;
  // A crab only minds from behind, or while it's getting its breath back.
  const shell = foe.kind === 'crab' && !foe.champion && foe.mode !== 'recover' && foe.mode !== 'stun' && Math.abs(angleDelta(foe.heading, angle + Math.PI)) < 1.1;
  if (shell) {
    foe.heading = angle + Math.PI;
    w.events.push({ type: 'clash', at: { ...foe.at } });
    foe.vel = { x: Math.cos(angle) * push, y: Math.sin(angle) * push };
    if (big) { foe.mode = 'stun'; foe.t = 1.1; }
    return;
  }
  const { hero } = w;
  const crit = w.random() < (hero.relics.includes('comb') ? 0.24 : 0.08);
  // A stunned boss, or a statue catching its breath, takes more. That's when to hit them.
  const open = foe.mode === 'stun' ? 1.45 : foe.kind === 'statue' && foe.mode !== 'recover' ? 0.7 : 1;
  const dealt = Math.max(1, Math.round(amount * (1 + 0.15 * hero.boons.claws) * (crit ? 1.6 : 1) * open * (0.92 + w.random() * 0.16)));
  foe.hp -= dealt;
  foe.hurt = 0.16;
  foe.awake = true;
  hero.fury = Math.min(HERO.fury.max, hero.fury + rage * HERO.fury.perHit * ROLES[hero.role].rage * (1 + 0.2 * hero.boons.grudge));
  w.events.push({ type: 'hurtFoe', at: { ...foe.at }, amount: dealt, big: big || crit, id: foe.id, angle });
  if (!steady(foe)) {
    foe.vel = { x: Math.cos(angle) * push, y: Math.sin(angle) * push };
    if (foe.mode !== 'strike') {
      foe.mode = 'stun';
      foe.t = big ? 0.55 : 0.24;
      foe.z = 0;
    }
  }
  if (foe.hp <= 0) w.onFoeDown(foe);
}

export function hurtHero(w: World, amount: number, from: Vec, by: string, hot = false): boolean {
  const { hero } = w;
  if (hero.safe > 0 || hero.down || hero.gone || w.phase !== 'playing') return false;
  // The mitt is for things that are hot, sharp, or come out of the floor.
  const scale = CHAPTER.damage(w.realm.chapter) * (hot && hero.relics.includes('mitt') ? 0.4 : 1) * DIFFICULTY[w.difficulty].foeDamage * (hero.relics.includes('helmet') ? 0.8 : 1) * (w.omens.includes('grudges') ? 1.15 : 1) * (1 + PARTY.damage * (w.crew - 1));
  const dealt = Math.max(1, Math.round(amount * scale));
  hero.hp -= dealt;
  hero.safe = HERO.mercy;
  hero.hurt = 0.3;
  hero.swing = null;
  hero.idle = 0;
  const angle = angleTo(from, hero.at);
  hero.vel = { x: Math.cos(angle) * 8, y: Math.sin(angle) * 8 };
  w.deeds.hitsTaken += 1;
  w.events.push({ type: 'hurtHero', amount: dealt, at: { ...hero.at }, by });
  if (hero.hp <= 0) {
    if (hero.boons.feet > 0 && !hero.landed) {
      hero.landed = true;
      hero.hp = 30;
      hero.safe = 1.6;
      w.events.push({ type: 'saved' });
    } else w.onHeroDown(by);
  }
  return true;
}

/** Every foe a sweep of the weapon touches. */
export function foesInArc(w: World, at: Vec, angle: number, reach: number, arc: number): Foe[] {
  return w.foes.filter((f) => {
    if (f.hp <= 0) return false;
    const d = dist(at, f.at);
    if (d > reach + f.r) return false;
    return d < f.r + 0.5 || Math.abs(angleDelta(angle, angleTo(at, f.at))) <= arc + Math.asin(Math.min(1, f.r / Math.max(d, 0.01)));
  });
}

export function breakVases(w: World, at: Vec, reach: number, angle: number | null, arc: number): void {
  if (w.echo) return;
  for (const cage of w.cages) {
    if (!cage.solid.on || dist(at, cage.at) > reach + 0.8 || w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, cage.at) < 7)) continue;
    if (angle !== null && Math.abs(angleDelta(angle, angleTo(at, cage.at))) > arc + 0.5) continue;
    cage.solid.on = false;
    for (const h of w.heroes) {
      h.freed.push(cage.coat);
      if (!h.down) h.hp = h.maxHp;
    }
    w.events.push({ type: 'freed', at: { ...cage.at }, coat: cage.coat, count: w.cages.filter((c) => !c.solid.on).length, of: w.cages.length });
    w.gainXp(25);
  }
  for (const vase of w.vases) {
    if (!vase.solid.on || dist(at, vase.at) > reach + 0.4) continue;
    if (angle !== null && dist(at, vase.at) > 0.9 && Math.abs(angleDelta(angle, angleTo(at, vase.at))) > arc + 0.3) continue;
    vase.solid.on = false;
    w.deeds.vases += 1;
    w.events.push({ type: 'vase', at: { ...vase.at }, count: w.deeds.vases });
    w.gainXp(2);
    if (w.random() < 0.14) w.pickups.push({ at: { ...vase.at }, age: 0 });
  }
}

export function stepShots(w: World): void {
  for (const s of w.shots) {
    s.prev = { ...s.at };
    s.left -= DT;
    const owner = w.heroes[s.owner] ?? w.hero;
    if (s.look === 'yarn') {
      if (!s.returning && s.left <= 0) {
        s.returning = true;
        s.hit.clear();
        s.left = 2;
      }
      if (s.returning) {
        s.angle = angleTo(s.at, owner.at);
        if (dist(s.at, owner.at) < 0.6) s.left = 0;
      }
    }
    // Magic has a rough idea of who you meant.
    if (s.look === 'magic') {
      const prey = w.foes.filter((f) => f.hp > 0 && f.awake && !s.hit.has(f.id) && dist(f.at, s.at) < 4 && Math.abs(angleDelta(s.angle, angleTo(s.at, f.at))) < 0.9).sort((a, b) => dist(a.at, s.at) - dist(b.at, s.at))[0];
      if (prey) s.angle += Math.max(-4 * DT, Math.min(4 * DT, angleDelta(s.angle, angleTo(s.at, prey.at))));
    }
    s.at = along(s.at, s.angle, s.speed * DT);
    if (s.mine) as(w, owner, () => {
      breakVases(w, s.at, 0.25, null, 0);
      for (const f of w.foes) {
        if (f.hp <= 0 || s.hit.has(f.id) || dist(s.at, f.at) > s.r + f.r) continue;
        s.hit.add(f.id);
        hurtFoe(w, f, s.returning ? s.damage * 0.4 : s.damage, s.angle, 3, s.look === 'magic' && s.pierce, s.rage);
        if (s.look !== 'yarn' && !s.pierce) s.left = 0;
      }
    });
    else for (const h of w.heroes) if (s.left > 0 && dist(s.at, h.at) < s.r + HERO.r) as(w, h, () => { if (hurtHero(w, s.damage, s.prev, s.by)) s.left = 0; });
    if (s.look !== 'yarn' && s.left > 0 && hitsSolid(w.terrain, s.at, s.r * 0.6)) s.left = 0;
    if (s.left <= 0 && s.look !== 'yarn') w.events.push({ type: 'pop', at: { ...s.at }, look: s.look });
  }
  w.shots = w.shots.filter((s) => s.left > 0);
}

/** Where a spreading ring's edge has got to. */
export const ringEdge = (z: Zone): number => z.r * (z.live / z.liveFor);

function inside(z: Zone, at: Vec, r: number): boolean {
  const d = dist(z.at, at);
  if (z.shape === 'circle') return d < z.r + r * 0.4;
  if (z.shape === 'ring') return Math.abs(d - ringEdge(z)) < 0.42;
  const off = angleDelta(z.angle, angleTo(z.at, at));
  const forward = Math.cos(off) * d;
  return forward > 0 && forward < z.r && Math.abs(Math.sin(off) * d) < z.width + r * 0.5;
}

export function stepZones(w: World): void {
  for (const z of w.zones) {
    if (z.warn > 0) {
      z.warn -= DT;
      if (z.warn > 0) continue;
      w.events.push({ type: 'boom', at: { ...z.at }, look: z.look, r: z.r });
    }
    z.live += DT;
    if (z.mine || z.both) as(w, w.heroes[z.owner] ?? w.hero, () => {
      breakVases(w, z.at, z.shape === 'ring' ? ringEdge(z) : z.r, null, 0);
      for (const f of w.foes) {
        if (f.hp <= 0 || z.hit.has(f.id) || !inside(z, f.at, f.r + 0.3)) continue;
        z.hit.add(f.id);
        hurtFoe(w, f, z.both ? z.damage * 2 : z.damage, angleTo(z.at, f.at), z.look === 'quills' ? 2 : 12, z.look !== 'quills');
      }
    });
    // Her stare stops at the first pillar.
    if (!z.mine) for (const h of w.heroes) if (!z.spent.has(h.id) && inside(z, h.at, HERO.r) && !(z.look === 'gaze' && solidBetween(w.terrain, z.at, h.at))) as(w, h, () => { if (hurtHero(w, z.damage, z.at, z.by, z.both || z.look === 'fire')) z.spent.add(h.id); });
  }
  w.zones = w.zones.filter((z) => z.warn > 0 || z.live < z.liveFor);
}

export function knock(w: World, foe: Foe): void {
  foe.at = slide(w.terrain, { x: foe.at.x + foe.vel.x * DT, y: foe.at.y + foe.vel.y * DT }, foe.r, flies(foe));
  const drag = Math.max(0, 1 - 9 * DT);
  foe.vel = { x: foe.vel.x * drag, y: foe.vel.y * drag };
}

export const flies = (foe: Foe): boolean => !isBoss(foe) && !!FOES[foe.kind as keyof typeof FOES].flies;
