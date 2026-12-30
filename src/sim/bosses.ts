import { along, angleTo, dist, turnTowards } from './geometry.ts';
import { hurtHero, shoot, zone } from './combat.ts';
import { blocked, slide } from './terrain.ts';
import { BOSSES, DIFFICULTY, DT, HERO } from './tuning.ts';
import type { BossKind, BossSlip } from './types.ts';
import type { Foe, World } from './world.ts';

/**
 * Bosses take turns: warn, attack, rest. `plan` is the attack they've picked, `count` is how far through it they are.
 * Past half health they get angrier and add a trick. Each one also has a way of making a fool of itself, and that's
 * the moment to hit it: Terry runs into things, Maureen catches sight of her hair, Gravy's heads argue, Colin looks for
 * his contact lens, Bronton yawns.
 */
const WHO: Record<BossKind, string> = { terry: 'Terry', maureen: 'Maureen', gravy: 'Gravy', colin: 'Colin', bronton: 'Bronton', duchess: 'Duchess' };
const PLANS: Record<BossKind, [string[], string[]]> = {
  terry: [['charge', 'stomp', 'charge', 'swipe'], ['charge', 'rocks', 'charge', 'stomp', 'swipe']],
  maureen: [['gaze', 'snakes', 'spit', 'gaze', 'mirror'], ['gaze', 'whip', 'snakes', 'gaze', 'spit', 'mirror']],
  colin: [['hammer', 'coals', 'hammer', 'lens'], ['hammer', 'quake', 'coals', 'bellows', 'lens']],
  duchess: [['dart', 'swipe', 'dart', 'plates', 'preen'], ['dart', 'dart', 'plates', 'whirl', 'swipe', 'preen']],
  gravy: [['fan', 'pounce', 'fan', 'howl', 'argue'], ['fan', 'pounce', 'howl', 'breath', 'pounce', 'argue']],
  bronton: [['bolts', 'fan', 'slam', 'yawn'], ['bolts', 'walls', 'spiral', 'slam', 'babies', 'yawn']],
};

function rest(foe: Foe, seconds: number): void {
  foe.mode = 'recover';
  foe.t = seconds;
}

function stun(w: World, foe: Foe, kind: BossKind, seconds: number, why: BossSlip): void {
  foe.mode = 'stun';
  foe.t = seconds;
  foe.plan = '';
  w.events.push({ type: 'bossStun', kind, why });
}

function choose(w: World, foe: Foe, kind: BossKind): void {
  const plans = PLANS[kind][foe.phase]!;
  foe.plan = plans[foe.turn % plans.length]!;
  foe.turn += 1;
  foe.count = 0;
  foe.mode = 'windup';
  const warn = { charge: 0.75, stomp: 0.6, swipe: 0.5, rocks: 0.4, fan: 0.55, pounce: 0.55, howl: 0.7, breath: 0.7, bolts: 0.4, walls: 0.5, slam: 0.7, spiral: 0.5, babies: 0.4, gaze: 0.5, snakes: 0.4, spit: 0.5, whip: 0.6, hammer: 0.75, coals: 0.4, quake: 0.7, bellows: 0.6, dart: 0.42, plates: 0.4, whirl: 0.55, argue: 0, yawn: 0, mirror: 0, lens: 0, preen: 0 }[foe.plan] ?? 0.5;
  foe.t = warn * DIFFICULTY[w.difficulty].warning;
  if (warn > 0) w.events.push({ type: 'windup', id: foe.id, at: { ...foe.at } });
  if (foe.plan === 'dart') zone(w, { look: 'charge', shape: 'line', at: foe.at, angle: angleTo(foe.at, w.hero.at), r: 8, width: 0.55, warn, live: 0.01, damage: 0, by: 'Duchess' });
  if (foe.plan === 'charge') zone(w, { look: 'charge', shape: 'line', at: foe.at, angle: angleTo(foe.at, w.hero.at), r: 13, width: 0.9, warn, live: 0.01, damage: 0, by: 'Terry' });
}

function swipe(w: World, foe: Foe, reach: number, damage: number): void {
  zone(w, { look: 'slam', at: along(foe.at, foe.heading, reach * 0.55), r: reach * 0.62, warn: 0.02, live: 0.1, damage, by: WHO[foe.kind as BossKind] });
}

