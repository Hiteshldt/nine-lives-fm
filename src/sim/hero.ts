import { along, angleDelta, angleTo, dist } from './geometry.ts';
import { breakVases, foesInArc, hurtFoe, isBoss, shoot, zone } from './combat.ts';
import { slide } from './terrain.ts';
import { DIFFICULTY, DT, HERO, ROLES, SPARE_ARM, WEAPONS } from './tuning.ts';
import type { BoonId, Coat, InputFrame, RelicId, Role, Vec, WeaponId } from './types.ts';
import type { Prompt, World } from './world.ts';

/** What carries over from one realm to the next, and what gets saved. */
export interface HeroSave {
  role: Role;
  weapons: WeaponId[];
  weapon: WeaponId;
  relics: RelicId[];
  /** Golden sardines eaten so far. Each one adds a little health. */
  treats: number;
  /** Kittens let out so far. */
  freed: Coat[];
  /** Whether there's a mouse with him. */
  friend: boolean;
  boons: Record<BoonId, number>;
  level: number;
  xp: number;
  lives: number;
  sardines: number;
}

export interface Swing {
  stage: number;
  /** Time since the button. */
  t: number;
  angle: number;
  landed: boolean;
}

export interface Hero extends HeroSave {
  /** Which player this is. The host is 0. */
  id: number;
  /** Knocked over, and waiting for a friend. Only happens in company. */
  down: boolean;
  /** How far he's been helped up, in seconds. */
  up: number;
  /** Left the party. */
  gone: boolean;
  /** Level-ups he hasn't chosen a gift for yet. */
  gifts: number;
  /** What he'd do if he pressed use. */
  prompt: Prompt | null;
  at: Vec;
  prev: Vec;
  vel: Vec;
  heading: number;
  hp: number;
  maxHp: number;
  fury: number;
  swing: Swing | null;
  /** The next hit of the combo, if it comes soon enough. */
  combo: { stage: number; left: number };
  queued: number;
  dash: { angle: number; left: number } | null;
  dashCool: number;
  /** Can't be hurt while this is above zero. */
  safe: number;
  hurt: number;
  spin: number;
  spinTick: number;
  idle: number;
  napping: boolean;
  /** Used his "always lands on his feet" since the last scratching post. */
  landed: boolean;
}

export const newSave = (role: Role = 'sword'): HeroSave => ({
  role, weapons: [ROLES[role].weapon], weapon: ROLES[role].weapon, relics: [], treats: 0, freed: [], friend: false, level: 1, xp: 0, lives: HERO.lives, sardines: HERO.sardines,
  boons: { claws: 0, fur: 0, zoomies: 0, grudge: 0, snack: 0, static: 0, arms: 0, finish: 0, feet: 0 },
});

export const maxHpOf = (save: HeroSave): number => HERO.hp + ROLES[save.role].hp + 25 * save.boons.fur + HERO.treatHp * save.treats;
export const pocketOf = (save: HeroSave): number => HERO.sardines + save.boons.snack;

export function newHero(save: HeroSave, at: Vec, id = 0): Hero {
  return {
    ...structuredClone(save), id, down: false, up: 0, gone: false, gifts: 0, prompt: null, at: { ...at }, prev: { ...at }, vel: { x: 0, y: 0 }, heading: 0, hp: maxHpOf(save), maxHp: maxHpOf(save), fury: 0,
    swing: null, combo: { stage: 0, left: 0 }, queued: 0, dash: null, dashCool: 0, safe: 0, hurt: 0, spin: 0, spinTick: 0, idle: 0, napping: false, landed: false,
  };
}

/** Weapons that throw something. */
export const throws = (weapon: WeaponId): boolean => WEAPONS[weapon].arc === 0;

/** On his feet and in the game. */
export const standing = (hero: Hero): boolean => !hero.down && !hero.gone;

const reachOf = (hero: Hero): number => WEAPONS[hero.weapon].reach * (1 + 0.14 * hero.boons.arms);

/** Points the attack where the player means: the mouse, the way they're pushing, or whoever is closest. */
export function aimed(w: World, input: InputFrame, pushing: boolean): number {
  const { hero } = w;
  if (input.aim !== null) return input.aim;
  const want = pushing ? Math.atan2(input.y, input.x) : hero.heading;
  const reach = throws(hero.weapon) ? WEAPONS[hero.weapon].reach + 1 : 3.4;
  const near = w.foes
    .filter((f) => f.hp > 0 && dist(f.at, hero.at) < reach + f.r && Math.abs(angleDelta(want, angleTo(hero.at, f.at))) < (pushing ? 1.1 : Math.PI))
    .sort((a, b) => dist(a.at, hero.at) - dist(b.at, hero.at))[0];
  return near ? angleTo(hero.at, near.at) : want;
}

