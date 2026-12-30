import { angleTo, dist, lerp } from './geometry.ts';
import { stepBoss } from './bosses.ts';
import { as, isBoss, stepShots, stepZones, zone, type Shot, type Zone } from './combat.ts';
import { newDeeds, type Deeds } from './deeds.ts';
import { spreadOut, stepFoe } from './foes.ts';
import { maxHpOf, newHero, newSave, pocketOf, standing, stepHero, type Hero, type HeroSave } from './hero.ts';
import { addSolid, newTerrain, slide, type Solid, type Terrain } from './terrain.ts';
import { BOSSES, CHAMPION, CHAPTER, DIFFICULTY, DT, FOES, HERO, PARTY, PROP_R, TRAPS, WIDE } from './tuning.ts';
import { newFriend, stepFriend, type Friend } from './friend.ts';
import type { BoonId, BossKind, Coat, Difficulty, FoeKind, InputFrame, OmenKind, RealmDef, SimEvent, Vec } from './types.ts';

export interface Foe {
  id: number;
  kind: FoeKind | BossKind;
  room: number;
  at: Vec;
  prev: Vec;
  vel: Vec;
  home: Vec;
  heading: number;
  hp: number;
  maxHp: number;
  r: number;
  /** Height off the ground, for hops and leaps. */
  z: number;
  mode: 'near' | 'windup' | 'strike' | 'recover' | 'stun';
  /** Time left in the current mode. */
  t: number;
  cool: number;
  age: number;
  hurt: number;
  elite: boolean;
  champion: boolean;
  awake: boolean;
  landed: boolean;
  /** Which way round it prefers to circle. */
  side: 1 | -1;
  /** Bosses only. */
  plan: string;
  turn: number;
  count: number;
  phase: 0 | 1;
  target: Vec;
  /** Which player it has its eye on. */
  prey: number;
}

export type Prompt = { do: 'open' | 'talk' | 'scratch' | 'leave'; at: Vec };

export interface World {
  realm: RealmDef;
  terrain: Terrain;
  difficulty: Difficulty;
  omens: OmenKind[];
  /** down: he has lost a life. over: he has lost the last one. done: on to the next realm. */
  phase: 'playing' | 'down' | 'over' | 'done';
  downFor: number;
  tick: number;
  time: number;
  /** Everyone playing. There's always at least one. */
  heroes: Hero[];
  /** Which of them is at this keyboard. */
  me: number;
  /** Whoever the rules are dealing with: the one swinging, or the one being chased. Between steps, it's you. */
  hero: Hero;
  /** How many set out together. Everything gets tougher with it. */
  crew: number;
  /** Set on a guest's copy of the world, where only his own legs are real. In a replay nothing even makes a noise. */
  echo: 'live' | 'replay' | null;
  foes: Foe[];
  shots: Shot[];
  zones: Zone[];
  pickups: { at: Vec; age: number }[];
  vases: { at: Vec; solid: Solid }[];
  chests: { at: Vec; open: boolean }[];
  /** Golden sardines nobody has found yet. */
  treats: RealmDef['treats'];
  cages: { at: Vec; coat: Coat; hits: number; solid: Solid }[];
  /** Scenes that haven't happened yet. */
  scenes: RealmDef['scenes'];
  friend: Friend | null;
  gates: { room: number; from: Vec; to: Vec; open: boolean; solids: Solid[] }[];
  arenaGate: Solid[];
  /** The next wave due in each room that has one coming. */
  waiting: Map<number, number>;
  bossDown: boolean;
  /** Seconds since the boss fell. The way out appears once he's had his last word. */
  sinceBoss: number;
  lastPost: Vec;
  /** Where to go next, on a guest's copy, where most of the monsters are missing. */
  goal: Vec | null;
  /** Everyone who turns up here, in every wave. */
  cast: RealmDef['foes'];
  /** Everything that happened on the last step. Pictures, sound, captions and the Chorus all read from here. */
  events: SimEvent[];
  deeds: Deeds;
  zapped: Set<number>;
  nextId: number;
  random: () => number;
  spawn: (kind: FoeKind, at: Vec, room: number, elite?: boolean) => Foe;
  gainXp: (amount: number) => void;
  onFoeDown: (foe: Foe) => void;
  onHeroDown: (by: string) => void;
}

