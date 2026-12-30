import type { BossKind, RealmId } from '../sim/types.ts';

export type Speaker = 'chorus' | 'tuna' | 'phyllis' | 'sharon' | 'doorman' | 'terry' | 'gravy' | 'bronton';
/** Who is talking, what they say, and a different name for the plate if they want one. */
export type Line = [Speaker, string, string?];

export const NAMES: Record<Speaker, string> = { chorus: 'The Chorus', tuna: 'Tuna', phyllis: 'Phyllis, Oracle', sharon: 'Sharon, Ferrywoman', doorman: 'Doorman', terry: 'Terry, Minotaur', gravy: 'Gravy', bronton: 'Bronton, God of Thunder' };

export const REALM_NAMES: Record<RealmId, { name: string; line: string }> = {
  ruins: { name: 'The Ruins of Naptos', line: 'Founded by a cat. Never tidied.' },
  below: { name: 'Downstairs', line: 'The underworld. Mind your head. Mind all of theirs.' },
  above: { name: 'Upstairs', line: 'Home of the gods. Shoes off.' },
};

export const PROLOGUE: Line[] = [
  ['chorus', 'Sing, O Muse, of the rage of Tuna, temple cat of Naptos.'],
  ['chorus', 'For nine years he slept in the same sunbeam. It was a good sunbeam. It had a dent in it, his shape.'],
  ['chorus', 'This morning it was gone.'],
  ['tuna', 'Meow.'],
  ['chorus', 'He asks who has taken it.'],
  ['phyllis', 'The gods, dear. Big hand. Came down and lifted it right off the altar. I would have said something, but I had soup on.'],
  ['tuna', 'Meow.'],
  ['chorus', 'He swears to climb the mountain of the gods, and to lay waste to heaven.'],
  ['tuna', 'Mrow?'],
  ['chorus', 'He also asks if there is any fish.'],
  ['phyllis', 'Take three sardines. Take the letter opener. And that is my good soup bowl on your head, so mind it.'],
];

export const ARRIVALS: Partial<Record<RealmId, Line[]>> = {
  below: [
    ['chorus', 'And so he came to the underworld, known to its residents as Downstairs.'],
    ['sharon', 'Living or deceased?'],
    ['tuna', 'Meow.'],
    ['chorus', 'He holds up nine claws. Then he thinks about it, and folds some of them down.'],
    ['sharon', 'Partly deceased. That is a different form.'],
    ['sharon', 'Lift to the top floor is at the far end, behind Gravy. Three heads, one vest. Do not run. He loves it when they run.'],
  ],
  above: [
    ['chorus', 'The lift doors opened on the mountain of the gods. There was music. It was the lift.'],
    ['doorman', 'Name?'],
    ['tuna', 'Meow.'],
    ['doorman', 'You are not on the list.'],
    ['chorus', 'Nobody is on the list. The list is a drawing of a duck.'],
    ['doorman', 'Look. He is in the far room. He has been up all night reading and he is in a mood. I was never here.'],
  ],
};

export const CHATS: Record<string, Line[][]> = {
  phyllis: [
    [['phyllis', 'I looked into the soup for you. I saw a great journey, a terrible beast, and a carrot.'], ['phyllis', 'The carrot is just a carrot.']],
    [['phyllis', 'Scratch that post before you go. It heals you, it fills your tin, and it has always annoyed the priests.']],
    [['phyllis', 'If you stop for a bit he nods off, you know. Does him the world of good.'], ['tuna', 'Meow.'], ['chorus', 'He says he was resting his eyes.']],
  ],
  sharon: [
    [['sharon', 'Queue starts there.'], ['chorus', 'The queue is four thousand years long. It does not move. It has a rope.']],
    [['sharon', 'The ghosts disappear if you get close. Hit them when they come back. They always come back. That is the whole idea of them.']],
  ],
  doorman: [
    [['doorman', 'Still not on the list.']],
    [['doorman', 'Mind the babies. They look sweet. They have been doing this for nine hundred years and they do not miss.']],
  ],
};