/** Runs the current attack. Returns true while it still has something left to do. */
function perform(w: World, foe: Foe, kind: BossKind): void {
  const { hero } = w;
  const angry = foe.phase === 1;
  const aim = angleTo(foe.at, hero.at);
  const by = WHO[kind];
  switch (foe.plan) {
    case 'charge': {
      if (foe.count === 0) {
        foe.count = 1;
        foe.mode = 'strike';
        foe.t = 1.25;
        foe.landed = false;
      }
      const speed = angry ? 13.5 : 11.5;
      const next = along(foe.at, foe.heading, speed * DT);
      const to = slide(w.terrain, next, foe.r);
      if (!foe.landed && dist(foe.at, hero.at) < foe.r + HERO.r + 0.1) foe.landed = hurtHero(w, 26, foe.at, by);
      if (dist(foe.at, to) < speed * DT * 0.5) {
        foe.at = to;
        w.events.push({ type: 'boom', at: along(foe.at, foe.heading, 0.8), look: 'slam', r: 1.4 });
        stun(w, foe, kind, angry ? 1.7 : 2.3, 'wall');
        return;
      }
      foe.at = to;
      if (foe.t <= 0) rest(foe, 0.7);
      return;
    }
    case 'stomp':
      zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 9, warn: 0.02, live: 1.15, damage: 18, by });
      foe.count += 1;
      if (angry && foe.count < 2) foe.t = 0.65;
      else rest(foe, 0.9);
      return;
    case 'swipe':
      swipe(w, foe, 2.6, 20);
      foe.count += 1;
      foe.at = slide(w.terrain, along(foe.at, aim, 0.5), foe.r);
      if (foe.count < (angry ? 3 : 2)) {
        foe.t = 0.42;
        foe.heading = aim;
      } else rest(foe, 0.8);
      return;
    case 'rocks':
      for (let i = 0; i < 2; i++) zone(w, { look: 'rock', at: i === 0 ? hero.at : along(hero.at, w.random() * 6.3, 1.5 + w.random() * 2.5), r: 1.15, warn: 0.85, live: 0.12, damage: 16, by: 'a rock' });
      foe.count += 1;
      if (foe.count < 6) foe.t = 0.3;
      else rest(foe, 0.8);
      return;
    case 'fan': {
      const n = kind === 'gravy' ? 3 : 5;
      const look = kind === 'gravy' ? 'fire' : 'spark';
      for (let i = 0; i < n; i++) shoot(w, { look, at: along(foe.at, aim, 1.1), angle: aim + (i - (n - 1) / 2) * (kind === 'gravy' ? 0.3 : 0.24), speed: angry ? 8 : 6.6, damage: 13, r: 0.32, by });
      foe.count += 1;
      if (foe.count < (angry ? 4 : 3)) foe.t = 0.42;
      else rest(foe, 0.9);
      return;
    }
    case 'pounce':
      if (foe.count === 0) {
        foe.count = 1;
        foe.mode = 'strike';
        foe.t = 0.62;
        foe.target = { ...hero.at };
        zone(w, { look: 'slam', at: foe.target, r: 2.1, warn: 0.6 / DIFFICULTY[w.difficulty].warning, live: 0.12, damage: 24, by });
      }
      foe.z = Math.sin((Math.max(0, foe.t) / 0.62) * Math.PI) * 2.4;
      foe.at = slide(w.terrain, along(foe.at, angleTo(foe.at, foe.target), Math.min(dist(foe.at, foe.target), (dist(foe.at, foe.target) / Math.max(foe.t, DT)) * DT)), foe.r);
      if (foe.t <= 0) {
        foe.z = 0;
        rest(foe, angry ? 0.6 : 1);
      }
      return;
    case 'howl':
      zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 9.5, warn: 0.02, live: 1.3, damage: 16, by });
      foe.count += 1;
      if (foe.count < (angry ? 3 : 2)) foe.t = 0.62;
      else rest(foe, 1);
      return;
    case 'breath':
      for (let i = 0; i < 3; i++) zone(w, { look: 'fire', shape: 'line', at: along(foe.at, foe.heading, 0.8), angle: foe.heading + (i - 1) * 0.55, r: 8, width: 0.55, warn: 0.55, live: 0.5, damage: 18, by });
      rest(foe, 1.4);
      return;
    case 'bolts': {
      const lead = { x: hero.at.x + hero.vel.x * 0.28, y: hero.at.y + hero.vel.y * 0.28 };
      zone(w, { look: 'bolt', at: lead, r: 1.25, warn: 0.62, live: 0.12, damage: 20, by });
      if (angry) zone(w, { look: 'bolt', at: along(hero.at, w.random() * 6.3, 2.6), r: 1.25, warn: 0.7, live: 0.12, damage: 20, by });
      foe.count += 1;
      if (foe.count < (angry ? 7 : 5)) foe.t = 0.38;
      else rest(foe, 0.9);
      return;
    }
    case 'walls': {
      const turn = foe.count % 2 === 0 ? 0 : Math.PI / 2;
      for (let i = -3; i <= 3; i++) {
        const side = along(hero.at, turn + Math.PI / 2, i * 2.6);
        zone(w, { look: 'bolt', shape: 'line', at: along(side, turn, -12), angle: turn, r: 24, width: 0.5, warn: 0.95, live: 0.14, damage: 18, by });
      }
      foe.count += 1;
      if (foe.count < 2) foe.t = 1.15;
      else rest(foe, 1.1);
      return;
    }
    case 'spiral':
      for (let i = 0; i < 3; i++) shoot(w, { look: 'spark', at: foe.at, angle: foe.count * 0.29 + (i * Math.PI * 2) / 3, speed: 5.2, damage: 12, r: 0.3, seconds: 3, by });
      foe.count += 1;
      if (foe.count < 26) foe.t = 0.1;
      else rest(foe, 1);
      return;
    case 'slam':
      swipe(w, foe, 4, 26);
      zone(w, { look: 'ring', shape: 'ring', at: along(foe.at, foe.heading, 1.6), r: 8, warn: 0.05, live: 1, damage: 16, by });
      rest(foe, angry ? 0.9 : 1.3);
      return;
    case 'babies':
      if (w.foes.filter((f) => f.hp > 0 && f.kind === 'cherub').length < 2) for (const s of [-1, 1]) w.spawn('cherub', { x: foe.at.x + s * 2.5, y: foe.at.y + 1 }, -1);
      rest(foe, 0.8);
      return;
    case 'dart': {
      // Straight through where he was standing, claws first. Three times when she's cross.
      if (foe.count % 2 === 0) {
        foe.count += 1;
        foe.mode = 'strike';
        foe.t = 0.34;
        foe.landed = false;
      }
      foe.at = slide(w.terrain, along(foe.at, foe.heading, 17 * DT), foe.r);
      if (!foe.landed && dist(foe.at, hero.at) < foe.r + HERO.r + 0.35) foe.landed = hurtHero(w, 17, foe.at, by);
      if (foe.t > 0) return;
      foe.count += 1;
      if (foe.count >= (angry ? 6 : 4)) { rest(foe, 0.6); return; }
      foe.mode = 'windup';
      foe.t = 0.36 * DIFFICULTY[w.difficulty].warning;
      foe.heading = aim;
      zone(w, { look: 'charge', shape: 'line', at: foe.at, angle: aim, r: 8, width: 0.55, warn: 0.36, live: 0.01, damage: 0, by });
      return;
    }
    case 'plates':
      // Somebody else's best china.
      for (let i = 0; i < 3; i++) shoot(w, { look: 'shard', at: along(foe.at, aim, 0.6), angle: aim + (i - 1) * 0.3 + (foe.count % 2 ? 0.15 : 0), speed: 8, damage: 12, r: 0.26, by });
      foe.count += 1;
      if (foe.count < (angry ? 5 : 3)) foe.t = 0.3;
      else rest(foe, 0.8);
      return;
    case 'whirl':
      zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 6.5, warn: 0.02, live: 0.8, damage: 14, by });
      foe.count += 1;
      if (foe.count < 2) foe.t = 0.5;
      else rest(foe, 0.7);
      return;
    case 'preen': stun(w, foe, kind, 2.2, 'preen'); return;
    case 'gaze': {
      // She looks where you are, then where you're going. Get behind something.
      zone(w, { look: 'gaze', shape: 'line', at: along(foe.at, aim, 0.4), angle: aim, r: 15, width: 1.15, warn: 0.85, live: 0.4, damage: 25, by });
      foe.heading = aim;
      foe.count += 1;
      if (foe.count < (angry ? 4 : 2)) foe.t = 0.75;
      else rest(foe, 1.1);
      return;
    }
    case 'snakes':
      for (let i = w.foes.filter((f) => f.hp > 0 && f.kind === 'snake').length; i < (angry ? 4 : 3); i++) w.spawn('snake', slide(w.terrain, along(foe.at, w.random() * 6.3, 1.8), 0.4), -1);
      rest(foe, 0.8);
      return;
    case 'spit':
      for (let i = 0; i < 5; i++) shoot(w, { look: 'venom', at: along(foe.at, aim, 0.9), angle: aim + (i - 2) * 0.2 + (foe.count % 2 ? 0.1 : 0), speed: angry ? 7.6 : 6.4, damage: 13, r: 0.28, by });
      foe.count += 1;
      if (foe.count < (angry ? 4 : 3)) foe.t = 0.5;
      else rest(foe, 0.9);
      return;
    case 'whip':
      zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 8, warn: 0.02, live: 1, damage: 16, by });
      for (let i = 0; i < 10; i++) shoot(w, { look: 'venom', at: foe.at, angle: (i / 10) * Math.PI * 2 + foe.count * 0.31, speed: 5, damage: 12, r: 0.28, by });
      foe.count += 1;
      if (foe.count < 3) foe.t = 0.7;
      else rest(foe, 1);
      return;
    case 'hammer':
      // One, two, three, each a step closer.
      foe.heading = aim;
      foe.at = slide(w.terrain, along(foe.at, aim, Math.min(1.4, Math.max(0, dist(foe.at, hero.at) - 2))), foe.r);
      zone(w, { look: 'slam', at: along(foe.at, aim, 1.9), r: 2.2, warn: 0.3, live: 0.12, damage: 26, by });
      foe.count += 1;
      if (foe.count < (angry ? 4 : 3)) foe.t = 0.72;
      else rest(foe, 1);
      return;
    case 'coals':
      for (let i = 0; i < (angry ? 3 : 2); i++) zone(w, { look: 'fire', at: i === 0 ? hero.at : along(hero.at, w.random() * 6.3, 1.6 + w.random() * 3), r: 1.25, warn: 0.8, live: 1.1, damage: 17, by: 'a hot coal' });
      foe.count += 1;
      if (foe.count < 5) foe.t = 0.36;
      else rest(foe, 0.9);
      return;
    case 'quake':
      zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 11, warn: 0.02, live: 1.4, damage: 18, by });
      foe.count += 1;
      if (foe.count < 3) foe.t = 0.55;
      else rest(foe, 1.1);
      return;
    case 'bellows': {
      // A wall of fire that sweeps round. Walk with it.
      const way = foe.side;
      if (foe.count === 0) foe.target = { x: Math.cos(aim - way * 0.9), y: Math.sin(aim - way * 0.9) };
      const start = Math.atan2(foe.target.y, foe.target.x);
      zone(w, { look: 'fire', shape: 'line', at: along(foe.at, start + way * foe.count * 0.3, 0.9), angle: start + way * foe.count * 0.3, r: 9, width: 0.6, warn: 0.5, live: 0.35, damage: 18, by });
      foe.count += 1;
      if (foe.count < 8) foe.t = 0.16;
      else rest(foe, 1.4);
      return;
    }
    case 'mirror': stun(w, foe, kind, 2.6, 'mirror'); return;
    case 'lens': stun(w, foe, kind, 2.8, 'lens'); return;
    case 'argue': stun(w, foe, kind, 2.6, 'argue'); return;
    case 'yawn': stun(w, foe, kind, 2.4, 'yawn'); return;
    default: rest(foe, 0.5);
  }
}