/** Small seeded random generator, so the same fight with the same buttons always plays out the same way. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFoe(w: World, kind: FoeKind | BossKind, at: Vec, room: number, elite: boolean, champion = false): Foe {
  const boss = kind in BOSSES ? BOSSES[kind as BossKind] : null;
  const stats = boss ?? FOES[kind as FoeKind];
  const hp = Math.round(stats.hp * DIFFICULTY[w.difficulty].foeHp * (boss && kind !== 'duchess' ? 1 : CHAPTER.hp(w.realm.chapter)) * (1 + (boss ? PARTY.bossHp : PARTY.foeHp) * (w.crew - 1)) * (champion ? CHAMPION.hp : elite ? 1.7 : 1));
  return {
    id: w.nextId++, kind, room, at: { ...at }, prev: { ...at }, vel: { x: 0, y: 0 }, home: { ...at }, heading: Math.PI / 2, hp, maxHp: hp, r: stats.r * (champion ? CHAMPION.r : elite ? 1.15 : 1), z: 0,
    mode: 'near', t: 0, cool: 0, age: w.random() * 6, hurt: 0, elite, champion, awake: false, landed: false, side: w.random() < 0.5 ? 1 : -1, plan: '', turn: 0, count: 0, phase: 0, target: { ...at }, prey: 0,
  };
}

/** More of them, for a party: a bigger crowd in every room, some from somewhere worse, and one in gold. */
function reinforcements(realm: RealmDef, terrain: Terrain, crew: number): RealmDef['foes'] {
  const out: RealmDef['foes'] = [];
  const crowds = new Map<string, RealmDef['foes']>();
  for (const f of realm.foes) crowds.set(`${f.room}/${f.wave}`, [...(crowds.get(`${f.room}/${f.wave}`) ?? []), f]);
  let n = 0;
  for (const crowd of crowds.values()) {
    const small = crowd.filter((f) => !f.champion);
    if (small.length === 0) continue;
    const extra = Math.ceil(small.length * PARTY.crowd * (crew - 1));
    for (let i = 0; i < extra; i++) {
      const like = small[(i * 2) % small.length]!, a = (n += 1) * 2.4;
      const guests = PARTY.guests[realm.id];
      out.push({ kind: i % 2 === 1 ? guests[n % guests.length]! : like.kind, at: slide(terrain, { x: like.at.x + Math.cos(a) * 1.5, y: like.at.y + Math.sin(a) * 1.5 }, 0.5), room: like.room, wave: like.wave, ...(i === extra - 1 ? { elite: true } : {}) });
    }
  }
  return out;
}

/** A row of solid circles between two points. */
function bar(t: Terrain, from: Vec, to: Vec): Solid[] {
  const n = Math.max(1, Math.ceil(dist(from, to) / 0.55));
  return Array.from({ length: n + 1 }, (_, i) => addSolid(t, { x: lerp(from.x, to.x, i / n), y: lerp(from.y, to.y, i / n) }, 0.42));
}

/** How far he's got in a realm. Kept every time he passes a scratching post. */
export interface Mark {
  at: Vec;
  hero: HeroSave;
  /** Rooms with nobody left in them. */
  cleared: number[];
  /** Which of the realm's chests, golden sardines and cages are done, by number. */
  chests: number[];
  treats: number[];
  cages: number[];
  /** Scenes still to come. */
  scenes: string[];
  deeds: Deeds;
}

const numbers = <T>(list: readonly T[], done: (thing: T, i: number) => boolean): number[] => list.flatMap((thing, i) => (done(thing, i) ? [i] : []));

export function markOf(w: World): Mark {
  const rooms = [...new Set([...w.realm.foes.map((f) => f.room), ...(w.realm.duel ? [w.realm.duel.room] : [])])];
  return structuredClone({
    at: w.lastPost, hero: saveOf(w.hero), cleared: rooms.filter((r) => !w.waiting.has(r) && !w.foes.some((f) => f.room === r && f.hp > 0)),
    chests: numbers(w.chests, (c) => c.open), treats: numbers(w.realm.treats, (t) => !w.treats.includes(t)), cages: numbers(w.cages, (c) => !c.solid.on), scenes: w.scenes.map((s) => s.id), deeds: w.deeds,
  });
}

