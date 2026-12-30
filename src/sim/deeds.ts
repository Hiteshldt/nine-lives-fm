import type { BossKind, FoeKind, RealmId, WeaponId } from './types.ts';

/**
 * What the player did in one realm, in numbers and fixed words. This is all the Chorus ever sees. Nothing a player
 * types ends up in here, so there is nothing to smuggle into an AI prompt.
 */
export interface Deeds {
  realm: RealmId;
  seconds: number;
  felled: Partial<Record<FoeKind | BossKind, number>>;
  deaths: number;
  lastKiller: string | null;
  hitsTaken: number;
  vases: number;
  sardines: number;
  dashes: number;
  specials: number;
  napSeconds: number;
  swings: Record<WeaponId, number>;
}

export const newDeeds = (realm: RealmId): Deeds => ({
  realm, seconds: 0, felled: {}, deaths: 0, lastKiller: null, hitsTaken: 0, vases: 0, sardines: 0, dashes: 0, specials: 0, napSeconds: 0,
  swings: { opener: 0, herring: 0, yarn: 0, pan: 0, fork: 0, bow: 0, wand: 0 },
});

export const totalFelled = (d: Deeds): number => Object.values(d.felled).reduce((a, b) => a + b, 0);
export const favourite = (d: Deeds): WeaponId => (Object.entries(d.swings) as [WeaponId, number][]).sort((a, b) => b[1] - a[1])[0]![0];
