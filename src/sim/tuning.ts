import type { NoiseKind, PropKind, Surface } from './types.ts';

// Every balance number lives here, so a balance pass means editing one file.

export const DT = 1 / 60;

export const CAT = {
  radius: 0.3,
  walk: 3.1,
  sprint: 6.2,
  /** Tiles per second gained each second. High, so the cat feels eager rather than floaty. */
  accel: 46,
  /** Sprinting with the aerial is a little slower than Gravy, so getting home takes fences rather than legs. */
  carryingSprint: 5.1,
  stride: { walk: 0.95, sprint: 1.35 },
  pounce: { range: 2.7, stretch: 1.1, speed: 9.2, cooldown: 0.22 },
  reach: { loot: 1.35, box: 1.07, prop: 1.15 },
  grabSeconds: 1.1,
};

/**
 * Loudness at one metre, in decibels. A lamppost needs LAMP.threshold to notice, and sound loses
 * 6 dB each time the distance doubles, so each number is really "how far away can a lamp hear this".
 */
const STEP_DB: Record<'walk' | 'sprint' | 'land', Record<Surface, number>> = {
  //        grass     soil      stone     tarmac    cobble    planks    gravel    leaves
  walk: { grass: 30, soil: 32, stone: 38, tarmac: 38, cobble: 40, planks: 43, gravel: 48, leaves: 52 },
  sprint: { grass: 51, soil: 51, stone: 57, tarmac: 57, cobble: 58, planks: 59, gravel: 62, leaves: 62 },
  land: { grass: 47, soil: 47, stone: 52, tarmac: 52, cobble: 53, planks: 55, gravel: 57, leaves: 56 },
};

const THING_DB: Record<PropKind | 'twang', number> = { pot: 70, gnome: 70, bottles: 73, twang: 80 };

export function loudness(kind: NoiseKind, surface: Surface): number {
  return kind === 'walk' || kind === 'sprint' || kind === 'land' ? STEP_DB[kind][surface] : THING_DB[kind];
}

/** Dragging an aerial at speed is not subtle. */
export const CARRY_SPRINT_DB = 3;

/** How long each noise lasts, in seconds. */
export const NOISE_SECONDS: Record<NoiseKind, number> = {
  walk: 0.1,
  sprint: 0.12,
  land: 0.16,
  twang: 0.8,
  pot: 0.9,
  gnome: 0.9,
  bottles: 1.1,
};

export const SOUND = {
  ambient: 30,
  /** Lost each time a sound has to get past a building, or a fence. */
  wallDb: 10,
  fenceDb: 3,
  maxMuffle: 24,
};

export interface EarTuning {
  threshold: number;
  /** Suspicion gained per second just over the threshold, plus more for each decibel above it. */
  gain: number;
  gainPerDb: number;
  decay: number;
  /** How fast the meter falls after a peak, in dB per second. */
  release: number;
}

export const LAMP = {
  ear: { threshold: 42, gain: 0.95, gainPerDb: 0.13, decay: 0.55, release: 45 } satisfies EarTuning,
  lightRadius: 4.4,
  alertSeconds: 3.2,
  /** Two lampposts hearing the same thing send one message, not two. */
  sameNoise: { seconds: 1.6, metres: 3 },
  /** Time for the message to reach the dog. */
  messageSeconds: 0.7,
  historyHz: 12,
  historyLength: 72,
};

export const DOG = {
  radius: 0.36,
  ear: { threshold: 40, gain: 1.3, gainPerDb: 0.16, decay: 0.8, release: 45 } satisfies EarTuning,
  speed: { patrol: 2.3, search: 2.7, investigate: 3.9, chase: 5.6 },
  accel: 16,
  turn: { calm: 4.2, chase: 10 },
  view: { range: 6.6, half: 0.56 },
  chaseView: { range: 9.5, half: 1.0 },
  /** He notices anything this close, whichever way he's facing. */
  nose: 1.15,
  catchRange: 0.78,
  /** The bark before he runs. This is the player's head start. */
  startle: 0.42,
  /** Seconds he can still guess where you went after losing sight of you. */
  hunch: 0.45,
  sniffSeconds: 1.15,
  /** Further than this and he'd rather go and guard the thing you're after. */
  tooFar: 18,
  guardSeconds: 11,
};

export const PROP = { wobbleSeconds: 1.5 };