function strike(w: World, swing: Swing): void {
  const { hero } = w;
  const stats = WEAPONS[hero.weapon];
  const last = swing.stage === 2;
  const damage = stats.hits[swing.stage]! * (last ? 1 + 0.35 * hero.boons.finish : 1) * (hero.weapon === ROLES[hero.role].weapon && hero.role !== 'sword' ? 1 + SPARE_ARM * (hero.weapons.length - 1) : 1);
  if (hero.weapon === 'yarn') {
    const reach = reachOf(hero);
    for (const spread of last ? [-0.3, 0, 0.3] : [0]) {
      const shot = shoot(w, { look: 'yarn', at: along(hero.at, swing.angle, 0.4), angle: swing.angle + spread, speed: 14, damage, mine: true, r: 0.36, rage: 0.4, by: 'yarn' });
      shot.left = reach / 14;
    }
    return;
  }
  if (hero.weapon === 'bow') {
    // Three at once to finish, and those go straight through.
    for (const spread of last ? [-0.15, 0, 0.15] : [0]) shoot(w, { look: 'quill', at: along(hero.at, swing.angle, 0.5), angle: swing.angle + spread, speed: 19, damage, mine: true, r: 0.26, rage: last ? 0.45 : 1, seconds: reachOf(hero) / 19, pierce: last, by: 'bow' });
    return;
  }
  if (hero.weapon === 'wand') {
    shoot(w, { look: 'magic', at: along(hero.at, swing.angle, 0.5), angle: swing.angle, speed: last ? 9 : 11.5, damage, mine: true, r: last ? 0.5 : 0.32, rage: 0.9, seconds: reachOf(hero) / 11, pierce: last, by: 'wand' });
    return;
  }
  if (hero.weapon === 'pan') batBack(w, swing.angle, reachOf(hero) + 0.6, stats.arc + 0.5);
  const hit = foesInArc(w, hero.at, swing.angle, reachOf(hero), stats.arc);
  for (const foe of hit) hurtFoe(w, foe, damage, angleTo(hero.at, foe.at), stats.push * (last ? 1.7 : 1), last, 1);
  breakVases(w, hero.at, reachOf(hero), swing.angle, stats.arc);
  if (hero.weapon === 'fork' && last && hit[0]) chain(w, hit[0].at, new Set(hit.map((f) => f.id)), 2, 12);
}

/** Return to sender. */
function batBack(w: World, angle: number, reach: number, arc: number): void {
  if (w.echo) return;
  for (const s of w.shots) {
    if (s.mine || dist(s.at, w.hero.at) > reach || Math.abs(angleDelta(angle, angleTo(w.hero.at, s.at))) > arc) continue;
    s.mine = true;
    s.owner = w.hero.id;
    s.angle += Math.PI;
    s.speed *= 1.8;
    s.damage *= 3;
    s.left = 2;
    w.events.push({ type: 'clang', at: { ...s.at }, angle: s.angle });
  }
}

/** Lightning that hops from foe to foe. */
function chain(w: World, from: Vec, done: Set<number>, hops: number, damage: number): void {
  let at = from;
  for (let i = 0; i < hops; i++) {
    const next = w.foes.filter((f) => f.hp > 0 && !done.has(f.id) && dist(f.at, at) < 4.5).sort((a, b) => dist(a.at, at) - dist(b.at, at))[0];
    if (!next) return;
    done.add(next.id);
    w.events.push({ type: 'zap', from: { ...at }, to: { ...next.at } });
    hurtFoe(w, next, damage, angleTo(at, next.at), 3, false);
    at = next.at;
  }
}

