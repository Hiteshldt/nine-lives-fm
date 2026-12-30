import { DT, LAMP } from './tuning.ts';
import type { Cause, NoiseKind, PartId, PropKind, Surface } from './types.ts';
import type { World } from './world.ts';

/**
 * What happened tonight, in numbers and fixed words. This is all the bulletin writer ever sees.
 * Nothing a player types ends up in here, so there is nothing to smuggle into an AI prompt.
 */
export interface NightLog {
  night: number;
  part: PartId;
  outcome: 'playing' | 'home' | 'caught' | 'late';
  seconds: number;
  /** The loudest thing any working lamppost heard. */
  loudest: { kind: NoiseKind; surface: Surface; db: number; lamp: string } | null;
  lampAlerts: string[];
  knocked: PropKind[];
  /** Times a dog started chasing. */
  chases: number;
  /** Times a dog gave up after a chase. */
  escapes: number;
  /** Pounces that went clean over a dog. */
  overDog: number;
  boxSeconds: number;
  sprintSeconds: number;
  caughtBecause: Cause[];
}

export function newNightLog(night: number, part: PartId): NightLog {
  return {
    night, part, outcome: 'playing', seconds: 0, loudest: null, lampAlerts: [], knocked: [],
    chases: 0, escapes: 0, overDog: 0, boxSeconds: 0, sprintSeconds: 0, caughtBecause: [],
  };
}

export function recordStep(w: World): void {
  const { log, cat } = w;
  log.outcome = w.phase;
  log.seconds = w.time;
  if (cat.hiddenIn) log.boxSeconds += DT;
  if (cat.gait === 'sprint') log.sprintSeconds += DT;

  for (const lamp of w.lamps) {
    const heard = lamp.ear.heard;
    if (heard && heard.db >= LAMP.ear.threshold && heard.db > (log.loudest?.db ?? 0)) {
      log.loudest = { kind: heard.kind, surface: heard.surface, db: heard.db, lamp: lamp.id };
    }
  }

  for (const event of w.events) {
    if (event.type === 'lampAlert') log.lampAlerts.push(event.lamp);
    else if (event.type === 'crash') log.knocked.push(event.kind);
    else if (event.type === 'dogChase') log.chases += 1;
    else if (event.type === 'dogGaveUp' && event.afterChase) log.escapes += 1;
    else if (event.type === 'overDog') log.overDog += 1;
    else if (event.type === 'caught') log.caughtBecause = event.because;
  }
}