/** Puts a fresh realm back the way he left it. */
function restore(w: World, m: Mark): void {
  w.lastPost = w.realm.posts.find((p) => dist(p, m.at) < 0.1) ?? w.realm.start;
  for (const h of w.heroes) { h.at = slide(w.terrain, { x: w.lastPost.x + [0, -1.1, 1.1][h.id]!, y: w.lastPost.y + 0.9 }, HERO.r); h.prev = { ...h.at }; }
  w.foes = w.foes.filter((f) => !m.cleared.includes(f.room));
  for (const room of m.cleared) w.waiting.delete(room);
  for (const g of w.gates) if (m.cleared.includes(g.room)) { g.open = true; for (const s of g.solids) s.on = false; }
  for (const i of m.chests) w.chests[i]!.open = true;
  for (const i of m.cages) w.cages[i]!.solid.on = false;
  w.treats = w.treats.filter((_, i) => !m.treats.includes(i));
  w.scenes = w.scenes.filter((s) => m.scenes.includes(s.id));
  w.deeds = structuredClone(m.deeds);
  w.time = m.deeds.seconds;
}

export interface WorldOptions {
  difficulty?: Difficulty;
  hero?: HeroSave;
  omens?: OmenKind[];
  /** Carry on from here. Comes with its own idea of who he is, so `hero` is ignored. */
  mark?: Mark | null;
  /** Everyone playing together, host first. Leave it out to play alone. */
  party?: HeroSave[];
  me?: number;
  seed?: number;
}

