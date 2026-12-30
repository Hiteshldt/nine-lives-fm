import { copy, dist } from './geometry.ts';
import { findPrompt, newCat, stepCat, type Cat, type Prompt } from './cat.ts';
import { newDog, receiveMessage, stepDog, type Dog } from './dog.ts';
import { gridFor, type Grid } from './grid.ts';
import { newLamp, stepLamps, type Lamp } from './lamps.ts';
import { newNightLog, recordStep, type NightLog } from './nightLog.ts';
import { audibleRadius, type Noise } from './noise.ts';
import { reachable } from './path.ts';
import { DT, LAMP, loudness, NOISE_SECONDS, PROP } from './tuning.ts';
import type { Heard, InputFrame, LevelDef, NoiseKind, PropKind, SimEvent, Surface, Vec } from './types.ts';

export interface Prop {
  id: string;
  kind: PropKind;
  at: Vec;
  state: 'up' | 'wobbling' | 'down';
  wobble: number;
}

/** A HUSHNET alert on its way from a lamppost to a dog. */
export interface Message {
  lamp: string;
  dog: string;
  heard: Heard;
  t: number;
}

export type Phase = 'playing' | 'caught' | 'late' | 'home';

export interface World {
  level: LevelDef;
  grid: Grid;
  phase: Phase;
  tick: number;
  time: number;
  /** Seconds until the show is due to start. */
  clock: number;
  cat: Cat;
  dogs: Dog[];
  lamps: Lamp[];
  props: Prop[];
  noises: Noise[];
  messages: Message[];
  /** The last thing HUSHNET reported, so a second lamppost doesn't report it again. */
  lastReport: { at: Vec; time: number } | null;
  prompt: Prompt | null;
  /** Everything that happened on the last step. Sound, captions, effects and the log all read from here. */
  events: SimEvent[];
  log: NightLog;
  /** Tiles a dog can get to. Fenced-off corners are not in here. */
  dogArea: Set<number>;
  random: () => number;
  addNoise: (kind: NoiseKind, surface: Surface, at: Vec, db: number) => void;
}

export interface WorldOptions {
  seed?: number;
  brokenLamps?: string[];
}

/** Small seeded random generator, so the same night with the same buttons always plays out the same way. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(level: LevelDef, options: WorldOptions = {}): World {
  const grid = gridFor(level);
  const broken = options.brokenLamps ?? [];
  const w: World = {
    level,
    grid,
    phase: 'playing',
    tick: 0,
    time: 0,
    clock: level.secondsToAir,
    cat: newCat(level.start),
    dogs: level.dogs.map((d) => newDog(d.id, d.name, d.route)),
    lamps: level.lamps.map((l) => newLamp(l.id, l.at, broken.includes(l.id))),
    props: level.props.map((p) => ({ ...p, at: copy(p.at), state: 'up', wobble: 0 })),
    noises: [],
    messages: [],
    lastReport: null,
    prompt: null,
    events: [],
    log: newNightLog(level.night, level.job.part),
    dogArea: reachable(grid, level.dogs[0]!.route[0]!.at),
    random: mulberry32(options.seed ?? 1),
    addNoise(kind, surface, at, db) {
      w.noises.push({ at: copy(at), kind, surface, db, secondsLeft: NOISE_SECONDS[kind] });
      w.events.push({ type: 'noise', heard: { kind, surface, db, at: copy(at) }, radius: audibleRadius(db, LAMP.ear.threshold) });
    },
  };
  return w;
}

function stepProps(w: World): void {
  for (const prop of w.props) {
    if (prop.state !== 'wobbling') continue;
    prop.wobble += DT / PROP.wobbleSeconds;
    if (prop.wobble < 1) continue;
    prop.state = 'down';
    w.grid.posts = w.grid.posts.filter((p) => p.prop !== prop.id);
    w.addNoise(prop.kind, 'stone', prop.at, loudness(prop.kind, 'stone'));
    w.events.push({ type: 'crash', prop: prop.id, kind: prop.kind, at: copy(prop.at) });
  }
}

function stepMessages(w: World): void {
  for (const message of w.messages) message.t += DT / LAMP.messageSeconds;
  for (const message of w.messages.filter((m) => m.t >= 1)) {
    receiveMessage(
      w,
      w.dogs.find((d) => d.id === message.dog)!,
      { why: 'lamp', lamp: message.lamp, heard: message.heard },
    );
  }
  w.messages = w.messages.filter((m) => m.t < 1);
}

const nearestDog = (w: World, at: Vec): Dog => w.dogs.reduce((a, b) => (dist(a.pos, at) <= dist(b.pos, at) ? a : b));

/** Moves the whole night on by one sixtieth of a second. */
export function step(w: World, input: InputFrame): void {
  w.events.length = 0;
  if (w.phase !== 'playing') return;
  w.tick += 1;
  w.time += DT;
  w.clock = Math.max(0, w.clock - DT);

  stepCat(w, input);
  stepProps(w);

  for (const lamp of stepLamps(w.lamps, w.grid, w.noises, w.time, w.tick, w.events)) {
    const heard = lamp.ear.heard!;
    const last = w.lastReport;
    if (last && w.time - last.time < LAMP.sameNoise.seconds && dist(last.at, heard.at) < LAMP.sameNoise.metres) continue;
    w.lastReport = { at: heard.at, time: w.time };
    const dog = nearestDog(w, heard.at);
    w.messages.push({ lamp: lamp.id, dog: dog.id, heard, t: 0 });
    w.events.push({ type: 'lampAlert', lamp: lamp.id, heard, dog: dog.id });
  }
  stepMessages(w);
  for (const dog of w.dogs) if (w.phase === 'playing') stepDog(w, dog);

  for (const noise of w.noises) noise.secondsLeft -= DT;
  w.noises = w.noises.filter((n) => n.secondsLeft > 0);
  w.prompt = findPrompt(w);

  if (w.phase === 'playing') {
    const { home } = w.level;
    const { pos, carrying, pounce } = w.cat;
    if (carrying && !pounce && pos.x > home.x && pos.x < home.x + home.w && pos.y > home.y && pos.y < home.y + home.h) {
      w.phase = 'home';
      w.events.push({ type: 'home' });
    } else if (w.clock === 0) {
      w.phase = 'late';
      w.events.push({ type: 'late' });
    }
  }
  recordStep(w);
}