export const BOSS_SCENES: Record<BossKind, { title: string; before: Line[]; after: Line[] }> = {
  terry: {
    title: 'The Minotaur. Terry.',
    before: [
      ['terry', 'HALT! None may leave the labyrinth of...'],
      ['terry', 'Sorry. Is this the labyrinth? I have been going round this circle since Tuesday.'],
      ['chorus', 'It is a theatre. He is standing in the middle of it.'],
      ['terry', 'Right. Well. My cousin works up the mountain and he says no cats. So.'],
      ['tuna', 'Meow.'],
      ['chorus', 'He says the bull will be remembered. Briefly.'],
    ],
    after: [
      ['terry', 'Good fight. Really good fight. Which way is out?'],
      ['chorus', 'Tuna points at the exit. He is pointing with a weapon, but it still counts.'],
      ['terry', 'Those stairs go down, by the way. You want to go up, you have to go down first. It is a story thing.'],
    ],
  },
  gravy: {
    title: 'Guardian of the Gate. All three of him.',
    before: [
      ['gravy', 'INTRUDER. STOP THERE.'],
      ['gravy', 'Is it a cat? It is a CAT. Can we keep it?', 'Also Gravy'],
      ['gravy', 'I said we should close early. Did I not say that?', 'Kevin'],
      ['gravy', 'WE ARE ONE DOG.'],
      ['gravy', 'We are one dog with a scheduling problem.', 'Kevin'],
      ['tuna', 'Meow.'],
      ['chorus', 'He says he will take them in any order.'],
    ],
    after: [
      ['gravy', 'Best day. Best day EVER.', 'Also Gravy'],
      ['gravy', 'We shall tell people you were much larger.'],
      ['gravy', 'Lift is behind us. Goes straight up. Nobody ever asks.', 'Kevin'],
    ],
  },
  bronton: {
    title: 'God of Thunder. Up past his bedtime.',
    before: [
      ['bronton', 'WHO DARES... hang on. Glasses.'],
      ['bronton', 'A cat. I was told there would be no cats.'],
      ['chorus', 'And there on the bedside table, with a lampshade on it, was the sunbeam.'],
      ['bronton', 'It is an excellent reading light. I am on chapter forty. I am NOT giving it back in chapter forty.'],
      ['tuna', 'Meow.'],
      ['chorus', 'Some things the Chorus would rather not translate.'],
    ],
    after: [
      ['bronton', 'Enough. Enough! I am four thousand years old and I have pulled something.'],
      ['chorus', 'The god sat down on the edge of his bed. And then Tuna did the most terrible thing a cat can do.'],
      ['chorus', 'He climbed onto the lap of the god. He turned round twice. He went to sleep.'],
      ['bronton', '...I cannot move.'],
      ['chorus', 'Nobody may move a sleeping cat. That law is older than the gods. It may be the only one.'],
      ['bronton', 'My leg has gone. Somebody take that lamp back to his temple so he will follow it. Quietly. QUIETLY.'],
    ],
  },
};

export const EPILOGUE: Line[] = [
  ['chorus', 'And so the sunbeam came home to Naptos. So did Tuna, eleven days later, when he woke up.'],
  ['phyllis', 'There you are. I kept your soup bowl. Oh. You have still got it.'],
  ['tuna', 'Meow.'],
  ['chorus', 'He says it was nothing. He says that, actually, it was a great deal, and he would like it carved on something.'],
];

/** The Chorus never stops talking. These play as captions while you fight. */
export const REMARKS = {
  start: ['WASD to walk. J or click to hit things. Space to dodge.', 'Push to walk. Claw to hit things. Dodge to dodge.'],
  firstRage: 'His rage is up. K for something unreasonable.',
  firstRageTouch: 'His rage is up. Press Rage for something unreasonable.',
  calm: 'Not angry enough yet. Hit something.',
  noFish: 'The tin is empty. This is the real tragedy.',
  nap: ['He sleeps. The epic will resume shortly.', 'A nap. In the middle of a war. Magnificent.', 'Shh.'],
  wave: ['There were more of them. There always are.', 'Their friends have arrived.', 'And lo, some extras.'],
  gate: ['The sacred red tape falls away.', 'The way is open. Somebody has signed for it.'],
  vase: { 1: 'That was four hundred years old.', 4: 'That one had somebody in it.', 8: 'He does know they are not enemies.', 13: 'Thirteen vases. The museum has been told.', 20: 'He came for a sunbeam. He stayed for the pottery.', 30: 'There are no more adjectives. It is thirty vases.' } as Record<number, string>,
  down: [
    '{by} got him. No matter. He has {n} more.',
    'Felled by {by}. We shall say it was larger.',
    'He dies. He gets up. He looks around to see who noticed.',
    'That is another life. He had plans for that one.',
  ],
  last: 'One life left. Nobody tell him.',
  saved: 'He lands on his feet. Of course he does.',
  stun: {
    terry: ['He has met the wall. They know each other.', 'Terry has found another wall.'],
    gravy: ['The heads are having a meeting. Now!', 'Kevin has raised a point of order. Hit them!'],
    bronton: ['A yawn. It is very late. Now!', 'His eyes are closing. Go!'],
  } as Record<BossKind, string[]>,
  phase: { terry: 'Terry is now upset.', gravy: 'All three of him are now upset.', bronton: 'He has put down the book.' } as Record<BossKind, string>,
};
