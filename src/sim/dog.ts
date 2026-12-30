import { angleDelta, angleTo, approach, clamp, copy, dist, TAU, turnTowards } from './geometry.ts';
import { listen, newEar, type Ear } from './ear.ts';
import { canSeeBetween, castSight } from './grid.ts';
import { lightAt } from './lamps.ts';
import { clearRun, findPath, nearestIn } from './path.ts';
import { DOG, DT, SOUND } from './tuning.ts';
import type { Cause, Vec, Waypoint } from './types.ts';
import type { World } from './world.ts';

/**
 * patrol → stare → investigate → search → patrol
 *             ↘ chase → search ↗
 * and from patrol to guard, when HUSHNET reports something too far away to run to.
 */
export type DogMode = 'patrol' | 'guard' | 'stare' | 'investigate' | 'chase' | 'search';

export interface Dog {
  id: string;
  name: string;
  route: Waypoint[];
  leg: number;
  pos: Vec;
  prev: Vec;
  heading: number;
  speed: number;
  mode: DogMode;
  /** Seconds in the current mode. */
  modeTime: number;
  /** Seconds left standing at a waypoint or sniffing a spot. */
  pause: number;
  path: Vec[];
  pathAge: number;
  ear: Ear;
  /** 0 to 1. At 1 he is sure he can see a cat. */
  sight: number;
  lastSeen: Vec | null;
  sinceSeen: number;
  spots: Vec[];
  chased: boolean;
  watchedYouHide: boolean;
  /** Why he is doing what he's doing, oldest reason first. */
  because: Cause[];
}

export function newDog(id: string, name: string, route: Waypoint[]): Dog {
  const start = route[0]!;
  return {
    id, name, route, leg: 0, pos: copy(start.at), prev: copy(start.at), heading: start.look ?? 0, speed: 0,
    mode: 'patrol', modeTime: 0, pause: start.wait ?? 0, path: [], pathAge: 0, ear: newEar(SOUND.ambient),
    sight: 0, lastSeen: null, sinceSeen: Infinity, spots: [], chased: false, watchedYouHide: false, because: [],
  };
}

function setMode(dog: Dog, mode: DogMode): void {
  dog.mode = mode;
  dog.modeTime = 0;
}

function pathTo(w: World, dog: Dog, target: Vec): void {
  dog.path = findPath(w.grid, dog.pos, nearestIn(w.grid, w.dogArea, target), DOG.radius);
  dog.pathAge = 0;
}

/** Walks along the current path. Returns true once he gets there. */
function followPath(dog: Dog, topSpeed: number, turnRate: number): boolean {
  while (dog.path.length > 0 && dist(dog.pos, dog.path[0]!) < 0.08) dog.path.shift();
  const next = dog.path[0];
  if (!next) {
    dog.speed = approach(dog.speed, 0, DOG.accel * DT);
    return true;
  }
  const way = angleTo(dog.pos, next);
  dog.heading = turnTowards(dog.heading, way, turnRate * DT);
  // He slows for sharp turns, which is when a cat gets away.
  const facing = Math.max(0.15, Math.cos(clamp(angleDelta(dog.heading, way), -1.5, 1.5)));
  dog.speed = approach(dog.speed, topSpeed * facing, DOG.accel * DT);
  const step = Math.min(dog.speed * DT, dist(dog.pos, next));
  dog.pos = { x: dog.pos.x + Math.cos(way) * step, y: dog.pos.y + Math.sin(way) * step };
  return false;
}

export function viewOf(dog: Dog): { range: number; half: number } {
  return dog.mode === 'chase' ? DOG.chaseView : DOG.view;
}

/** How fast he is noticing the cat right now, per second. 0 if he can't see it. */
function noticing(w: World, dog: Dog): number {
  const { cat } = w;
  if (cat.hiddenIn) return 0;
  const d = dist(dog.pos, cat.pos);
  const view = viewOf(dog);
  if (d > view.range || !canSeeBetween(w.grid, dog.pos, cat.pos)) return 0;
  if (d < DOG.nose) return 6;
  if (Math.abs(angleDelta(dog.heading, angleTo(dog.pos, cat.pos))) > view.half) return 0;
  const near = 1 - d / view.range;
  const exposure = 0.45 + 0.8 * lightAt(w.lamps, cat.pos).light;
  return exposure * (0.75 + 3.6 * near ** 1.2) * (cat.gait === 'sprint' ? 1.25 : 1);
}

const heardIt = (cause: Cause): boolean => cause.why === 'lamp' || cause.why === 'ears';

/** Keeps the latest reason of each sort: a message, his own ears, his own eyes, and watching you hide. */
function remember(dog: Dog, cause: Cause): void {
  dog.because = [...dog.because.filter((old) => old.why !== cause.why), cause];
}

function investigate(w: World, dog: Dog, at: Vec, cause: Cause): void {
  // Footsteps come several a second. Following them is one investigation, not twenty.
  const following = dog.mode === 'investigate' && heardIt(cause) && dog.because.some(heardIt);
  setMode(dog, 'investigate');
  remember(dog, cause);
  dog.pause = 0;
  pathTo(w, dog, at);
  if (!following) w.events.push({ type: 'dogCurious', dog: dog.id, cause });
}

