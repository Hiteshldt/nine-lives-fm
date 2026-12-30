import { describe, expect, it } from 'vitest';
import { ORDER, realmOf } from '../src/content/realms.ts';
import { shoot, zone } from '../src/sim/combat.ts';
import { dist } from '../src/sim/geometry.ts';
import { newSave } from '../src/sim/hero.ts';
import { addSolid } from '../src/sim/terrain.ts';
import { DT, FOES, HERO, TRAPS, WEAPONS } from '../src/sim/tuning.ts';
import { NO_INPUT, type FoeKind, type InputFrame, type RealmDef, type SimEvent, type WeaponId } from '../src/sim/types.ts';
import { createWorld, markOf, offerGifts, saveOf, step, takeGift, type World } from '../src/sim/world.ts';

const [WIDE, HIGH] = [80, 70];
/** A flat field with nothing in it. The boss is a long way off, minding his own business. */
const FIELD: RealmDef = {
  ...realmOf('ruins'), width: WIDE, height: HIGH, cells: Uint8Array.from({ length: WIDE * HIGH }, (_, i) => (i % WIDE > 2 && i % WIDE < WIDE - 3 && i > WIDE * 3 && i < WIDE * (HIGH - 3) ? 1 : 0)),
  start: { x: 34, y: 35 }, posts: [], props: [], far: [], vases: [], foes: [], chests: [], traps: [], treats: [], cages: [], people: [], scenes: [], gates: [], stops: [], rides: [], duel: null,
  boss: { kind: 'terry', at: { x: 70, y: 10 }, arena: { x: 70, y: 10, rx: 5, ry: 5 } }, exit: { x: 70, y: 6 },
};