export function createWorld(realm: RealmDef, options: WorldOptions = {}): World {
  const terrain = newTerrain(realm.width, realm.height, realm.cells);
  for (const { kind, at } of realm.props) {
    if (PROP_R[kind] > 0) addSolid(terrain, at, PROP_R[kind]);
    // Wide things get a wall along their front.
    const half = WIDE[kind];
    if (half) bar(terrain, { x: at.x - half, y: at.y - 0.5 }, { x: at.x + half, y: at.y - 0.5 });
  }
  const omens = options.omens ?? [];
  const heroes = (options.party ?? [options.mark?.hero ?? options.hero ?? newSave()]).map((save, i) => newHero(save, { x: realm.start.x + [0, -1.1, 1.1][i]!, y: realm.start.y + (i > 0 ? 0.7 : 0) }, i));
  const cast = heroes.length > 1 ? [...realm.foes, ...reinforcements(realm, terrain, heroes.length)] : realm.foes;
  const w: World = {
    realm, terrain, omens, difficulty: options.difficulty ?? 'alley', phase: 'playing', downFor: 0, tick: 0, time: 0,
    heroes, me: options.me ?? 0, hero: heroes[options.me ?? 0]!, crew: heroes.length, echo: null, goal: null, cast,
    foes: [], shots: [], zones: [], pickups: [],
    vases: realm.vases.map((at) => ({ at, solid: addSolid(terrain, at, 0.32) })),
    chests: realm.chests.map((c) => ({ at: c.at, open: false })),
    treats: [...realm.treats],
    cages: realm.cages.map((c) => ({ at: c.at, coat: c.coat, hits: 0, solid: addSolid(terrain, c.at, 0.62) })),
    scenes: [...realm.scenes], friend: null,
    gates: realm.gates.map((g) => ({ ...g, open: false, solids: bar(terrain, g.from, g.to) })),
    arenaGate: [], waiting: new Map(realm.foes.filter((f) => f.wave === 2).map((f) => [f.room, 2])), bossDown: false, sinceBoss: 0, lastPost: realm.start, events: [], deeds: newDeeds(realm.id),
    zapped: new Set(), nextId: 1, random: mulberry32(options.seed ?? 1),
    spawn(kind, at, room, elite = false) {
      const foe = makeFoe(w, kind, at, room, elite);
      foe.awake = room < 0;
      w.foes.push(foe);
      return foe;
    },
    gainXp(amount) {
      // Everyone learns from it, whoever did it. There's more to learn from in company, so each one teaches less.
      for (const hero of w.heroes) {
        hero.xp += (amount / (1 + PARTY.crowd * (w.crew - 1))) * DIFFICULTY[w.difficulty].xp * (omens.includes('sunny') ? 1.25 : 1);
        while (hero.xp >= HERO.xpFor(hero.level)) {
          hero.xp -= HERO.xpFor(hero.level);
          hero.level += 1;
          hero.gifts += 1;
          w.events.push({ type: 'level', level: hero.level, who: hero.id });
        }
      }
    },
    onFoeDown(foe) {
      const boss = foe.room === 99;
      w.deeds.felled[foe.kind] = (w.deeds.felled[foe.kind] ?? 0) + 1;
      w.events.push({ type: 'foeDown', at: { ...foe.at }, kind: foe.kind, id: foe.id });
      w.gainXp(boss ? BOSSES[foe.kind as BossKind].xp : foe.kind === 'duchess' ? BOSSES.duchess.xp : FOES[foe.kind as FoeKind].xp * (foe.champion ? CHAMPION.xp : foe.elite ? 2 : 1));
      if (foe.champion) for (let i = 0; i < 2; i++) w.pickups.push({ at: { x: foe.at.x + i * 0.8 - 0.4, y: foe.at.y }, age: 0 });
      if (foe.kind === 'duchess') {
        w.shots = [];
        w.zones = [];
        for (const h of w.heroes) h.safe = 2;
        for (const f of w.foes) if (f.room < 0 && f !== foe) f.hp = 0;
        w.events.push({ type: 'duelWon', at: { ...foe.at } });
        return;
      }
      if (!boss && w.random() < (omens.includes('feast') ? 0.2 : 0.09)) w.pickups.push({ at: { ...foe.at }, age: 0 });
      // Put out a spark and it spits.
      if (foe.kind === 'ember') zone(w, { look: 'fire', at: foe.at, r: 1.1, warn: 0.45, live: 0.5, damage: 12, both: true, by: 'a spark' });
      if (!boss) return;
      w.bossDown = true;
      w.shots = [];
      w.zones = [];
      for (const f of w.foes) if (f.room < 0 && f !== foe) f.hp = 0;
      for (const s of w.arenaGate) s.on = false;
      for (const h of w.heroes) h.safe = 3;
      w.events.push({ type: 'bossDown', kind: foe.kind as BossKind, at: { ...foe.at } });
    },
    onHeroDown(by) {
      const { hero } = w;
      Object.assign(hero, { hp: 0, dash: null, spin: 0, swing: null });
      w.deeds.lastKiller = by;
      // While anyone's still up, there's somebody to help.
      if (w.heroes.some((h) => h !== hero && standing(h))) {
        Object.assign(hero, { down: true, up: 0, vel: { x: 0, y: 0 } });
        w.events.push({ type: 'floored', at: { ...hero.at }, by });
        return;
      }
      for (const h of w.heroes) h.lives -= 1;
      w.deeds.deaths += 1;
      w.phase = 'down';
      w.downFor = 0;
      w.events.push({ type: 'heroDown', by, livesLeft: hero.lives });
    },
  };
  if (omens.includes('feast')) for (const h of heroes) h.sardines = pocketOf(h);
  const first = cast.filter((f) => f.wave === 1);
  for (const f of first) w.foes.push(makeFoe(w, f.kind, f.at, f.room, f.elite ?? false, f.champion));
  if (heroes[0]!.friend) w.friend = newFriend(realm.start);
  if (realm.duel) w.foes.push(makeFoe(w, 'duchess', realm.duel.at, realm.duel.room, false));
  if (omens.includes('crowd')) {
    for (const f of first.filter((f, i) => i % 4 === 1 && !f.champion)) w.foes.push(makeFoe(w, f.kind, slide(terrain, { x: f.at.x + 1.1, y: f.at.y + 0.7 }, 0.5), f.room, false));
  }
  w.foes.push(makeFoe(w, realm.boss.kind, realm.boss.at, 99, false));
  if (options.mark) restore(w, options.mark);
  return w;
}

/** Whoever the fight is about: the rival if she's here and in a mood, or else the boss of the place. */
export const bossOf = (w: World): Foe | undefined => w.foes.find((f) => f.kind === 'duchess' && f.awake && f.hp > 0) ?? w.foes.find((f) => f.room === 99);

/** Raises or drops the barrier round a boss fight. */
export function shutArena(w: World, shut: boolean): void {
  const last = w.gates.at(-1);
  if (shut && last && w.arenaGate.length === 0) w.arenaGate = bar(w.terrain, last.from, last.to);
  for (const s of w.arenaGate) s.on = shut;
  if (!shut) w.arenaGate = [];
}

