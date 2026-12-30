import { FOOT } from '../../src/shared/spriteSize.ts';
import { Ink } from './ink.ts';

const K = '#1a1230';

/** Reads the future in soup. It is usually soup. */
function phyllis(i: number): Ink {
  const p = new Ink(FOOT['phyllis']!.w, FOOT['phyllis']!.h);
  const g = 44, c = 18, y = g - 18 + i;
  p.shape('#8c5fae', [c - 8, y - 4], [c + 7, y - 4], [c + 11, g], [c - 12, g]).shape('#6a4488', [c + 2, y - 4], [c + 7, y - 4], [c + 11, g], [c + 3, g]).rect(c - 12, g - 3, 23, 2, '#f0bb45');
  p.oval(c, y - 11, 7, 7, '#e8b48e').oval(c - 1, y - 12, 6, 6, '#f6caa4');
  p.shape('#e6e2f0', [c - 9, y - 6], [c - 9, y - 16], [c - 3, y - 21], [c + 4, y - 21], [c + 9, y - 14], [c + 8, y - 10], [c + 4, y - 15], [c - 4, y - 15], [c - 5, y - 4]).oval(c - 4, y - 22, 5, 4, '#cfc8e0').rect(c - 7, y - 17, 14, 2, '#7fae52');
  p.rect(c, y - 12, 2, 2, K).rect(c + 5, y - 12, 2, 2, K).rect(c + 1, y - 7, 4, 1, '#a8505a').set(c - 2, y - 9, '#e88a7a');
  p.curve('#8c5fae', 3, [c + 6, y - 2], [c + 12, y], [c + 13, y + 2], [c + 13, y + 4]).oval(c + 13, y + 4, 2, 2, '#f6caa4').line(c + 13, y + 5, c + 15, y - 12, '#b8863c').oval(c + 15, y - 14, 3, 2.4, '#d9a44c');
  return p.outline(K) as Ink;
}

/** Ferrywoman of the dead. Exact change only. */
function sharon(i: number): Ink {
  const p = new Ink(FOOT['sharon']!.w, FOOT['sharon']!.h);
  const g = 56, c = 20, y = g - 24 + i;
  p.line(c + 15, 4 + i, c + 15, g, '#a5733a').line(c + 16, 4 + i, c + 16, g, '#7a5230').shape('#c08c4e', [c + 12, 3 + i], [c + 19, 3 + i], [c + 19, 14 + i], [c + 16, 18 + i], [c + 12, 14 + i]);
  p.shape('#3c4a6e', [c - 9, y - 8], [c + 9, y - 8], [c + 13, g], [c - 14, g]).shape('#2a3454', [c + 3, y - 8], [c + 9, y - 8], [c + 13, g], [c + 4, g]).shape('#5a6c98', [c - 8, y - 7], [c - 2, y - 7], [c - 6, g - 1], [c - 13, g - 1]);
  p.oval(c, y - 14, 11, 11, '#2a3454').oval(c - 1, y - 15, 10, 10, '#4a5a86').oval(c + 2, y - 12, 7, 7, '#141a30').oval(c + 2, y - 11, 5.6, 5.6, '#a8d8c0');
  p.rect(c, y - 13, 2, 3, K).rect(c + 5, y - 13, 2, 3, K).rect(c - 1, y - 15, 9, 1, '#e8c33a').rect(c + 2, y - 8, 4, 1, '#3c6a5a');
  p.curve('#4a5a86', 3, [c + 7, y - 4], [c + 13, y - 2], [c + 14, y], [c + 15, y + 1]).oval(c + 15, y + 1, 2.4, 2.4, '#a8d8c0');
  p.rect(c - 11, y - 1, 10, 13, '#a5733a').rect(c - 10, y, 8, 11, '#fff3d4').rect(c - 9, y + 2, 6, 1, '#7a6a8a').rect(c - 9, y + 4, 5, 1, '#7a6a8a').rect(c - 9, y + 6, 6, 1, '#7a6a8a').rect(c - 9, y + 8, 3, 1, '#c5473f').rect(c - 8, y - 2, 4, 2, '#d5d7ea');
  return p.outline(K) as Ink;
}

/** You're not on the list. Nobody is on the list. */
function doorman(i: number): Ink {
  const p = new Ink(FOOT['doorman']!.w, FOOT['doorman']!.h);
  const g = 52, c = 28, y = g - 22 + i;
  for (const s of [-1, 1]) p.shape(s < 0 ? '#ffffff' : '#d3dcf8', [c + s * 6, y - 4], [c + s * 17, y - 18], [c + s * 25, y - 14], [c + s * 23, y + 2], [c + s * 16, y + 9], [c + s * 7, y + 7]).line(c + s * 12, y - 6, c + s * 20, y - 2, '#aebbe8').line(c + s * 11, y, c + s * 17, y + 4, '#aebbe8');
  p.shape('#2c2a48', [c - 11, y - 8], [c + 11, y - 8], [c + 8, y + 12], [c - 8, y + 12]).shape('#1e1c36', [c + 3, y - 8], [c + 11, y - 8], [c + 8, y + 12], [c + 3, y + 12]).shape('#ffffff', [c - 3, y - 8], [c + 4, y - 8], [c, y + 2]).rect(c, y - 7, 1, 7, '#c5303f');
  p.rect(c - 7, y + 12, 6, 9, '#1e1c36').rect(c + 1, y + 12, 6, 9, '#2c2a48').rect(c - 8, g - 2, 8, 3, K).rect(c + 1, g - 2, 8, 3, K);
  p.oval(c, y - 16, 8, 8, '#a86a4a').oval(c - 1, y - 17, 7, 7, '#c4845c').rect(c - 6, y - 19, 14, 4, K).set(c - 4, y - 18, '#8fb0ff').set(c + 4, y - 18, '#8fb0ff').rect(c - 1, y - 11, 5, 1, '#6e3a30');
  p.oval(c, y - 28, 9, 2.4, '#ffe07a').oval(c, y - 28, 6, 1, '#00000000');
  p.oval(c - 11, y + 1, 4, 5, '#2c2a48').oval(c + 11, y + 1, 4, 5, '#1e1c36').rect(c - 9, y + 1, 19, 4, '#2c2a48').oval(c - 5, y + 3, 3, 2, '#c4845c').oval(c + 6, y + 3, 3, 2, '#a86a4a');
  return p.outline(K) as Ink;
}

export function peopleFrames(): Record<string, Ink> {
  const out: Record<string, Ink> = {};
  for (const [name, draw] of Object.entries({ phyllis, sharon, doorman })) for (let i = 0; i < 2; i++) out[`${name}_${i}`] = draw(i);
  return out;
}
