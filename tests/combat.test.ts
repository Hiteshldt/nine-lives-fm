import { describe, expect, it } from 'vitest';
import { ORDER, realmOf } from '../src/content/realms.ts';
import { shoot, zone } from '../src/sim/combat.ts';
import { dist } from '../src/sim/geometry.ts';
import { newSave } from '../src/sim/hero.ts';
import { addSolid } from '../src/sim/terrain.ts';
import { DT, FOES, HERO, TRAPS, WEAPONS } from '../src/sim/tuning.ts';
import { NO_INPUT, type FoeKind, type InputFrame, type WeaponId } from '../src/sim/types.ts';
import { createWorld, offerGifts, step, takeGift, type World } from '../src/sim/world.ts';

/** An empty stretch of the first realm with one foe in it, or none. */
function ring(foe?: FoeKind, away = 1.3, weapon: WeaponId = 'opener'): World {
  const w = createWorld(realmOf('ruins'), { seed: 5, hero: { ...newSave(), weapons: [weapon], weapon } });
  w.foes = [];
  w.waiting.clear();
  w.vases = [];
  Object.assign(w.hero.at, { x: 34, y: 35 });
  if (foe) w.spawn(foe, { x: 34 + away, y: 35 }, 1);
  return w;
}
const run = (w: World, seconds: number, input: (t: number) => Partial<InputFrame> = () => ({})): void => {
  for (let t = 0; t < seconds; t += DT) step(w, { ...NO_INPUT, ...input(t) });
};
const press = (w: World, input: Partial<InputFrame>, then = 0.4): void => {
  step(w, { ...NO_INPUT, ...input });
  run(w, then);
};

describe('hitting things', () => {
  it.each(Object.keys(WEAPONS) as WeaponId[])('the %s hurts what is in front of him, and gets angrier doing it', (weapon) => {
    const w = ring('statue', 1.6, weapon);
    press(w, { attack: true });
    expect(w.foes[0]!.hp).toBeLessThan(w.foes[0]!.maxHp);
    expect(w.hero.fury).toBeGreaterThan(0);
  });

  it('misses what is behind him', () => {
    const w = ring('statue', 1.6);
    press(w, { attack: true, aim: Math.PI }, 0.12);
    expect(w.foes[0]!.hp).toBe(w.foes[0]!.maxHp);
  });

  it('hits hardest on the third swipe', () => {
    for (const { hits } of Object.values(WEAPONS)) if (hits[2] !== hits[0]) expect(hits[2] * (hits === WEAPONS.yarn.hits ? 3 : 1)).toBeGreaterThan(hits[0]);
    const w = ring('statue', 1.5);
    const stages: number[] = [];
    for (let t = 0; t < 1.2; t += DT) {
      step(w, { ...NO_INPUT, attack: true });
      for (const e of w.events) if (e.type === 'swing') stages.push(e.stage);
    }
    expect(stages.slice(0, 4)).toEqual([0, 1, 2, 0]);
  });

  it('cannot pay for one special with the last one', () => {
    for (const weapon of Object.keys(WEAPONS) as WeaponId[]) {
      const w = ring('statue', 1.4, weapon);
      w.foes[0]!.hp = w.foes[0]!.maxHp = 9999;
      w.hero.fury = HERO.fury.cost;
      press(w, { power: true }, 1.2);
      expect(w.foes[0]!.hp).toBeLessThan(9999);
      expect(w.hero.fury).toBe(0);
    }
  });
});

describe('not getting hit', () => {
  it('a dodge goes straight through an attack', () => {
    const [still, dodging] = [ring(), ring()];
    for (const w of [still, dodging]) zone(w, { look: 'slam', at: w.hero.at, r: 1, warn: 0.2, damage: 20, by: 'a test' });
    run(still, 0.5);
    run(dodging, 0.5, (t) => ({ dash: t > 0.17 && t < 0.19 }));
    expect(still.hero.hp).toBeLessThan(100);
    expect(dodging.hero.hp).toBe(100);
  });

  it('gives him a moment after each hit', () => {
    const w = ring();
    for (let i = 0; i < 6; i++) zone(w, { look: 'slam', at: w.hero.at, r: 6, warn: 0.05 + i * 0.02, damage: 20, by: 'a test' });
    run(w, 0.4);
    expect(w.deeds.hitsTaken).toBe(1);
  });

  it.each(Object.keys(FOES) as FoeKind[])('a %s always warns before it strikes', (kind) => {
    const w = ring(kind, Math.min(4, FOES[kind].range * 0.8));
    let warned = -1;
    let hit = -1;
    for (let t = 0; t < 12 && hit < 0; t += DT) {
      step(w, NO_INPUT);
      for (const e of w.events) {
        if (e.type === 'windup' && warned < 0) warned = t;
        if (e.type === 'hurtHero') hit = t;
      }
    }
    expect(warned).toBeGreaterThanOrEqual(0);
    expect(hit - warned).toBeGreaterThan(FOES[kind].windup * 0.9);
  });

  it('never dodges off the edge of the world', () => {
    for (const id of ORDER) {
      const w = createWorld(realmOf(id), { seed: 2 });
      w.foes = [];
      for (let i = 0; i < 3000; i++) {
        const a = Math.floor(i / 40) * 2.4;
        step(w, { ...NO_INPUT, x: Math.cos(a), y: Math.sin(a), dash: i % 40 === 0 });
        const { at } = w.hero;
        expect(w.terrain.cells[Math.floor(at.y) * w.terrain.width + Math.floor(at.x)], `${id} ${at.x},${at.y}`).not.toBe(0);
      }
    }
  });
});