const inArena = (w: World, at: Vec, margin: number): boolean => {
  const { x, y, rx, ry } = w.realm.boss.arena;
  return ((at.x - x) / (rx - margin)) ** 2 + ((at.y - y) / (ry - margin)) ** 2 < 1;
};

/** Wakes at the last scratching post with one life fewer. What's dead stays dead. What isn't has had a rest. */
export function rise(w: World): void {
  for (const hero of w.heroes) {
    hero.at = slide(w.terrain, { x: w.lastPost.x + [0, -1.1, 1.1][hero.id]!, y: w.lastPost.y + 0.9 }, HERO.r);
    Object.assign(hero, { prev: { ...hero.at }, vel: { x: 0, y: 0 }, hp: hero.maxHp, sardines: pocketOf(hero), safe: 1.5, swing: null, landed: false, fury: 0, down: false, up: 0 });
  }
  w.shots = [];
  w.zones = [];
  w.foes = w.foes.filter((f) => f.room >= 0);
  for (const f of w.foes) {
    if (f.hp <= 0) continue;
    Object.assign(f, { at: { ...f.home }, prev: { ...f.home }, vel: { x: 0, y: 0 }, hp: f.maxHp, mode: 'near', t: 0, z: 0, awake: false, phase: 0, turn: 0, count: 0, plan: '', landed: false });
  }
  shutArena(w, false);
  w.phase = 'playing';
}

/** How long a beaten boss gets before the exit opens, in seconds. */
export const LAST_WORDS = 2;

export function findPrompt(w: World, { at }: Hero): Prompt | null {
  const chest = w.chests.find((c) => !c.open && dist(c.at, at) < 1.3);
  if (chest) return { do: 'open', at: chest.at };
  if (w.sinceBoss > LAST_WORDS && dist(w.realm.exit, at) < 1.6) return { do: 'leave', at: w.realm.exit };
  const person = w.realm.people.find((p) => dist(p.at, at) < 1.7);
  if (person) return { do: 'talk', at: person.at };
  const post = w.realm.posts.find((p) => dist(p, at) < 1.25);
  return post ? { do: 'scratch', at: post } : null;
}

function use(w: World, prompt: Prompt): void {
  const { hero, realm } = w;
  if (prompt.do === 'open') {
    const i = w.chests.findIndex((c) => c.at === prompt.at);
    const { gives } = realm.chests[i]!;
    w.chests[i]!.open = true;
    // One each. The gods buy in bulk.
    for (const h of w.heroes) {
      if ('weapon' in gives) {
        if (!h.weapons.includes(gives.weapon)) h.weapons.push(gives.weapon);
        // An archer keeps hold of the bow. Spares still make him stronger.
        if (h.role === 'sword' && !h.swing) h.weapon = gives.weapon;
      } else if (!h.relics.includes(gives.relic)) h.relics.push(gives.relic);
    }
    w.events.push({ type: 'chest', at: { ...prompt.at }, gives });
  } else if (prompt.do === 'talk') w.events.push({ type: 'talk', id: realm.people.find((p) => p.at === prompt.at)!.id });
  else if (prompt.do === 'scratch') {
    hero.hp = hero.maxHp;
    hero.sardines = pocketOf(hero);
    hero.landed = false;
    w.lastPost = prompt.at;
    w.events.push({ type: 'post', at: { ...prompt.at } });
  } else {
    w.phase = 'done';
    w.events.push({ type: 'leave' });
  }
}

/** The floor, going off. Only near the cat: nobody pays to heat the whole place. */
function stepTraps(w: World): void {
  for (const t of w.realm.traps) {
    const { r, warn, live, damage, by } = TRAPS[t.kind];
    if ((w.time + t.phase) % t.every >= DT || !w.heroes.some((h) => dist(t.at, h.at) < 14)) continue;
    zone(w, { look: t.kind, at: t.at, r, warn, live, damage, both: true, by });
  }
}