/**
 * HUSHNET got through. A dog already running after the cat has better things to do.
 * If the noise is close he goes to look. If it's far off he goes to stand by whatever is worth stealing, because
 * otherwise a cat could sprint everywhere and he would always arrive just after it left.
 */
export function receiveMessage(w: World, dog: Dog, cause: Extract<Cause, { why: 'lamp' }>): void {
  w.events.push({ type: 'dogMessaged', dog: dog.id, lamp: cause.lamp });
  if (dog.mode === 'chase') return;
  if (w.cat.carrying || dist(dog.pos, cause.heard.at) <= DOG.tooFar) {
    investigate(w, dog, cause.heard.at, cause);
    return;
  }
  setMode(dog, 'guard');
  remember(dog, cause);
  dog.leg = 0;
  dog.pause = DOG.guardSeconds;
  pathTo(w, dog, dog.route[0]!.at);
  w.events.push({ type: 'dogGuard', dog: dog.id, lamp: cause.lamp });
}

/** Stands at the first stop on his route, looking around more than usual. */
function guard(w: World, dog: Dog): void {
  if (!followPath(dog, DOG.speed.investigate, DOG.turn.calm)) return;
  dog.pause -= DT;
  dog.heading = turnTowards(dog.heading, (dog.route[0]!.look ?? 0) + Math.sin(w.time * 1.3) * 0.8, DOG.turn.calm * DT);
  if (dog.pause > 0) return;
  setMode(dog, 'patrol');
  dog.because = [];
}

function startChase(w: World, dog: Dog): void {
  const cause: Cause = { why: 'eyes', metres: dist(dog.pos, w.cat.pos), lamp: litBy(w) };
  setMode(dog, 'chase');
  remember(dog, cause);
  dog.chased = true;
  dog.watchedYouHide = false;
  dog.pause = DOG.startle;
  dog.lastSeen = copy(w.cat.pos);
  dog.sinceSeen = 0;
  dog.path = [];
  w.events.push({ type: 'dogChase', dog: dog.id, cause });
}

function litBy(w: World): string | null {
  const { light, lamp } = lightAt(w.lamps, w.cat.pos);
  return light > 0.25 ? lamp : null;
}

function startSearch(w: World, dog: Dog, around: Vec, count: number): void {
  setMode(dog, 'search');
  dog.spots = [];
  // Boxes first. He is a dog, he has met cats.
  const box = w.level.boxes.find((b) => dist(b.at, around) < 4);
  if (box && count > 1) dog.spots.push(nearestIn(w.grid, w.dogArea, { x: box.at.x, y: box.at.y + 0.6 }));
  for (let tries = 0; dog.spots.length < count && tries < 24; tries++) {
    const angle = w.random() * TAU;
    const reach = 1.5 + w.random() * 2.5;
    const spot = { x: around.x + Math.cos(angle) * reach, y: around.y + Math.sin(angle) * reach };
    const index = Math.floor(spot.y) * w.grid.width + Math.floor(spot.x);
    if (w.dogArea.has(index)) dog.spots.push(spot);
  }
  dog.pause = DOG.sniffSeconds;
  dog.path = [];
  w.events.push({ type: 'dogSniff', dog: dog.id, at: copy(dog.pos) });
}

function backToPatrol(w: World, dog: Dog): void {
  w.events.push({ type: 'dogGaveUp', dog: dog.id, afterChase: dog.chased });
  setMode(dog, 'patrol');
  dog.because = [];
  dog.chased = false;
  dog.lastSeen = null;
  dog.pause = 0;
  // Rejoin the route at the closest stop, not wherever he left it.
  let best = 0;
  dog.route.forEach((stop, i) => {
    if (dist(stop.at, dog.pos) < dist(dog.route[best]!.at, dog.pos)) best = i;
  });
  dog.leg = best;
  pathTo(w, dog, dog.route[best]!.at);
}

function patrol(w: World, dog: Dog): void {
  const stop = dog.route[dog.leg]!;
  if (dog.pause > 0) {
    dog.pause -= DT;
    dog.speed = approach(dog.speed, 0, DOG.accel * DT);
    if (stop.look !== undefined) dog.heading = turnTowards(dog.heading, stop.look + Math.sin(w.time * 1.6) * 0.45, DOG.turn.calm * DT);
    if (dog.pause <= 0) {
      dog.leg = (dog.leg + 1) % dog.route.length;
      pathTo(w, dog, dog.route[dog.leg]!.at);
    }
    return;
  }
  if (followPath(dog, DOG.speed.patrol, DOG.turn.calm)) dog.pause = Math.max(DT, stop.wait ?? 0);
}

