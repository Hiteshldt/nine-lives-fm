import type { Shot, Zone } from '../sim/combat.ts';
import type { Hero } from '../sim/hero.ts';
import { dist } from '../sim/geometry.ts';
import type { InputFrame, Vec } from '../sim/types.ts';
import { shutArena, type Foe, type World } from '../sim/world.ts';

// How the host tells everyone else what's going on. Short names, because it's said twenty times a second.

type N = number;
/** Everything that changes, as one guest sees it. */
export interface Snap {
  /** The host's step, and the last of this guest's button presses it has dealt with. */
  n: N;
  ack: N;
  me: Hero;
  /** The others: id, x, y, heading, health, most health, hurt, safe, spin, nap, down, up, gone, vx, vy, weapon, swing, dash. */
  h: [N, N, N, N, N, N, N, N, N, N, N, N, N, N, N, string, [N, N, N] | 0, N | null][];
  f: [N, string, N, N, N, N, N, N, N, N, string, N, N, N, string][];
  s: [N, string, N, N, N, N, N, N, N, N, N][];
  z: [N, string, string, N, N, N, N, N, N, N, N, N, N, N][];
  p: [N, N][];
  /** Gates open, chests open, cages open, sardines still hidden, by number. */
  g: N[];
  c: N[];
  k: N[];
  t: N[];
  /** Vases still standing, one letter for every five. */
  v: string;
  a: 0 | 1;
  w: [N, N][];
  post: N;
  phase: World['phase'];
  time: N;
  boss: [0 | 1, N];
  friend: [N, N, N, N, N] | 0;
  goal: [N, N];
}

const near = (v: number): number => Math.round(v * 100) / 100;
/** How far away something can be and still be worth mentioning, in tiles. */
const EARSHOT = 25;
const THROWN = ['yarn', 'quill', 'magic'];

const bits = (list: boolean[]): string => { let out = ''; for (let i = 0; i < list.length; i += 5) out += [0, 1, 2, 3, 4].reduce((n, k) => n + (list[i + k] ? 2 ** k : 0), 0).toString(32); return out; };
const bit = (text: string, i: number): boolean => ((parseInt(text[Math.floor(i / 5)] ?? '0', 32) >> (i % 5)) & 1) === 1;
const which = <T>(list: readonly T[], is: (thing: T) => boolean): number[] => list.flatMap((thing, i) => (is(thing) ? [i] : []));

export function pack(w: World, to: number, ack: number, goal: Vec): Snap {
  const me = w.heroes[to]!;
  const heard = (at: Vec): boolean => dist(at, me.at) < EARSHOT;
  return {
    n: w.tick, ack, me: { ...me, at: { x: me.at.x, y: me.at.y } },
    h: w.heroes.filter((h) => h !== me).map((h) => [h.id, near(h.at.x), near(h.at.y), near(h.heading), Math.round(h.hp), h.maxHp, near(h.hurt), near(h.safe), near(h.spin), h.napping ? 1 : 0, h.down ? 1 : 0, near(h.up), h.gone ? 1 : 0, near(h.vel.x), near(h.vel.y), h.weapon, h.swing ? [h.swing.stage, near(h.swing.t), near(h.swing.angle)] : 0, h.dash ? near(h.dash.angle) : null]),
    f: w.foes.filter((f) => f.room === 99 || (f.hp > 0 && heard(f.at))).map((f) => [f.id, f.kind, f.room, near(f.at.x), near(f.at.y), near(f.heading), Math.ceil(f.hp), f.maxHp, near(f.r), near(f.z), f.mode, near(f.t), near(f.hurt), (f.elite ? 1 : 0) + (f.champion ? 2 : 0) + (f.awake ? 4 : 0) + (f.phase ? 8 : 0), f.plan]),
    // His own arrows are already in the air on his screen.
    s: w.shots.filter((s) => heard(s.at) && !(s.mine && s.owner === to && THROWN.includes(s.look))).map((s) => [s.id, s.look, near(s.at.x), near(s.at.y), near(s.angle), near(s.speed), near(s.r), s.mine ? 1 : 0, near(s.left), s.returning ? 1 : 0, s.owner]),
    z: w.zones.filter((z) => heard(z.at)).map((z) => [z.id, z.look, z.shape, near(z.at.x), near(z.at.y), near(z.angle), near(z.r), near(z.width), near(z.warn), near(z.warnFor), near(z.live), near(z.liveFor), z.mine ? 1 : 0, z.owner]),
    p: w.pickups.filter((p) => heard(p.at)).map((p) => [near(p.at.x), near(p.at.y)]),
    g: which(w.gates, (g) => g.open), c: which(w.chests, (c) => c.open), k: which(w.cages, (c) => !c.solid.on), t: which(w.realm.treats, (t) => w.treats.includes(t)), v: bits(w.vases.map((v) => v.solid.on)), a: w.arenaGate.some((s) => s.on) ? 1 : 0,
    w: [...w.waiting], post: w.realm.posts.indexOf(w.lastPost), phase: w.phase, time: near(w.time), boss: [w.bossDown ? 1 : 0, near(w.sinceBoss)],
    friend: w.friend ? [near(w.friend.at.x), near(w.friend.at.y), near(w.friend.heading), w.friend.moving ? 1 : 0, near(w.friend.clash)] : 0, goal: [near(goal.x), near(goal.y)],
  };
}

