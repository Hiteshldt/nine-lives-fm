import type { Verse } from '../shared/verse.ts';
import { favourite, totalFelled, type Deeds } from '../sim/deeds.ts';
import type { OmenKind, RealmId } from '../sim/types.ts';

const OMENS: Record<OmenKind, string> = {
  crowd: 'More of them.',
  fog: 'Fog is coming.',
  grudges: 'They hit harder.',
  feast: 'Extra fish.',
  sunny: 'Learn faster.',
};

const TITLES: Record<RealmId, string> = { ruins: 'How he beat the bull', garden: 'How he met her eyes', below: 'How he walked past death', forge: 'How he found the lens', above: 'How he sat on a god' };
const count = (n: number, one: string, many: string): string => (n === 1 ? `one ${one}` : `${n} ${many}`);

/** The easier you found it, the worse the weather gets. Struggle, and the gods lose interest. */
export function omensFor(d: Deeds): OmenKind[] {
  const out: OmenKind[] = [];
  if (d.deaths >= 2) out.push('feast', 'sunny');
  else if (d.hitsTaken <= 8) out.push('crowd');
  else out.push(d.vases >= 8 ? 'grudges' : 'fog');
  if (out.length < 2 && d.napSeconds > 8) out.push('sunny');
  return out.slice(0, 2);
}

/** The worst thing he did, for the second line. */
function confession(d: Deeds): string {
  if (d.vases >= 8) return `He also broke ${count(d.vases, 'vase', 'vases')}. They had done nothing.`;
  if (d.napSeconds > 5) return `He slept through ${Math.round(d.napSeconds)} seconds of it.`;
  if (d.deaths > 0) return `He died ${d.deaths === 1 ? 'once' : d.deaths === 2 ? 'twice' : `${d.deaths} times`}. We do not mention it.`;
  if (d.specials > 5) return `He lost his temper ${d.specials} times. Magnificent.`;
  return 'He did not die once. He keeps bringing it up.';
}

/** Written by hand, for when there is no AI to ask. The facts come from the deeds, so it's still about what you did. */
export function writtenVerse(d: Deeds): Verse {
  const first = `He felled ${count(totalFelled(d), 'enemy', 'enemies')}, mostly with ${{ opener: 'a letter opener', herring: 'a fish', pan: 'a frying pan', yarn: 'some wool', fork: 'a toasting fork', bow: 'rubber bands', wand: 'a feather on a stick' }[favourite(d)]}.`;
  return { title: TITLES[d.realm], verse: `${first} ${confession(d)}`, omens: omensFor(d).map((kind) => ({ kind, line: OMENS[kind] })) };
}