function chase(w: World, dog: Dog): void {
  const { cat } = w;
  const d = dist(dog.pos, cat.pos);
  const sees = noticing(w, dog) > 0;
  if (sees) {
    dog.lastSeen = copy(cat.pos);
    dog.sinceSeen = 0;
  } else {
    dog.sinceSeen += DT;
    if (cat.hiddenIn && dog.sinceSeen <= DOG.hunch) {
      if (!dog.watchedYouHide) remember(dog, { why: 'box' });
      dog.watchedYouHide = true;
      dog.lastSeen = copy(cat.pos);
    } else if (!cat.hiddenIn) {
      dog.watchedYouHide = false;
      if (dog.sinceSeen <= DOG.hunch) dog.lastSeen = copy(cat.pos);
    }
  }

  if (cat.pounce && d < 0.9 && !cat.pounce.overDog) {
    cat.pounce.overDog = true;
    w.events.push({ type: 'overDog', dog: dog.id });
  }
  const cornered = !cat.pounce && (!cat.hiddenIn || dog.watchedYouHide);
  if (cornered && d < DOG.catchRange + (cat.hiddenIn ? 0.35 : 0)) {
    w.phase = 'caught';
    w.events.push({ type: 'caught', dog: dog.id, because: [...dog.because] });
    return;
  }

  if (dog.pause > 0) {
    dog.pause -= DT;
    dog.speed = 0;
    dog.heading = turnTowards(dog.heading, angleTo(dog.pos, dog.lastSeen!), DOG.turn.chase * DT);
    return;
  }

  dog.pathAge += DT;
  const target = dog.lastSeen!;
  if (sees && clearRun(w.grid, dog.pos, target, DOG.radius)) dog.path = [copy(target)];
  else if (dog.pathAge > 0.22 || dog.path.length === 0) pathTo(w, dog, target);

  const arrived = followPath(dog, DOG.speed.chase, DOG.turn.chase);
  if (!sees && dog.sinceSeen > DOG.hunch && (arrived || dog.sinceSeen > 4)) {
    w.events.push({ type: 'dogLost', dog: dog.id });
    dog.sight = 0;
    startSearch(w, dog, dog.pos, 3);
  }
}

function search(w: World, dog: Dog): void {
  if (dog.pause > 0) {
    dog.pause -= DT;
    dog.speed = approach(dog.speed, 0, DOG.accel * DT);
    dog.heading += Math.sin(dog.modeTime * 3.2) * 1.5 * DT;
    if (dog.pause > 0) return;
    const spot = dog.spots.shift();
    if (!spot) {
      backToPatrol(w, dog);
      return;
    }
    pathTo(w, dog, spot);
  }
  if (followPath(dog, DOG.speed.search, DOG.turn.calm)) {
    dog.pause = DOG.sniffSeconds;
    w.events.push({ type: 'dogSniff', dog: dog.id, at: copy(dog.pos) });
  }
}

export function stepDog(w: World, dog: Dog): void {
  dog.prev = copy(dog.pos);
  dog.modeTime += DT;

  if (dog.mode === 'chase') {
    chase(w, dog);
    return;
  }

  const rate = noticing(w, dog);
  dog.sight = clamp(dog.sight + (rate > 0 ? rate : -0.55) * DT, 0, 1);
  if (dog.sight >= 1) {
    startChase(w, dog);
    return;
  }

  if (listen(dog.ear, DOG.ear, w.grid, dog.pos, w.noises, SOUND.ambient) && dog.ear.heard) {
    const heard = { ...dog.ear.heard };
    dog.ear = newEar(SOUND.ambient);
    investigate(w, dog, heard.at, { why: 'ears', heard, metres: dist(dog.pos, heard.at) });
  }

  // Half-noticed something: stop and stare. It gives the player a beat to freeze or slip away.
  if (dog.sight > 0.4 && rate > 0 && (dog.mode === 'patrol' || dog.mode === 'guard' || dog.mode === 'search')) {
    setMode(dog, 'stare');
    dog.lastSeen = copy(w.cat.pos);
  }

  if (dog.mode === 'patrol') patrol(w, dog);
  else if (dog.mode === 'guard') guard(w, dog);
  else if (dog.mode === 'search') search(w, dog);
  else if (dog.mode === 'stare') {
    if (rate > 0) dog.lastSeen = copy(w.cat.pos);
    dog.speed = approach(dog.speed, 0, DOG.accel * DT);
    dog.heading = turnTowards(dog.heading, angleTo(dog.pos, dog.lastSeen!), DOG.turn.calm * DT);
    if (dog.modeTime > 1.1 && rate === 0) {
      investigate(w, dog, dog.lastSeen!, { why: 'eyes', metres: dist(dog.pos, dog.lastSeen!), lamp: litBy(w) });
    }
  } else if (followPath(dog, DOG.speed.investigate, DOG.turn.calm * 1.6)) {
    startSearch(w, dog, dog.pos, 2);
  }
}

/** The shape his torch lights up. It is also exactly what he can see, so what you see is what you get. */
export function torchShape(w: World, dog: Dog, rays: number): Vec[] {
  const { range, half } = viewOf(dog);
  const points: Vec[] = [copy(dog.pos)];
  for (let i = 0; i <= rays; i++) {
    const angle = dog.heading - half + (2 * half * i) / rays;
    const reach = castSight(w.grid, dog.pos, angle, range);
    points.push({ x: dog.pos.x + Math.cos(angle) * reach, y: dog.pos.y + Math.sin(angle) * reach });
  }
  return points;
}