/** Where the host last said something was. The guest's picture slides towards it. */
export type Aims = Map<object, Vec>;

/** Brings a guest's copy of the world up to date. His own cat is left for whoever called this. */
export function unpack(w: World, s: Snap, aims: Aims): void {
  for (const [id, x, y, heading, hp, maxHp, hurt, safe, spin, napping, down, up, gone, vx, vy, weapon, swing, dash] of s.h) {
    const h = w.heroes[id]!;
    if (!aims.has(h) || dist(h.at, { x, y }) > 3) Object.assign(h, { at: { x, y }, prev: { x, y } });
    aims.set(h, { x, y });
    Object.assign(h, { heading, hp, maxHp, hurt, safe, spin, napping: napping === 1, down: down === 1, up, gone: gone === 1, vel: { x: vx, y: vy }, weapon, swing: swing ? { stage: swing[0], t: swing[1], angle: swing[2], landed: false } : null, dash: dash === null ? null : { angle: dash, left: 0.1 } });
  }
  const known = new Map(w.foes.map((f) => [f.id, f]));
  w.foes = s.f.map(([id, kind, room, x, y, heading, hp, maxHp, r, z, mode, t, hurt, flags, plan]) => {
    const f = known.get(id) ?? ({ id, at: { x, y }, prev: { x, y }, vel: { x: 0, y: 0 }, home: { x, y }, cool: 0, age: id, landed: false, side: 1, turn: 0, count: 0, target: { x, y }, prey: 0 } as Partial<Foe> as Foe);
    if (dist(f.at, { x, y }) > 3) Object.assign(f, { at: { x, y }, prev: { x, y } });
    aims.set(f, { x, y });
    return Object.assign(f, { kind, room, heading, hp, maxHp, r, z, mode, t, hurt, plan, elite: (flags & 1) > 0, champion: (flags & 2) > 0, awake: (flags & 4) > 0, phase: flags & 8 ? 1 : 0 });
  });
  const flying = new Map(w.shots.map((q) => [q.id, q]));
  w.shots = [
    ...w.shots.filter((q) => q.id < 0),
    ...s.s.map(([id, look, x, y, angle, speed, r, mine, left, returning, owner]): Shot => ({ id, look: look as Shot['look'], at: { x, y }, prev: flying.get(id)?.at ?? { x, y }, angle, speed, r, damage: 0, mine: mine === 1, left, hit: new Set(), rage: 0, returning: returning === 1, pierce: false, owner, by: '' })),
  ];
  w.zones = s.z.map(([id, look, shape, x, y, angle, r, width, warn, warnFor, live, liveFor, mine, owner]): Zone => ({ id, look: look as Zone['look'], shape: shape as Zone['shape'], at: { x, y }, angle, r, width, warn, warnFor, live, liveFor, damage: 0, mine: mine === 1, both: false, spent: new Set(), hit: new Set(), owner, by: '' }));
  w.pickups = s.p.map(([x, y]) => ({ at: { x, y }, age: 0 }));
  for (const i of s.g) { const g = w.gates[i]!; if (!g.open) { g.open = true; for (const q of g.solids) q.on = false; } }
  for (const i of s.c) w.chests[i]!.open = true;
  for (const i of s.k) w.cages[i]!.solid.on = false;
  w.treats = w.realm.treats.filter((_, i) => s.t.includes(i));
  w.vases.forEach((v, i) => { v.solid.on = bit(s.v, i); });
  if ((s.a === 1) !== w.arenaGate.length > 0) shutArena(w, s.a === 1);
  w.waiting = new Map(s.w);
  w.lastPost = w.realm.posts[s.post] ?? w.realm.start;
  Object.assign(w, { phase: s.phase, time: s.time, bossDown: s.boss[0] === 1, sinceBoss: s.boss[1], goal: { x: s.goal[0], y: s.goal[1] } });
  if (s.friend) {
    const [x, y, heading, moving, clash] = s.friend;
    w.friend ??= { at: { x, y }, prev: { x, y }, heading, moving: false, cool: 0, clash: 0 };
    aims.set(w.friend, { x, y });
    Object.assign(w.friend, { heading, moving: moving === 1, clash });
  }
}

/** One step's worth of buttons: number, x, y, aim, and which ones are down. */
export type Press = [N, N, N, N | null, N];
const BUTTONS = ['attack', 'power', 'dash', 'use', 'eat', 'swap'] as const;

export const packInput = (n: number, f: InputFrame): Press => [n, near(f.x), near(f.y), f.aim === null ? null : Math.round(f.aim * 1000) / 1000, BUTTONS.reduce((sum, b, i) => sum + (f[b] ? 2 ** i : 0), 0)];

/** Reads somebody else's buttons. They came over the internet, so nothing about them is taken on trust. */
export function readPress(raw: unknown): { n: number; frame: InputFrame } | null {
  if (!Array.isArray(raw) || raw.length !== 5) return null;
  const [n, x, y, aim, down] = raw as unknown[];
  const fine = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!fine(n) || !fine(x) || !fine(y) || !fine(down) || !(aim === null || fine(aim))) return null;
  const limit = (v: number): number => Math.max(-1, Math.min(1, v));
  return { n, frame: { x: limit(x), y: limit(y), aim, ...(Object.fromEntries(BUTTONS.map((b, i) => [b, ((down >> i) & 1) === 1])) as Record<(typeof BUTTONS)[number], boolean>) } };
}
