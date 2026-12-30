import { along, angleTo, dist, turnTowards } from './geometry.ts';
import { flies, hurtHero, knock, shoot, zone } from './combat.ts';
import { blocked, slide } from './terrain.ts';
import { CHAMPION, DIFFICULTY, DT, FOES, HERO, PARTY } from './tuning.ts';
import type { FoeKind } from './types.ts';
import type { Foe, World } from './world.ts';

const NAMES: Record<FoeKind, string> = { crab: 'a crab', bee: 'a bee', bat: 'a bat', book: 'a book', satyr: 'a satyr', hedge: 'a hedge', ember: 'a spark', golem: 'a robot', pot: 'a pot', snake: 'a hairdo', bones: 'a skeleton', shade: 'a ghost', harpy: 'a harpy', cherub: 'a baby', statue: 'a statue' };

function walk(w: World, foe: Foe, angle: number, speed: number): void {
  foe.heading = turnTowards(foe.heading, angle, 9 * DT);
  let step = slide(w.terrain, along(foe.at, angle, speed * DT), foe.r, flies(foe));
  // Bumped into something: feel along it rather than walking on the spot.
  if (dist(step, foe.at) < speed * DT * 0.35) step = slide(w.terrain, along(foe.at, angle + foe.side * 1.3, speed * DT), foe.r, flies(foe));
  foe.at = step;
}

function begin(w: World, foe: Foe, mode: Foe['mode'], seconds: number): void {
  foe.mode = mode;
  foe.t = seconds;
  if (mode === 'windup') {
    foe.t *= DIFFICULTY[w.difficulty].warning;
    w.events.push({ type: 'windup', id: foe.id, at: { ...foe.at } });
  }
}

/** Only a few may attack at once, so a crowd is a fight and not a blender. */
const myTurn = (w: World, foe: Foe): boolean => {
  const busy = w.foes.filter((f) => f.hp > 0 && f !== foe && (f.mode === 'windup' || f.mode === 'strike')).length;
  return busy < DIFFICULTY[w.difficulty].attackers + (w.omens.includes('crowd') ? 1 : 0) + PARTY.attackers * (w.crew - 1);
};

const bulk = (foe: Foe): number => (foe.champion ? CHAMPION.damage : foe.elite ? 1.3 : 1);

function strike(w: World, foe: Foe, kind: FoeKind): void {
  const stats = FOES[kind];
  const damage = stats.damage * bulk(foe);
  const aim = angleTo(foe.at, w.hero.at);
  const by = NAMES[kind];
  switch (kind) {
    case 'pot': begin(w, foe, 'strike', 0.42); break;
    case 'snake': begin(w, foe, 'strike', 0.2); break;
    case 'bones': begin(w, foe, 'strike', 0.17); break;
    case 'harpy': begin(w, foe, 'strike', 0.55); break;
    case 'satyr': begin(w, foe, 'strike', 0.55); break;
    case 'crab': begin(w, foe, 'strike', 0.26); break;
    case 'bee': case 'bat': begin(w, foe, 'strike', 0.45); break;
    case 'book':
      for (let i = 0; i < (foe.elite || foe.champion ? 7 : 5); i++) shoot(w, { look: 'letter', at: along(foe.at, aim, 0.5), angle: aim + (i - (foe.elite || foe.champion ? 3 : 2)) * 0.24, speed: 5.6 + (i % 2) * 1.2, damage, r: 0.22, by });
      begin(w, foe, 'recover', stats.recover);
      break;
    case 'golem': begin(w, foe, 'strike', 1.2); break;
    case 'hedge':
      zone(w, { look: 'thorn', at: along(foe.at, foe.heading, 0.8), r: 1.75, warn: 0.05, live: 0.2, damage, by });
      begin(w, foe, 'recover', stats.recover);
      break;
    case 'ember':
      for (let i = 0; i < (foe.elite ? 3 : 1); i++) zone(w, { look: 'fire', at: i === 0 ? w.hero.at : along(w.hero.at, w.random() * 6.3, 2), r: 1.15, warn: 0.75, live: 0.8, damage, by });
      begin(w, foe, 'recover', stats.recover);
      break;
    case 'shade':
      for (const spread of foe.elite ? [-0.25, 0.25] : [0]) shoot(w, { look: 'soul', at: along(foe.at, aim, 0.5), angle: aim + spread, speed: 5.6, damage, r: 0.3, by });
      begin(w, foe, 'recover', stats.recover);
      break;
    case 'cherub':
      for (const spread of [-0.22, 0, 0.22]) shoot(w, { look: 'arrow', at: along(foe.at, aim, 0.4), angle: aim + spread, speed: 8, damage, r: 0.2, by });
      begin(w, foe, 'recover', stats.recover);
      break;
    case 'statue':
      zone(w, { look: 'slam', at: along(foe.at, foe.heading, 0.9), r: 1.9, warn: 0.05, live: 0.12, damage, by });
      begin(w, foe, 'recover', stats.recover);
      break;
  }
}

