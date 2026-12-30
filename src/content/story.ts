import type { BossKind, RealmId } from '../sim/types.ts';

/** Who has the bubble. A boss with more than one head can give each of them a turn. */
export type Speaker = 'tuna' | 'boss' | 'head2' | 'head3';
/** One bubble: who, what, and whether they're shouting. Six words is a speech. */
export type Beat = [Speaker, string, 'loud'?];

export const REALM_NAMES: Record<RealmId, string> = { ruins: 'Naptos', garden: 'The Garden', below: 'Downstairs', forge: 'The Forge', above: 'Upstairs' };

export const BOSSES_SAY: Record<BossKind, { name: string; before: Beat[]; after: Beat[] }> = {
  terry: { name: 'Terry', before: [['boss', 'Is this the exit?'], ['tuna', 'Meow.'], ['boss', 'RUDE!', 'loud']], after: [['boss', 'Good fight!'], ['tuna', 'Meow.']] },
  maureen: { name: 'Maureen', before: [['boss', 'My HAIR!', 'loud'], ['tuna', 'Meow.'], ['boss', 'Look at me.']], after: [['boss', 'Nice helmet.'], ['tuna', 'Meow.']] },
  gravy: { name: 'Gravy', before: [['boss', 'INTRUDER!', 'loud'], ['head2', 'Kitty!'], ['head3', 'Nap?']], after: [['head2', 'Best day EVER!', 'loud'], ['head3', 'Nap?']] },
  colin: { name: 'Colin', before: [['boss', 'Seen my contact lens?'], ['tuna', '*crunch*'], ['boss', 'WHAT WAS THAT', 'loud']], after: [['boss', 'Aw. A cat.'], ['tuna', 'Meow.']] },
  duchess: { name: 'Duchess', before: [['boss', 'You. Again.'], ['tuna', 'Meow.'], ['boss', 'Do NOT touch the fur.', 'loud']], after: [] },
  bronton: { name: 'Bronton', before: [['boss', 'Shh. Reading.'], ['tuna', 'Meow.'], ['boss', 'NO CATS!', 'loud']], after: [['boss', 'Enough! Ow. My back.'], ['boss', '...I cannot move.']] },
};

/** What she says the second time. */
export const REMATCH: Beat[] = [['boss', 'Are you FOLLOWING me?', 'loud'], ['tuna', 'Meow.'], ['boss', 'Nobody follows me.']];

export const CHATS: Record<string, string[]> = {
  phyllis: ['Mind my soup bowl.', 'Bring back milk.'],
  sharon: ['Mind the gap.', 'No running.'],
  stavros: ['Left a bit.', 'Do NOT look at her.'],
  bolt: ['Beep.', 'Boop.'],
  doorman: ['Not on the list.', 'Still no.'],
};

/** The Chorus can't help itself, but it can be quick about it. */
export const REMARKS = {
  noFish: 'No fish. Tragic.',
  nap: ['Shh.', 'He is busy.', 'Heroic.'],
  wave: ['More of them!', 'Friends!', 'Some extras.'],
  vase: { 1: 'That was antique.', 5: 'That was his uncle.', 12: 'Not enemies, Tuna.', 25: 'Twenty-five vases.', 50: 'The museum called.', 80: 'He hates pottery.' } as Record<number, string>,
  last: 'One left. Shh.',
  freed: ['Mew!', 'Tiny. Loud.', 'It followed him.', 'Another one.', 'He denies everything.'],
  saved: 'Always on his feet.',
  stun: { terry: 'Wall. Now!', maureen: 'She is busy. Now!', gravy: 'A meeting. Now!', colin: 'Lost it. Now!', bronton: 'Sleepy. Now!', duchess: 'Grooming. Now!' } as Record<BossKind, string>,
};
