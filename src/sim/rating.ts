import type { NightLog } from './nightLog.ts';

export interface Rating {
  listeners: number;
  style: 'ghost' | 'showoff' | 'percussionist' | 'slippery' | 'boxed' | 'hurry' | 'stray';
}

/** Radio is measured in listeners. Quiet, quick and shameless all count, so there's more than one good way to play. */
export function rate(log: NightLog, secondsToAir: number): Rating {
  const early = Math.max(0, secondsToAir - log.seconds);
  const quiet = log.lampAlerts.length === 0 ? 80 : Math.max(0, 40 - log.lampAlerts.length * 12);
  const unseen = log.chases === 0 ? 40 : 0;
  const cheek = log.overDog * 30 + log.escapes * 20 + Math.min(4, log.knocked.length) * 12;
  const listeners = Math.round(40 + early * 1.4 + quiet + unseen + cheek);

  const style: Rating['style'] =
    log.overDog > 0 ? 'showoff'
    : log.knocked.length >= 3 ? 'percussionist'
    : log.lampAlerts.length <= 1 && log.chases === 0 ? 'ghost'
    : log.escapes > 0 ? 'slippery'
    : log.boxSeconds > 12 ? 'boxed'
    : log.seconds < 45 ? 'hurry'
    : 'stray';
  return { listeners, style };
}