export function stepFoe(w: World, foe: Foe): void {
  const kind = foe.kind as FoeKind;
  const stats = FOES[kind];
  const { hero } = w;
  foe.prev = { ...foe.at };
  foe.hurt = Math.max(0, foe.hurt - DT);
  foe.t -= DT;
  foe.age += DT;
  knock(w, foe);
  const d = dist(foe.at, hero.at);
  const aim = angleTo(foe.at, hero.at);

  if (!foe.awake) {
    // Everybody waits for the play to finish.
    if (w.scenes.some((s) => s.room === foe.room)) return;
    // A hedge waits until you're close enough to feel silly.
    if (d < (kind === 'hedge' ? 2.9 : 7.5) && w.phase === 'playing') {
      foe.awake = true;
      // Friends in the same room notice too.
      for (const f of w.foes) if (f.room === foe.room && dist(f.at, foe.at) < 6 && f.kind !== 'hedge') f.awake = true;
      foe.t = 0.3 + w.random() * 0.5;
    }
    return;
  }
  if (w.phase !== 'playing') return;

  switch (foe.mode) {
    case 'stun':
      if (foe.t <= 0) begin(w, foe, 'near', 0.15);
      return;
    case 'windup':
      foe.heading = turnTowards(foe.heading, aim, (kind === 'statue' ? 1.4 : kind === 'satyr' ? 2.6 : 5) * DT);
      if (foe.t <= 0) strike(w, foe, kind);
      return;
    case 'strike': {
      const speed = { pot: 6.4, snake: 8.5, bones: 9, harpy: 10.5, satyr: 10.5, golem: 4.6, crab: 9, bee: 9, bat: 9 }[kind as 'pot'] ?? 0;
      // It spins, and it steers. Not well.
      if (kind === 'golem') foe.heading = turnTowards(foe.heading, aim, 1.7 * DT);
      foe.at = slide(w.terrain, along(foe.at, foe.heading, speed * DT), foe.r, flies(foe));
      if (kind === 'pot') foe.z = Math.sin(Math.max(0, foe.t / 0.42) * Math.PI) * 1.1;
      const touching = d < foe.r + HERO.r + (kind === 'bones' ? 0.45 : 0.16) && foe.z < 0.5;
      if (touching && !foe.landed) foe.landed = hurtHero(w, stats.damage * bulk(foe), foe.at, NAMES[kind]);
      if (foe.t <= 0) {
        foe.z = 0;
        foe.landed = false;
        begin(w, foe, 'recover', stats.recover);
      }
      return;
    }
    case 'recover':
      if (kind === 'harpy' || kind === 'cherub' || kind === 'ember' || kind === 'bee' || kind === 'bat' || kind === 'book') walk(w, foe, aim + Math.PI, stats.speed * 0.6);
      if (foe.t <= 0) begin(w, foe, 'near', 0.1 + w.random() * 0.5);
      return;
    default:
  }

  // Closing in, circling, or keeping a polite distance.
  const shy = kind === 'shade' || kind === 'cherub' || kind === 'ember' || kind === 'book';
  const small = kind === 'bee' || kind === 'bat';
  if (kind === 'shade' && d < 2.2 && foe.cool <= 0) {
    for (let i = 0; i < 12; i++) {
      const to = along(hero.at, w.random() * Math.PI * 2, 4.5 + w.random() * 1.5);
      if (blocked(w.terrain, to, 0.5)) continue;
      w.events.push({ type: 'blink', from: { ...foe.at }, to: { ...to } });
      foe.at = to;
      foe.prev = { ...to };
      foe.cool = 4;
      break;
    }
  }
  foe.cool -= DT;
  if (d < stats.range && foe.t <= 0 && myTurn(w, foe)) {
    foe.heading = aim;
    begin(w, foe, 'windup', stats.windup);
    return;
  }
  const ideal = shy ? 5.2 : small ? 2.6 : kind === 'harpy' || kind === 'satyr' ? 4 : kind === 'golem' ? 2.6 : kind === 'pot' ? 3.2 : stats.range * 0.75;
  const speed = stats.speed * (foe.elite ? 1.12 : 1) * (kind === 'pot' ? 0.4 : 1);
  if (d > ideal + 0.5) walk(w, foe, aim + (kind === 'snake' || small ? Math.sin(foe.age * 7) * 0.7 : 0), speed);
  else if (shy && d < ideal - 1) walk(w, foe, aim + Math.PI, speed);
  else walk(w, foe, aim + foe.side * 1.5, speed * 0.55);
  if (kind === 'pot') foe.z = Math.abs(Math.sin(foe.age * 8)) * 0.18;
}

/** Keeps a crowd from standing inside itself. */
export function spreadOut(w: World): void {
  const alive = w.foes.filter((f) => f.hp > 0 && f.awake);
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const [a, b] = [alive[i]!, alive[j]!];
      const d = dist(a.at, b.at);
      const gap = (a.r + b.r) * 0.95;
      if (d >= gap || d === 0) continue;
      const shove = (gap - d) / 2;
      const angle = angleTo(a.at, b.at);
      const [am, bm] = [a.r > b.r * 1.4 ? 0.1 : 1, b.r > a.r * 1.4 ? 0.1 : 1];
      a.at = slide(w.terrain, along(a.at, angle + Math.PI, shove * am), a.r, flies(a));
      b.at = slide(w.terrain, along(b.at, angle, shove * bm), b.r, flies(b));
    }
  }
}