/** What each player picks up, and passes. */
function stepErrands(w: World, hero: Hero): void {
  const treat = w.treats.find((t) => dist(t.at, hero.at) < 0.9);
  if (treat) {
    w.treats.splice(w.treats.indexOf(treat), 1);
    for (const h of w.heroes) {
      h.treats += 1;
      h.maxHp = maxHpOf(h);
      if (!h.down) h.hp = Math.min(h.maxHp, h.hp + 30);
    }
    w.events.push({ type: 'treat', at: { ...treat.at }, count: w.realm.treats.length - w.treats.length, of: w.realm.treats.length });
    w.gainXp(18);
  }
  // Going past one is enough to remember it. Using it is what heals.
  const post = w.realm.posts.find((p) => p !== w.lastPost && dist(p, hero.at) < 3.2);
  if (post && !w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, hero.at) < 9)) {
    w.lastPost = post;
    w.events.push({ type: 'lit', at: { ...post } });
  }
  for (const p of w.pickups) {
    if (hero.sardines >= pocketOf(hero) || dist(p.at, hero.at) > 0.9) continue;
    p.age = Infinity;
    hero.sardines += 1;
    w.events.push({ type: 'pick', at: { ...p.at }, what: 'sardine' });
  }
  w.pickups = w.pickups.filter((p) => p.age < Infinity);
}

/** Nobody misses the story, and nobody gets locked out of a big fight. */
function gather(w: World, lead: Hero): void {
  for (const h of w.heroes) {
    if (h === lead || h.gone) continue;
    if (h.down) Object.assign(h, { down: false, up: 0, hp: Math.round(h.maxHp / 2) });
    if (dist(h.at, lead.at) < 6) continue;
    const from = { ...h.at };
    h.at = slide(w.terrain, { x: lead.at.x + (h.id % 2 ? -1.1 : 1.1), y: lead.at.y + 0.6 }, HERO.r);
    Object.assign(h, { prev: { ...h.at }, vel: { x: 0, y: 0 }, dash: null, safe: Math.max(h.safe, 1) });
    w.events.push({ type: 'blink', from, to: { ...h.at }, who: h.id });
  }
}

/** On the floor. Up again once a friend has stood over him for a bit, or by himself when it's gone quiet. */
function lieDown(w: World, hero: Hero): void {
  hero.prev = { ...hero.at };
  const help = w.heroes.some((h) => standing(h) && dist(h.at, hero.at) < 1.8);
  const quiet = !w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, hero.at) < 12);
  hero.up = Math.max(0, hero.up + DT * (help ? 1 : quiet ? 0.5 : -0.3));
  if (hero.up < PARTY.revive) return;
  Object.assign(hero, { down: false, up: 0, hp: Math.round(hero.maxHp * 0.5), safe: 1.6 });
  w.events.push({ type: 'revived', at: { ...hero.at } });
}

function stepPlaces(w: World): void {
  const crowd = w.heroes.filter(standing);
  const near = (at: Vec, r: number): Hero | undefined => crowd.find((h) => dist(h.at, at) < r);
  if (w.bossDown) w.sinceBoss += DT;
  for (const [room, wave] of w.waiting) {
    if (w.foes.some((f) => f.room === room && f.hp > 0)) continue;
    if (w.cast.some((f) => f.room === room && f.wave === wave + 1)) w.waiting.set(room, wave + 1);
    else w.waiting.delete(room);
    const late = w.cast.filter((f) => f.room === room && f.wave === wave);
    for (const f of late) {
      const foe = makeFoe(w, f.kind, f.at, room, f.elite ?? false, f.champion);
      w.foes.push(foe);
      foe.awake = true;
      foe.mode = 'stun';
      foe.t = 0.8;
    }
    w.events.push({ type: 'wave', spots: late.map((f) => f.at) });
  }
  for (const gate of w.gates) {
    if (gate.open || w.waiting.has(gate.room) || w.foes.some((f) => f.room === gate.room && f.hp > 0)) continue;
    gate.open = true;
    for (const s of gate.solids) s.on = false;
    w.events.push({ type: 'gate', at: { x: (gate.from.x + gate.to.x) / 2, y: (gate.from.y + gate.to.y) / 2 } });
  }
  for (const p of w.pickups) p.age += DT;

  // Stepping well inside the ring starts the fight, and shuts the way out.
  const rival = w.foes.find((f) => f.kind === 'duchess');
  const caller = rival && !rival.awake && rival.hp > 0 && near(rival.at, 6.5);
  if (caller) {
    gather(w, caller);
    rival.awake = true;
    rival.mode = 'recover';
    rival.t = 0.8;
    w.events.push({ type: 'bossWake', kind: 'duchess' });
  }
  const scene = w.scenes.find((s) => near(s.at, s.r));
  const first = scene && near(scene.at, scene.r)!;
  if (first && !w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, first.at) < 9)) {
    gather(w, first);
    w.scenes.splice(w.scenes.indexOf(scene), 1);
    w.events.push({ type: 'scene', id: scene.id });
  }
  const boss = w.foes.find((f) => f.room === 99);
  const brave = crowd.find((h) => inArena(w, h.at, 2));
  if (boss && !boss.awake && boss.hp > 0 && brave) {
    gather(w, brave);
    boss.awake = true;
    boss.mode = 'recover';
    boss.t = 1.2;
    boss.heading = angleTo(boss.at, brave.at);
    shutArena(w, true);
    w.events.push({ type: 'bossWake', kind: boss.kind as BossKind });
  }
}