describe('the floor', () => {
  it.each(Object.keys(TRAPS) as (keyof typeof TRAPS)[])('gives fair warning before %s, then hurts everybody', (kind) => {
    const w = ring('statue', 0.6);
    w.foes[0]!.mode = 'recover';
    w.foes[0]!.t = 99;
    w.foes[0]!.awake = true;
    w.realm = { ...w.realm, traps: [{ kind, at: { x: 34.3, y: 35 }, every: 50, phase: 49.9 }] };
    let [warned, hurt] = [-1, -1];
    for (let t = 0; t < 3; t += DT) {
      step(w, NO_INPUT);
      if (warned < 0 && w.events.some((e) => e.type === 'warn')) warned = t;
      if (hurt < 0 && w.events.some((e) => e.type === 'hurtHero')) hurt = t;
    }
    expect(hurt - warned).toBeGreaterThan(TRAPS[kind].warn * 0.9);
    expect(w.foes[0]!.hp).toBeLessThan(w.foes[0]!.maxHp);
  });

  it('is kinder to a cat in an oven mitt', () => {
    const burn = (mitt: boolean): number => {
      const w = ring();
      if (mitt) w.hero.relics.push('mitt');
      zone(w, { look: 'geyser', at: w.hero.at, r: 2, warn: 0.01, damage: 40, both: true, by: 'a test' });
      run(w, 0.3);
      return w.hero.maxHp - w.hero.hp;
    };
    expect(burn(true)).toBeLessThan(burn(false) * 0.5);
  });

  it('hides three golden sardines in every realm, and counts the ones you find', () => {
    for (const id of ORDER) {
      const w = createWorld(realmOf(id), { seed: 3 });
      w.foes = [];
      expect(w.treats).toHaveLength(3);
      Object.assign(w.hero.at, w.treats[0]!);
      step(w, NO_INPUT);
      expect(w.treats).toHaveLength(2);
      expect(w.hero.treats).toBe(1);
    }
  });
});

describe('the frying pan', () => {
  it('bats a shot back where it came from', () => {
    const w = ring('statue', 5, 'pan');
    w.foes[0]!.mode = 'recover';
    w.foes[0]!.t = 99;
    shoot(w, { look: 'fire', at: { x: 35.4, y: 35 }, angle: Math.PI, speed: 2, damage: 10, by: 'a test' });
    press(w, { attack: true, aim: 0 }, 1);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(w.foes[0]!.hp).toBeLessThan(w.foes[0]!.maxHp);
  });
});

describe('her stare', () => {
  const stare = (pillar: boolean): number => {
    const w = ring();
    if (pillar) addSolid(w.terrain, { x: 36, y: 35 }, 0.5);
    zone(w, { look: 'gaze', shape: 'line', at: { x: 40, y: 35 }, angle: Math.PI, r: 15, width: 1.1, warn: 0.1, live: 0.3, damage: 25, by: 'Maureen' });
    run(w, 0.6);
    return w.hero.maxHp - w.hero.hp;
  };
  it('finds a cat in the open', () => expect(stare(false)).toBeGreaterThan(0));
  it('does not find one behind a pillar', () => expect(stare(true)).toBe(0));
});

describe('being a cat', () => {
  it('sleeps when left alone, and feels better for it', () => {
    const w = ring();
    w.hero.hp = 40;
    run(w, HERO.napAfter + 2);
    expect(w.hero.napping).toBe(true);
    expect(w.hero.hp).toBeGreaterThan(45);
    press(w, { x: 1 }, 0);
    expect(w.hero.napping).toBe(false);
  });

  it('has nine lives and uses them one at a time', () => {
    const w = ring();
    for (let life = 8; life >= 0; life--) {
      w.hero.safe = 0;
      w.hero.hp = 1;
      zone(w, { look: 'slam', at: w.hero.at, r: 3, warn: 0.01, damage: 50, by: 'a test' });
      run(w, 0.2);
      expect(w.hero.lives).toBe(life);
      run(w, 2.2);
      expect(w.phase).toBe(life > 0 ? 'playing' : 'over');
    }
  });

  it('lands on his feet once, if he has learned to', () => {
    const w = ring();
    w.hero.boons.feet = 1;
    w.hero.hp = 1;
    zone(w, { look: 'slam', at: w.hero.at, r: 3, warn: 0.01, damage: 50, by: 'a test' });
    run(w, 0.2);
    expect(w.phase).toBe('playing');
    expect(w.hero.lives).toBe(HERO.lives);
  });

  it('is offered three different gifts, whatever he already has', () => {
    const w = ring();
    for (let i = 0; i < 20; i++) {
      w.gifts = 1;
      const gifts = offerGifts(w);
      expect(new Set(gifts).size).toBe(3);
      takeGift(w, gifts[0]!);
    }
  });
});

describe('fairness', () => {
  it('keeps flying things over solid ground, where they can be reached', () => {
    const w = createWorld(realmOf('above'), { seed: 4 });
    for (const f of w.foes) f.awake = f.room !== 99;
    for (let i = 0; i < 1500; i++) {
      step(w, NO_INPUT);
      w.hero.hp = 100;
      for (const f of w.foes) expect(w.terrain.cells[Math.floor(f.at.y) * w.terrain.width + Math.floor(f.at.x)], `${f.kind}`).not.toBe(0);
    }
  });

  it('plays out the same way twice with the same seed and the same buttons', () => {
    const play = (): World => {
      const w = createWorld(realmOf('ruins'), { seed: 11 });
      run(w, 20, (t) => ({ x: 1, y: Math.sin(t) * 0.4, attack: t % 1 < 0.02, dash: t % 3 < 0.02 }));
      return w;
    };
    const [a, b] = [play(), play()];
    expect(a.deeds).toEqual(b.deeds);
    expect(dist(a.hero.at, b.hero.at)).toBe(0);
  });
});