function special(w: World, input: InputFrame): void {
  const { hero } = w;
  if (hero.fury < HERO.fury.cost) {
    w.events.push({ type: 'tooAngry' });
    return;
  }
  hero.fury -= HERO.fury.cost;
  hero.safe = Math.max(hero.safe, 0.35);
  hero.idle = 0;
  w.deeds.specials += 1;
  w.events.push({ type: 'special', weapon: hero.weapon, at: { ...hero.at } });
  if (hero.weapon === 'opener') {
    hero.spin = 0.85;
    hero.spinTick = 0;
    hero.safe = Math.max(hero.safe, 0.85);
  } else if (hero.weapon === 'herring') {
    zone(w, { look: 'slam', shape: 'ring', at: hero.at, r: 4.6, warn: 0.12, live: 0.36, damage: 46, mine: true, by: 'herring' });
  } else if (hero.weapon === 'pan') {
    batBack(w, 0, 5, Math.PI);
    for (let i = 0; i < 8; i++) zone(w, { look: 'fire', at: along(hero.at, (i / 8) * Math.PI * 2, 2.2), r: 1.25, warn: 0.06 + i * 0.03, live: 0.7, damage: 19, mine: true, by: 'pan' });
  } else if (hero.weapon === 'yarn') {
    for (let i = 0; i < 10; i++) shoot(w, { look: 'yarn', at: hero.at, angle: aimed(w, input, false) + (i / 10) * Math.PI * 2, speed: 13, damage: 11, mine: true, r: 0.4, seconds: 0.42, by: 'yarn' });
  } else if (hero.weapon === 'bow') {
    // Everything he's got, straight up. It comes down over there.
    const angle = aimed(w, input, false), prey = w.foes.filter((f) => f.hp > 0 && f.awake && dist(f.at, hero.at) < 9.5).sort((a, b) => dist(a.at, hero.at) - dist(b.at, hero.at))[0];
    const middle = prey?.at ?? along(hero.at, angle, 4.5);
    for (let i = 0; i < 18; i++) { const a = i * 2.4, d = i === 0 ? 0 : 0.5 + Math.sqrt(i) * 0.62; zone(w, { look: 'quills', at: along(middle, a, d), r: 0.95, warn: 0.25 + i * 0.045, live: 0.12, damage: 15, mine: true, by: 'bow' }); }
  } else if (hero.weapon === 'wand') {
    zone(w, { look: 'magic', at: hero.at, r: 4.4, warn: 0.22, live: 0.16, damage: 38, mine: true, by: 'wand' });
    if (w.echo) return;
    for (const f of w.foes) if (f.hp > 0 && f.awake && !isBoss(f) && dist(f.at, hero.at) < 5) { f.mode = 'stun'; f.t = f.champion ? 0.8 : 1.8; f.z = 0; }
    for (const h of w.heroes) {
      if (!standing(h) || dist(h.at, hero.at) > 7 || h.hp >= h.maxHp) continue;
      const amount = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * 0.22));
      h.hp += amount;
      w.events.push({ type: 'heal', at: { ...h.at }, amount, who: h.id });
    }
  } else {
    const near = w.foes.filter((f) => f.hp > 0 && dist(f.at, hero.at) < 8).sort((a, b) => dist(a.at, hero.at) - dist(b.at, hero.at)).slice(0, 6);
    for (const f of near) zone(w, { look: 'bolt', at: f.at, r: 1.1, warn: 0.12, live: 0.1, damage: 52, mine: true, by: 'fork' });
  }
}

function eat(w: World): void {
  const { hero } = w;
  if (hero.sardines === 0) {
    w.events.push({ type: 'noFish' });
    return;
  }
  if (hero.hp >= hero.maxHp) return;
  hero.sardines -= 1;
  const amount = Math.min(hero.maxHp - hero.hp, Math.round(DIFFICULTY[w.difficulty].sardineHeals * (1 + 0.2 * hero.boons.snack)));
  hero.hp += amount;
  w.deeds.sardines += 1;
  w.events.push({ type: 'eat', amount });
}

