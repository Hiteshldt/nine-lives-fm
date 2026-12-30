import { copy, dist, lerp } from './geometry.ts';
import { blocksFlying, blocksWalking, circleHits, pushOut, surfaceAt, type Grid } from './grid.ts';
import { CARRY_SPRINT_DB, CAT, DT, loudness } from './tuning.ts';
import type { InputFrame, NoiseKind, Vec } from './types.ts';
import type { World } from './world.ts';

export type Gait = 'still' | 'walk' | 'sprint';

export interface Cat {
  pos: Vec;
  /** Where it was last step, so the renderer can draw in between. */
  prev: Vec;
  vel: Vec;
  /** Radians. Kept when standing still, so the cat stays facing the way it was going. */
  heading: number;
  gait: Gait;
  sinceStep: number;
  pounce: { from: Vec; to: Vec; t: number; seconds: number; overDog: boolean } | null;
  cooldown: number;
  hiddenIn: string | null;
  exitAt: Vec | null;
  carrying: boolean;
  /** 0 to 1 while working the part loose, or null. */
  grab: number | null;
  idle: number;
}

export function newCat(at: Vec): Cat {
  return {
    pos: copy(at),
    prev: copy(at),
    vel: { x: 0, y: 0 },
    heading: 0,
    gait: 'still',
    sinceStep: 0,
    pounce: null,
    cooldown: 0,
    hiddenIn: null,
    exitAt: null,
    carrying: false,
    grab: null,
    idle: 0,
  };
}

/** The thing the paw button would act on right now. */
export type Prompt =
  { do: 'grab'; at: Vec } | { do: 'hide'; at: Vec; id: string } | { do: 'leave'; at: Vec; id: string } | { do: 'knock'; at: Vec; id: string };

export function findPrompt(w: World): Prompt | null {
  const { cat } = w;
  if (cat.pounce || cat.grab !== null) return null;
  if (cat.hiddenIn) return { do: 'leave', at: cat.pos, id: cat.hiddenIn };
  if (!cat.carrying && dist(cat.pos, w.level.loot) < CAT.reach.loot) return { do: 'grab', at: w.level.loot };
  const box = w.level.boxes.find((b) => dist(cat.pos, b.at) < CAT.reach.box);
  if (box) return { do: 'hide', at: box.at, id: box.id };
  const prop = w.props.find((p) => p.state === 'up' && dist(cat.pos, p.at) < CAT.reach.prop);
  if (prop) return { do: 'knock', at: prop.at, id: prop.id };
  return null;
}

/**
 * Works out where a pounce ends before it starts, so the cat can never land inside a fence.
 * It aims for the full range, stretches a little to clear whatever is underneath, and otherwise falls short.
 */
export function planPounce(g: Grid, from: Vec, heading: number): Vec {
  const { range, stretch } = CAT.pounce;
  const point = (d: number): Vec => ({ x: from.x + Math.cos(heading) * d, y: from.y + Math.sin(heading) * d });
  let furthest = 0;
  while (furthest < range + stretch && !circleHits(g, point(furthest + 0.1), CAT.radius, blocksFlying)) furthest += 0.1;
  const fits = (d: number): boolean => d <= furthest && !circleHits(g, point(d), CAT.radius, blocksWalking);
  for (let d = range; d <= range + stretch; d += 0.1) if (fits(d)) return point(d);
  for (let d = Math.min(range, furthest); d > 0; d -= 0.1) if (fits(d)) return point(d);
  return copy(from);
}

function makeNoise(w: World, kind: NoiseKind, extraDb = 0): void {
  const surface = surfaceAt(w.grid, w.cat.pos);
  w.addNoise(kind, surface, w.cat.pos, loudness(kind, surface) + extraDb);
}

function usePaw(w: World, prompt: Prompt | null): void {
  const { cat, events } = w;
  if (!prompt) {
    events.push({ type: 'swipe', at: copy(cat.pos) });
    return;
  }
  if (prompt.do === 'grab') {
    cat.grab = 0;
    cat.gait = 'still';
    cat.vel = { x: 0, y: 0 };
    events.push({ type: 'grabStart', at: copy(prompt.at) });
  } else if (prompt.do === 'hide') {
    cat.exitAt = pushOut(w.grid, cat.pos, CAT.radius, blocksWalking);
    cat.hiddenIn = prompt.id;
    cat.pos = copy(prompt.at);
    cat.vel = { x: 0, y: 0 };
    cat.gait = 'still';
    events.push({ type: 'hide', box: prompt.id, at: copy(prompt.at) });
  } else if (prompt.do === 'leave') {
    cat.hiddenIn = null;
    cat.pos = cat.exitAt ?? cat.pos;
    cat.prev = copy(cat.pos);
    cat.exitAt = null;
    events.push({ type: 'unhide', box: prompt.id, at: copy(prompt.at) });
  } else {
    const prop = w.props.find((p) => p.id === prompt.id)!;
    prop.state = 'wobbling';
    events.push({ type: 'swipe', at: copy(cat.pos) }, { type: 'wobble', prop: prop.id, at: copy(prop.at) });
  }
}