/** The field with one foe in it, or none. */
function ring(foe?: FoeKind, away = 1.3, weapon: WeaponId = 'opener'): World {
  const w = createWorld(FIELD, { seed: 5, hero: { ...newSave(), weapons: [weapon], weapon } });
  w.foes = [];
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
      Object.assign(w.hero.at, w.treats[0]!.at);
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

/** Plays the field with some of its parts swapped, and keeps everything that happened. */
function stageIn(parts: Partial<RealmDef>, hero = {}): { w: World; seen: SimEvent[]; wait: (seconds: number, input?: Partial<InputFrame>) => void } {
  const w = createWorld({ ...FIELD, ...parts }, { seed: 5, hero: { ...newSave(), ...hero } });
  const seen: SimEvent[] = [];
  return { w, seen, wait: (seconds, input = {}) => { for (let t = 0; t < seconds; t += DT) { step(w, { ...NO_INPUT, ...input }); seen.push(...w.events); } } };
}
const spot = (x: number, y = 0): { x: number; y: number } => ({ x: 34 + x, y: 35 + y });

describe('the road', () => {
  it('sends in each wave when the last one is down, and only opens the gate after all of them', () => {
    const { w, seen, wait } = stageIn({ foes: [{ kind: 'pot', at: spot(20), room: 2, wave: 1 }, { kind: 'pot', at: spot(20), room: 2, wave: 2 }, { kind: 'snake', at: spot(20), room: 2, wave: 3, champion: true }], gates: [{ room: 2, from: spot(30, -4), to: spot(30, 4) }] });
    for (const wave of [1, 2, 3]) {
      expect(w.gates[0]!.open, `before wave ${wave} is down`).toBe(false);
      const here = w.foes.filter((f) => f.room === 2);
      expect(here).toHaveLength(1);
      expect(here[0]!.champion).toBe(wave === 3);
      here[0]!.hp = 0;
      wait(0.1);
    }
    expect(w.gates[0]!.open).toBe(true);
    expect(seen.filter((e) => e.type === 'wave')).toHaveLength(2);
  });

  it('gives a champion a lot more to say for itself', () => {
    const { w } = stageIn({ foes: [{ kind: 'bones', at: spot(20), room: 2, wave: 1 }, { kind: 'bones', at: spot(24), room: 2, wave: 1, champion: true }] });
    expect(w.foes[1]!.maxHp).toBeGreaterThan(w.foes[0]!.maxHp * 4);
    expect(w.foes[1]!.r).toBeGreaterThan(w.foes[0]!.r);
  });

  it('plays each scene once, and nobody starts a fight before it', () => {
    const { w, seen, wait } = stageIn({ foes: [{ kind: 'bones', at: spot(6), room: 2, wave: 1 }], scenes: [{ id: 'crumb', at: spot(4), r: 3, room: 2 }] });
    wait(1);
    expect(w.foes[0]!.awake).toBe(false);
    wait(0.5, { x: 1 });
    wait(1);
    expect(seen.filter((e) => e.type === 'scene')).toEqual([{ type: 'scene', id: 'crumb' }]);
    expect(w.foes[0]!.awake).toBe(true);
  });
});

describe('a scratching post', () => {
  const parts: Partial<RealmDef> = {
    posts: [spot(3)], treats: [{ at: spot(-3), room: 1 }, { at: spot(-9), room: 1 }], cages: [{ at: spot(0, 9), room: 1, coat: 'black' }], chests: [{ at: spot(0, -9), room: 1, gives: { weapon: 'pan' } }],
    foes: [{ kind: 'pot', at: spot(20), room: 2, wave: 1 }, { kind: 'pot', at: spot(20), room: 2, wave: 2 }, { kind: 'pot', at: spot(20, 9), room: 3, wave: 1 }, { kind: 'pot', at: spot(20, 9), room: 3, wave: 2 }],
    gates: [{ room: 2, from: spot(24, -4), to: spot(24, 4) }, { room: 3, from: spot(28, -4), to: spot(28, 4) }], scenes: [{ id: 'rival', at: spot(30), r: 2, room: 9 }],
  };

  it('remembers him as he goes past, and brings him back with everything he had done', () => {
    const { w, seen, wait } = stageIn(parts);
    for (let i = 0; i < 2; i++) { for (const f of w.foes) if (f.room === 2) f.hp = 0; wait(0.1); }
    for (const f of w.foes) if (f.room === 3) f.hp = 0;
    wait(0.1);
    Object.assign(w.hero.at, spot(-3));
    wait(0.1);
    w.cages[0]!.solid.on = false;
    w.hero.freed.push('black');
    w.chests[0]!.open = true;
    w.hero.level = 7;
    Object.assign(w.hero.at, spot(1.5));
    wait(0.1);
    expect(seen.filter((e) => e.type === 'lit').length).toBeGreaterThan(0);

    // Through text and back, because that's how it's kept.
    const back = createWorld({ ...FIELD, ...parts }, { seed: 9, mark: JSON.parse(JSON.stringify(markOf(w))) });
    expect(dist(back.hero.at, w.realm.posts[0]!)).toBeLessThan(1.5);
    expect(back.lastPost).toBe(back.realm.posts[0]);
    expect(back.hero).toMatchObject({ level: 7, treats: 1, freed: ['black'] });
    expect(back.gates.map((g) => g.open)).toEqual([true, false]);
    expect(back.foes.filter((f) => f.room === 2)).toHaveLength(0);
    // Half a fight doesn't count.
    expect(back.foes.filter((f) => f.room === 3)).toHaveLength(1);
    expect(back.waiting).toEqual(new Map([[3, 2]]));
    expect(back.treats).toHaveLength(1);
    expect(back.cages[0]!.solid.on).toBe(false);
    expect(back.chests[0]!.open).toBe(true);
    expect(back.scenes).toHaveLength(1);
    expect(back.time).toBeCloseTo(w.time);
  });

  it('does not count while something is after him', () => {
    const { w, wait } = stageIn({ posts: [spot(3)], foes: [{ kind: 'statue', at: spot(-4), room: 1, wave: 1 }] });
    Object.assign(w.foes[0]!, { awake: true, mode: 'recover', t: 99 });
    wait(0.2, { x: 1 });
    expect(w.lastPost).toBe(w.realm.start);
  });
});

describe('small friends', () => {
  it('lets a kitten out when he hits the cage, and remembers it', () => {
    const { w, seen, wait } = stageIn({ cages: [{ at: spot(1.4), room: 1, coat: 'ginger' }] });
    for (let i = 0; i < 6; i++) wait(0.5, { attack: true, aim: 0 });
    expect(seen.filter((e) => e.type === 'freed')).toHaveLength(1);
    expect(saveOf(w.hero).freed).toEqual(['ginger']);
    expect(w.cages[0]!.solid.on).toBe(false);
  });

  it('will not open a cage in the middle of a fight', () => {
    const { w, wait } = stageIn({ cages: [{ at: spot(1.4), room: 1, coat: 'ginger' }], foes: [{ kind: 'statue', at: spot(5), room: 1, wave: 1 }] });
    w.hero.safe = 99;
    w.foes[0]!.awake = true;
    w.foes[0]!.mode = 'recover';
    w.foes[0]!.t = 99;
    for (let i = 0; i < 5; i++) wait(0.5, { attack: true, aim: 0 });
    expect(w.hero.freed).toEqual([]);
  });

  it('has a mouse who startles whatever is after him', () => {
    const { w, seen, wait } = stageIn({ foes: [{ kind: 'bones', at: spot(3), room: 1, wave: 1 }] }, { friend: true });
    expect(w.friend).not.toBeNull();
    w.hero.safe = 99;
    let stunned = false;
    for (let t = 0; t < 8 && !stunned; t += 0.1) { wait(0.1); stunned = w.foes[0]!.mode === 'stun'; }
    expect(seen.some((e) => e.type === 'clash')).toBe(true);
    expect(stunned).toBe(true);
    expect(stageIn({}).w.friend).toBeNull();
  });
});

describe('a crab', () => {
  const swipe = (behind: boolean): World => {
    const w = ring('crab', 1.4);
    const crab = w.foes[0]!;
    Object.assign(crab, { awake: true, mode: 'near', cool: 9, heading: behind ? 0 : Math.PI });
    step(w, { ...NO_INPUT, attack: true, aim: 0 });
    for (let t = 0; t < 0.3; t += DT) { crab.heading = behind ? 0 : Math.PI; step(w, NO_INPUT); }
    return w;
  };
  it('has a shell in front', () => expect(swipe(false).foes[0]!.hp).toBe(swipe(false).foes[0]!.maxHp));
  it('has nothing behind', () => expect(swipe(true).foes[0]!.hp).toBeLessThan(swipe(true).foes[0]!.maxHp));
});

describe('the rival', () => {
  it('wakes up when he gets close, takes a beating, and leaves the gate open behind her', () => {
    const { w, seen, wait } = stageIn({ duel: { room: 3, at: spot(5) }, gates: [{ room: 3, from: spot(30, -4), to: spot(30, 4) }] });
    wait(0.1);
    expect(seen.some((e) => e.type === 'bossWake' && e.kind === 'duchess')).toBe(true);
    w.hero.safe = 999;
    const her = w.foes.find((f) => f.kind === 'duchess')!;
    her.hp = 1;
    for (let t = 0; t < 40 && her.hp > 0; t += DT) { Object.assign(w.hero.at, { x: her.at.x - 1, y: her.at.y }); step(w, { ...NO_INPUT, attack: true, aim: 0 }); seen.push(...w.events); }
    wait(0.1);
    expect(seen.some((e) => e.type === 'duelWon')).toBe(true);
    expect(w.gates[0]!.open).toBe(true);
    expect(w.bossDown).toBe(false);
  });

  it('turns up twice', () => expect(ORDER.filter((id) => realmOf(id).duel)).toEqual(['garden', 'forge']));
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
