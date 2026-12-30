import { dist, TAU } from './geometry.ts';
import { barriersBetween, walkLine, type Grid } from './grid.ts';
import { SOUND } from './tuning.ts';
import type { Block, NoiseKind, Surface, Vec } from './types.ts';

/** A sound that is happening right now. */
export interface Noise {
  at: Vec;
  kind: NoiseKind;
  surface: Surface;
  /** Loudness at one metre. */
  db: number;
  secondsLeft: number;
}

/** Sound loses 6 dB every time the distance doubles. Closer than a metre counts as a metre. */
export function spreadLoss(metres: number): number {
  return 20 * Math.log10(Math.max(1, metres));
}

export function muffle(g: Grid, from: Vec, to: Vec): number {
  const { walls, fences } = barriersBetween(g, from, to);
  return Math.min(SOUND.maxMuffle, walls * SOUND.wallDb + fences * SOUND.fenceDb);
}

export function levelAt(g: Grid, noise: Pick<Noise, 'at' | 'db'>, listener: Vec): number {
  return noise.db - spreadLoss(dist(noise.at, listener)) - muffle(g, noise.at, listener);
}

/** Adds sounds the way air does: by energy, so two equal sounds are 3 dB louder than one. */
export function sumDb(levels: number[]): number {
  let energy = 0;
  for (const level of levels) energy += 10 ** (level / 10);
  return energy === 0 ? 0 : 10 * Math.log10(energy);
}

/** How far a noise carries before it drops under a threshold, with nothing in the way. Drawn as the ring. */
export function audibleRadius(db: number, threshold: number): number {
  return db < threshold ? 0 : 10 ** ((db - threshold) / 20);
}

/**
 * How far the same noise really carries in each direction, once buildings and fences have eaten some of it.
 * The rings on screen use this, so a ring that reaches a lamppost means the lamppost heard it.
 */
export function soundOutline(g: Grid, from: Vec, db: number, threshold: number, rays: number): number[] {
  const open = audibleRadius(db, threshold);
  if (open === 0) return new Array<number>(rays).fill(0);

  const reachAlong = (angle: number): number => {
    let previous: Block = 'open';
    let lost = 0;
    let faded: number | null = null;
    walkLine(g, from, Math.cos(angle), Math.sin(angle), open, (block, travelled) => {
      const before = audibleRadius(db - lost, threshold);
      if (before <= travelled) {
        faded = before; // It ran out somewhere in the last tile.
        return true;
      }
      if (block !== previous) {
        const cost = block === 'wall' ? SOUND.wallDb : block === 'fence' ? SOUND.fenceDb : 0;
        lost = Math.min(SOUND.maxMuffle, lost + cost);
        previous = block;
      }
      if (audibleRadius(db - lost, threshold) <= travelled) {
        faded = travelled; // This barrier stopped it dead.
        return true;
      }
      return false;
    });
    return faded ?? audibleRadius(db - lost, threshold);
  };
  return Array.from({ length: rays }, (_, i) => reachAlong((i / rays) * TAU));
}