export function stepCat(w: World, input: InputFrame): void {
  const { cat, grid, events } = w;
  cat.prev = copy(cat.pos);
  cat.cooldown = Math.max(0, cat.cooldown - DT);

  if (cat.pounce) {
    const p = cat.pounce;
    p.t = Math.min(1, p.t + DT / p.seconds);
    cat.pos = { x: lerp(p.from.x, p.to.x, p.t), y: lerp(p.from.y, p.to.y, p.t) };
    if (p.t < 1) return;
    cat.pounce = null;
    cat.cooldown = CAT.pounce.cooldown;
    cat.sinceStep = 0;
    // A released stick should land exactly on the preview.
    const pace = Math.hypot(input.x, input.y) > 0.15 ? CAT.walk : 0;
    cat.vel = { x: Math.cos(cat.heading) * pace, y: Math.sin(cat.heading) * pace };
    events.push({ type: 'land', at: copy(cat.pos), surface: surfaceAt(grid, cat.pos) });
    makeNoise(w, 'land');
    return;
  }

  const push = Math.min(1, Math.hypot(input.x, input.y));
  const moving = push > 0.15;

  if (cat.hiddenIn) {
    if (input.paw || input.pounce) usePaw(w, findPrompt(w));
    return;
  }

  if (cat.grab !== null) {
    if (moving || input.pounce) {
      cat.grab = null;
      events.push({ type: 'grabStop' });
    } else {
      cat.grab += DT / CAT.grabSeconds;
      if (cat.grab >= 1) {
        cat.grab = null;
        cat.carrying = true;
        events.push({ type: 'grabbed', at: copy(w.level.loot) });
        w.addNoise('twang', surfaceAt(grid, w.level.loot), w.level.loot, loudness('twang', 'gravel'));
      }
      cat.vel = { x: 0, y: 0 };
      return;
    }
  }

  if (moving) cat.heading = Math.atan2(input.y, input.x);

  if (input.pounce && cat.cooldown === 0) {
    const to = planPounce(grid, cat.pos, cat.heading);
    const length = dist(cat.pos, to);
    if (length > 0.4) {
      cat.pounce = { from: copy(cat.pos), to, t: 0, seconds: length / CAT.pounce.speed, overDog: false };
      cat.gait = 'still';
      events.push({ type: 'pounce', at: copy(cat.pos) });
      return;
    }
  }

  if (input.paw) usePaw(w, findPrompt(w));
  if (cat.hiddenIn || cat.grab !== null) return;

  const sprinting = moving && input.sprint;
  const top = !sprinting ? CAT.walk * Math.max(0.35, push) : cat.carrying ? CAT.carryingSprint : CAT.sprint;
  const wantX = moving ? (input.x / Math.hypot(input.x, input.y)) * top : 0;
  const wantY = moving ? (input.y / Math.hypot(input.x, input.y)) * top : 0;
  const gapX = wantX - cat.vel.x;
  const gapY = wantY - cat.vel.y;
  const gap = Math.hypot(gapX, gapY);
  const change = Math.min(1, (CAT.accel * DT) / Math.max(gap, 1e-6));
  cat.vel = { x: cat.vel.x + gapX * change, y: cat.vel.y + gapY * change };

  const next = pushOut(grid, { x: cat.pos.x + cat.vel.x * DT, y: cat.pos.y + cat.vel.y * DT }, CAT.radius, blocksWalking);
  const travelled = dist(cat.pos, next);
  cat.pos = next;
  // Walking into a wall shouldn't store up speed.
  // A correction at the rim of a prop can't launch a stationary cat.
  const scale = Math.min(1, (Math.hypot(cat.vel.x, cat.vel.y) * DT) / Math.max(travelled, 1e-8));
  cat.vel = { x: ((cat.pos.x - cat.prev.x) * scale) / DT, y: ((cat.pos.y - cat.prev.y) * scale) / DT };

  const speed = travelled / DT;
  cat.gait = speed < 0.3 ? 'still' : sprinting ? 'sprint' : 'walk';
  cat.idle = cat.gait === 'still' ? cat.idle + DT : 0;

  if (cat.gait === 'still') {
    cat.sinceStep = 0;
    return;
  }
  cat.sinceStep += travelled;
  const stride = CAT.stride[cat.gait];
  if (cat.sinceStep >= stride) {
    cat.sinceStep -= stride;
    makeNoise(w, cat.gait, cat.gait === 'sprint' && cat.carrying ? CARRY_SPRINT_DB : 0);
  }
}