export function stepHero(w: World, input: InputFrame): void {
  const { hero } = w;
  hero.prev = { ...hero.at };
  for (const key of ['safe', 'hurt', 'dashCool', 'queued'] as const) hero[key] = Math.max(0, hero[key] - DT);
  hero.combo.left = Math.max(0, hero.combo.left - DT);
  const push = Math.min(1, Math.hypot(input.x, input.y));
  const pushing = push > 0.2;
  const busy = pushing || input.attack || input.dash || input.power;

  // Naps. Any excuse to stop one will do.
  const threat = w.foes.some((f) => f.hp > 0 && f.awake && dist(f.at, hero.at) < 9);
  hero.idle = busy || threat || hero.swing || hero.hurt > 0 ? 0 : hero.idle + DT;
  const napping = hero.idle > HERO.napAfter;
  if (napping && !hero.napping) w.events.push({ type: 'nap' });
  hero.napping = napping;
  if (napping) {
    w.deeds.napSeconds += DT;
    hero.hp = Math.min(hero.maxHp, hero.hp + HERO.napHeals * DT);
  }
  if (hero.relics.includes('bell')) hero.fury = Math.min(HERO.fury.max, hero.fury + 2 * DT);

  if (input.eat) eat(w);
  if (input.swap && hero.weapons.length > 1 && !hero.swing) {
    hero.weapon = hero.weapons[(hero.weapons.indexOf(hero.weapon) + 1) % hero.weapons.length]!;
    hero.combo = { stage: 0, left: 0 };
    w.events.push({ type: 'swap', weapon: hero.weapon });
  }
  if (input.attack) hero.queued = 0.28;

  if (input.dash && hero.dashCool === 0 && !hero.dash) {
    const angle = pushing ? Math.atan2(input.y, input.x) : hero.heading;
    hero.dash = { angle, left: HERO.dash.seconds };
    hero.dashCool = HERO.dash.cooldown * 0.8 ** hero.boons.zoomies;
    hero.safe = Math.max(hero.safe, HERO.dash.safe);
    hero.swing = null;
    hero.heading = angle;
    w.deeds.dashes += 1;
    w.events.push({ type: 'dash', at: { ...hero.at }, angle });
  }
  if (hero.dash) {
    hero.dash.left -= DT;
    hero.at = slide(w.terrain, along(hero.at, hero.dash.angle, HERO.dash.speed * DT), HERO.r);
    if (hero.boons.static > 0) {
      for (const f of w.foes) {
        if (f.hp <= 0 || dist(f.at, hero.at) > 1.5 + f.r || w.zapped.has(f.id)) continue;
        w.zapped.add(f.id);
        w.events.push({ type: 'zap', from: { ...hero.at }, to: { ...f.at } });
        hurtFoe(w, f, 9 * hero.boons.static, hero.dash.angle, 5, false);
      }
    }
    if (hero.relics.includes('cape') && w.tick % 5 === 0) zone(w, { look: 'fire', at: hero.at, r: 0.75, warn: 0.02, live: 0.5, damage: 9, mine: true, by: 'cape' });
    if (hero.dash.left <= 0) {
      hero.vel = { x: Math.cos(hero.dash.angle) * HERO.speed, y: Math.sin(hero.dash.angle) * HERO.speed };
      hero.dash = null;
      w.zapped.clear();
    }
    return;
  }

  if (input.power && hero.spin <= 0) special(w, input);
  if (hero.spin > 0) {
    hero.spin -= DT;
    hero.spinTick -= DT;
    if (hero.spinTick <= 0) {
      hero.spinTick = 0.14;
      for (const f of foesInArc(w, hero.at, 0, 2.4, Math.PI)) hurtFoe(w, f, 13, angleTo(hero.at, f.at), 4, false);
      breakVases(w, hero.at, 2.4, null, 0);
    }
  }

  const stats = WEAPONS[hero.weapon];
  if (hero.swing) {
    const s = hero.swing;
    s.t += DT;
    if (!s.landed && s.t >= stats.windup) {
      s.landed = true;
      w.events.push({ type: 'swing', weapon: hero.weapon, stage: s.stage, at: { ...hero.at }, angle: s.angle, reach: reachOf(hero), arc: stats.arc });
      hero.vel = { x: Math.cos(s.angle) * stats.lunge, y: Math.sin(s.angle) * stats.lunge };
      strike(w, s);
    }
    if (s.t >= stats.windup + stats.recover) {
      hero.swing = null;
      hero.combo = { stage: (s.stage + 1) % 3, left: 0.5 };
    }
  }
  if (!hero.swing && hero.queued > 0 && hero.spin <= 0) {
    const angle = aimed(w, input, pushing);
    hero.queued = 0;
    hero.heading = angle;
    hero.swing = { stage: hero.combo.left > 0 ? hero.combo.stage : 0, t: 0, angle, landed: false };
    w.deeds.swings[hero.weapon] += 1;
  }

  const top = HERO.speed * ROLES[hero.role].speed * (hero.relics.includes('sandals') ? 1.14 : 1) * (hero.swing ? HERO.swingSpeed : 1);
  const wantX = pushing ? (input.x / Math.max(1, Math.hypot(input.x, input.y))) * top : 0;
  const wantY = pushing ? (input.y / Math.max(1, Math.hypot(input.x, input.y))) * top : 0;
  const gap = Math.hypot(wantX - hero.vel.x, wantY - hero.vel.y);
  const change = Math.min(1, ((hero.hurt > 0 || hero.swing ? 26 : HERO.accel) * DT) / Math.max(gap, 1e-6));
  hero.vel = { x: hero.vel.x + (wantX - hero.vel.x) * change, y: hero.vel.y + (wantY - hero.vel.y) * change };
  if (pushing && !hero.swing) hero.heading = Math.atan2(input.y, input.x);
  hero.at = slide(w.terrain, { x: hero.at.x + hero.vel.x * DT, y: hero.at.y + hero.vel.y * DT }, HERO.r);
}
