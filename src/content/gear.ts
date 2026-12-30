import type { BoonId, Difficulty, RelicId, WeaponId } from '../sim/types.ts';

export const WEAPON_TEXT: Record<WeaponId, { name: string; line: string; rage: string }> = {
  opener: { name: 'The Letter Opener', line: 'Has opened letters. Will open more.', rage: 'Catnado' },
  herring: { name: 'The Herring of Truth', line: 'Slow, heavy, and honest. Do not ask where it has been.', rage: 'The Slap' },
  yarn: { name: 'The Yarn of Fate', line: 'Borrowed from three old ladies. It comes back. They will not get it back.', rage: 'Fate, Unravelled' },
  fork: { name: 'The Toasting Fork of the Gods', line: 'Long reach. Lightly electrified. Smells of crumpets.', rage: 'Borrowed Thunder' },
};

export const RELIC_TEXT: Record<RelicId, { name: string; line: string }> = {
  sandals: { name: 'Sandals of Somebody Faster', line: 'You run quicker. Somebody, somewhere, is barefoot.' },
  helmet: { name: 'A Proper Helmet', line: 'You take less damage. You keep the soup bowl on under it.' },
  cape: { name: 'Cape of Drama', line: 'Your dodge leaves fire behind it. So does your exit from any room.' },
  bell: { name: 'Collar with a Bell', line: 'It makes you furious, slowly, all the time.' },
};

export const BOON_TEXT: Record<BoonId, { name: string; line: string }> = {
  claws: { name: 'Sharper claws', line: 'Every hit does 15% more. The sofa is afraid.' },
  fur: { name: 'Thicker fur', line: '25 more health. It gets everywhere.' },
  zoomies: { name: 'The zoomies', line: 'Dodge again 20% sooner, for no reason, at 3 a.m.' },
  grudge: { name: 'A proper grudge', line: 'Rage builds 30% faster. He remembers everything.' },
  snack: { name: 'Bigger pockets', line: 'Carry one more sardine, and each heals more.' },
  static: { name: 'Static fur', line: 'Dodging through enemies gives them a shock.' },
  arms: { name: 'The big stretch', line: '14% more reach. Same amount of cat.' },
  finish: { name: 'The third swipe', line: 'The last hit of each combo does 35% more.' },
  feet: { name: 'Lands on his feet', line: 'Survive one fatal hit. Resets at a scratching post.' },
};

export const DIFFICULTY_TEXT: Record<Difficulty, { name: string; line: string }> = {
  house: { name: 'House cat', line: 'Here for the jokes. Gentle enemies, long warnings.' },
  alley: { name: 'Alley cat', line: 'The way the Muse intended.' },
  lion: { name: 'Lion, technically', line: 'More of them, faster, and they mean it.' },
};