/** Whoever's closest, though it won't change its mind over a step or two. */
function pickPrey(w: World, foe: Foe): Hero {
  let best = w.heroes[foe.prey]!;
  let least = standing(best) ? dist(best.at, foe.at) - 1.2 : Infinity;
  for (const h of w.heroes) {
    const d = standing(h) ? dist(h.at, foe.at) : Infinity;
    if (d >= least) continue;
    best = h;
    least = d;
  }
  foe.prey = best.id;
  return best;
}

/**
 * Moves everything on by one sixtieth of a second. Alone, pass what you're pressing. In company, pass a list for each
 * player: usually one frame, none if his haven't arrived yet, or two if he's catching up.
 */
export function step(w: World, input: InputFrame | InputFrame[][]): void {
  const pressed = Array.isArray(input) ? input : [[input]];
  w.events.length = 0;
  w.tick += 1;
  if (w.phase === 'down') {
    w.downFor += DT;
    if (w.downFor > 1.9) {
      if (w.hero.lives > 0) rise(w);
      else w.phase = 'over';
    }
    return;
  }
  if (w.phase !== 'playing') return;
  w.time += DT;
  w.deeds.seconds = w.time;

  const using = new Set<Hero>();
  for (const hero of w.heroes) {
    if (hero.gone) continue;
    as(w, hero, () => {
      if (hero.down) { lieDown(w, hero); return; }
      for (const frame of pressed[hero.id] ?? []) {
        stepHero(w, frame);
        if (frame.use) using.add(hero);
      }
    });
  }
  if (w.friend) stepFriend(w, w.friend);
  for (const foe of w.foes) if (foe.hp > 0) as(w, pickPrey(w, foe), () => (isBoss(foe) ? stepBoss : stepFoe)(w, foe));
  spreadOut(w);
  stepTraps(w);
  stepShots(w);
  stepZones(w);
  w.foes = w.foes.filter((f) => f.hp > 0 || f.room === 99);
  if (w.phase === 'playing') {
    for (const hero of w.heroes) if (standing(hero)) as(w, hero, () => stepErrands(w, hero));
    stepPlaces(w);
    for (const hero of w.heroes) {
      hero.prompt = standing(hero) ? findPrompt(w, hero) : null;
      if (using.has(hero) && hero.prompt) as(w, hero, () => use(w, hero.prompt!));
    }
  }
}

const BOON_IDS: BoonId[] = ['claws', 'fur', 'zoomies', 'grudge', 'snack', 'static', 'arms', 'finish', 'feet'];
const ONCE: BoonId[] = ['feet'];

/** Three different gifts to choose from. */
export function offerGifts(w: World, hero = w.hero): BoonId[] {
  const pool = BOON_IDS.filter((b) => !(ONCE.includes(b) && hero.boons[b] > 0) && hero.boons[b] < 4);
  const out: BoonId[] = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(w.random() * pool.length), 1)[0]!);
  return out;
}

export function takeGift(w: World, boon: BoonId, hero = w.hero): void {
  hero.boons[boon] += 1;
  hero.gifts -= 1;
  if (boon === 'fur') {
    hero.maxHp = maxHpOf(hero);
    hero.hp = Math.min(hero.maxHp, hero.hp + 25);
  }
  if (boon === 'snack') hero.sardines = Math.min(pocketOf(hero), hero.sardines + 1);
}

export function saveOf(hero: Hero): HeroSave {
  const { role, weapons, weapon, relics, treats, freed, friend, boons, level, xp, lives, sardines } = hero;
  return structuredClone({ role, weapons, weapon, relics, treats, freed, friend, boons, level, xp, lives, sardines });
}
