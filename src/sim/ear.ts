import { clamp } from './geometry.ts';
import type { Grid } from './grid.ts';
import { levelAt, sumDb, type Noise } from './noise.ts';
import { DT, type EarTuning } from './tuning.ts';
import type { Heard, Vec } from './types.ts';

/**
 * Something that listens. Lampposts and dogs both use this.
 * A noise over the threshold fills `suspicion`; silence drains it. At 1 the listener is sure.
 */
export interface Ear {
  /** What a meter would show, in dB. Jumps up at once, falls slowly. */
  level: number;
  suspicion: number;
  heard: Heard | null;
}

export const newEar = (ambient: number): Ear => ({ level: ambient, suspicion: 0, heard: null });

/** Returns true on the step the listener becomes sure. */
export function listen(ear: Ear, tuning: EarTuning, g: Grid, at: Vec, noises: Noise[], ambient: number): boolean {
  let loudest: Heard | null = null;
  const levels = [ambient];
  for (const noise of noises) {
    const db = levelAt(g, noise, at);
    levels.push(db);
    if (!loudest || db > loudest.db) loudest = { kind: noise.kind, surface: noise.surface, db, at: noise.at };
  }
  const now = sumDb(levels);
  ear.level = Math.max(now, ear.level - tuning.release * DT);

  if (loudest && loudest.db >= tuning.threshold && (ear.suspicion === 0 || !ear.heard || loudest.db >= ear.heard.db - 6)) {
    ear.heard = { ...loudest, at: { ...loudest.at } };
  }

  if (ear.heard && ear.level >= tuning.threshold) {
    const gain = tuning.gain + (ear.level - tuning.threshold) * tuning.gainPerDb;
    const before = ear.suspicion;
    ear.suspicion = clamp(before + gain * DT, 0, 1);
    return before < 1 && ear.suspicion >= 1;
  }

  ear.suspicion = Math.max(0, ear.suspicion - tuning.decay * DT);
  if (ear.suspicion === 0) ear.heard = null;
  return false;
}
