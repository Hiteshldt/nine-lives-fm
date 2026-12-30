import type { IconName } from '../ui/icons.ts';
import type { BoonId, Difficulty, RelicId, Role, WeaponId } from '../sim/types.ts';

export const WEAPON_NAMES: Record<WeaponId, string> = { opener: 'Letter Opener', herring: 'Herring of Truth', pan: 'Frying Pan', yarn: 'Yarn of Fate', fork: 'Toasting Fork', bow: 'Rubber Band Bow', wand: 'Feather Wand' };

export const RELIC_NAMES: Record<RelicId, string> = { sandals: 'Fast Sandals', comb: 'Lucky Comb', cape: 'Cape of Drama', mitt: 'Oven Mitt', helmet: 'Real Helmet', bell: 'Angry Bell' };

/** What a gift is called, what it does in as few words as possible, and its picture. */
export const BOONS: Record<BoonId, { name: string; does: string; icon: IconName; color: string }> = {
  claws: { name: 'Claws', does: '+15% damage', icon: 'claw', color: '#ffb06a' },
  fur: { name: 'Fluff', does: '+25 health', icon: 'heart', color: '#ff6a7a' },
  zoomies: { name: 'Zoomies', does: 'Dodge more', icon: 'dash', color: '#7fe8ff' },
  grudge: { name: 'Grudge', does: 'Faster rage', icon: 'rage', color: '#ff7a3c' },
  snack: { name: 'Pockets', does: '+1 sardine', icon: 'fish', color: '#9ad4f0' },
  static: { name: 'Static', does: 'Shock dodge', icon: 'bolt', color: '#ffe45c' },
  arms: { name: 'Stretch', does: 'Longer reach', icon: 'reach', color: '#c8a0ff' },
  finish: { name: 'Third Swipe', does: 'Bigger finish', icon: 'star', color: '#fff0a0' },
  feet: { name: 'Good Feet', does: 'Cheat death', icon: 'paw', color: '#9affb0' },
};

export const ROLE_NAMES: Record<Role, string> = { sword: 'Sword', bow: 'Bow', mage: 'Mage' };

export const DIFFICULTY_NAMES: Record<Difficulty, string> = { house: 'House cat', alley: 'Alley cat', lion: 'Lion' };
