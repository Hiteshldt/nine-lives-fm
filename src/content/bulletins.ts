import type { Bulletin } from '../shared/bulletin.ts';
import type { NightLog } from '../sim/nightLog.ts';
import type { PropKind } from '../sim/types.ts';
import { noiseName } from './copy.ts';

const LOST: Record<PropKind, string> = {
  gnome: 'A garden gnome also died. He was not well liked.',
  pot: 'A flowerpot is also in pieces. The geranium is described as stable.',
  bottles: 'Several bottles of milk were also lost, and nobody at this station is going to discuss it.',
};

/**
 * Written by hand, for when there is no AI to ask. The facts come from the night log, so it's still about what you did.
 * Tuna, the host, is the thief. He would like you to think otherwise.
 */
export function writtenBulletin(log: NightLog): Bulletin {
  const { loudest } = log;
  const alerted = log.lampAlerts[0] ?? loudest?.lamp ?? 'L2';
  const lines = [
    'Good evening, Much Hushing. This is Nine Lives FM, live from a boat in a car park.',
    'An aerial has gone missing from Volta and Sons. Witnesses describe the thief as quick, quiet and unusually handsome.',
    loudest
      ? `Lamppost ${loudest.lamp} recorded ${noiseName(loudest)} at ${Math.round(loudest.db)} decibels.`
      : 'Not one lamppost heard a thing.',
    log.knocked[0] ? LOST[log.knocked[0]] : log.chases > 0 ? 'A dog named Gravy gave chase, and has asked us not to say how it ended.' : 'The night warden, a dog named Gravy, says it was the wind.',
    'Police are looking for a cat. This presenter is not a cat.',
  ];
  return {
    headline: log.knocked.includes('gnome') ? 'Aerial stolen, gnome dead' : 'Aerial stolen, police baffled',
    script: lines.join(' '),
    changes: [{ kind: 'broken_sensor', target: alerted, line: `Lamppost ${alerted} is out of order tomorrow. The council says it needs some time alone.` }],
  };
}
