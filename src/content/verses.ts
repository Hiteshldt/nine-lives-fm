import type { Verse } from '../shared/verse.ts';
import { favourite, totalFelled, type Deeds } from '../sim/deeds.ts';
import type { OmenKind, RealmId } from '../sim/types.ts';
import { WEAPON_TEXT } from './gear.ts';

const OMENS: Record<OmenKind, string> = {
  crowd: 'Word has got round. There will be more of them.',
  fog: 'A fog is coming. He can see in the dark. You cannot.',
  grudges: 'They have heard about you, and they will hit harder.',
  feast: 'The fish are running. More sardines ahead.',
  sunny: 'The Muse is pleased. He will learn faster.',
};

const TITLES: Record<RealmId, string> = { ruins: 'How he beat the bull', below: 'How he walked past death', above: 'How he sat on a god' };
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

/**
 * Written by hand, for when there is no AI to ask. The facts come from the deeds, so it's still about what you did.
 */
export function writtenVerse(d: Deeds): Verse {
  const lines = [`He felled ${count(totalFelled(d), 'enemy', 'enemies')}, mostly with ${WEAPON_TEXT[favourite(d)].name.replace(/^(The|A) /, (w) => w.toLowerCase())}.`];
  if (d.deaths === 0) lines.push('He did not die once, and he has mentioned it several times.');
  else lines.push(`He died ${d.deaths === 1 ? 'once' : d.deaths === 2 ? 'twice' : `${d.deaths} times`}, most recently to ${d.lastKiller ?? 'something'}. He would like that left out.`);
  if (d.vases === 0) lines.push('He broke no vases. The Chorus is as surprised as you are.');
  else lines.push(`He broke ${count(d.vases, 'vase', 'vases')}. None of them had done anything.`);
  if (d.napSeconds > 5) lines.push(`He slept for ${Math.round(d.napSeconds)} seconds in the middle of it, and nobody dared to say a word.`);
  else if (d.sardines > 2) lines.push(`He ate ${d.sardines} sardines, in battle, with eye contact.`);
  else if (d.specials > 5) lines.push(`He lost his temper ${d.specials} times, magnificently.`);
  return { title: TITLES[d.realm], verse: lines.join(' '), omens: omensFor(d).map((kind) => ({ kind, line: OMENS[kind] })) };
}