export function stepBoss(w: World, foe: Foe): void {
  const kind = foe.kind as BossKind;
  const { hero } = w;
  foe.prev = { ...foe.at };
  foe.hurt = Math.max(0, foe.hurt - DT);
  foe.age += DT;
  if (!foe.awake || w.phase !== 'playing') return;
  foe.t -= DT;
  if (foe.phase === 0 && foe.hp < foe.maxHp * 0.5 && foe.mode !== 'strike') {
    foe.phase = 1;
    foe.turn = 0;
    w.events.push({ type: 'bossPhase', kind });
    zone(w, { look: 'ring', shape: 'ring', at: foe.at, r: 6, warn: 0.3, live: 0.7, damage: 10, by: WHO[kind] });
    rest(foe, 1);
    return;
  }
  const aim = angleTo(foe.at, hero.at);
  switch (foe.mode) {
    case 'windup':
      // A charge goes where he was looking when he decided. That's why it works.
      if (foe.plan !== 'charge' && foe.plan !== 'dart') foe.heading = turnTowards(foe.heading, aim, 4 * DT);
      else foe.heading = w.zones.findLast((z) => z.look === 'charge')?.angle ?? foe.heading;
      if (foe.t <= 0) perform(w, foe, kind);
      return;
    case 'strike': perform(w, foe, kind); return;
    case 'stun':
      if (foe.t <= 0) rest(foe, 0.3);
      return;
    case 'recover': {
      foe.heading = turnTowards(foe.heading, aim, 3 * DT);
      const { speed } = BOSSES[kind];
      if (dist(foe.at, hero.at) > foe.r + 1.6) {
        const to = slide(w.terrain, along(foe.at, aim, speed * DT), foe.r);
        if (!blocked(w.terrain, to, foe.r * 0.6)) foe.at = to;
      }
      if (foe.t <= 0) choose(w, foe, kind);
      return;
    }
    default: rest(foe, 0.9);
  }
}
