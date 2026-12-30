import { ORDER } from '../content/realms.ts';
import type { HeroSave } from '../sim/hero.ts';
import { PARTY, ROLES } from '../sim/tuning.ts';
import type { BoonId, Difficulty, OmenKind, RealmId, Role, SimEvent } from '../sim/types.ts';
import type { Mark } from '../sim/world.ts';
import type { Verse } from '../shared/verse.ts';
import { Desk } from './desk.ts';
import { Link } from './link.ts';
import { freeSeat, knock, knocks, letIn, openRoom, replyTo, RoomError, shutRoom, type Room } from './rooms.ts';
import type { Press, Snap } from './wire.ts';

/** Everything a guest needs to build the same world as the host. */
export interface Setup {
  realm: RealmId;
  difficulty: Difficulty;
  omens: OmenKind[];
  seed: number;
  party: HeroSave[];
  me: number;
  mark: Mark | null;
  opening: boolean;
}
export interface Facts { seconds: number; felled: number; deaths: number; vases: number; treats: number; kittens: number }

/** What the host says out loud. All of it arrives, and in order. */
export type HostWord =
  | { k: 'seats'; seats: (Role | null)[]; you: number }
  | { k: 'go'; setup: Setup }
  | { k: 'news'; e: SimEvent[] }
  | { k: 'on' }
  | { k: 'begin' }
  | { k: 'end'; verse: Verse; facts: Facts }
  | { k: 'gifts'; list: BoonId[] }
  | { k: 'map'; verse: Verse; facts: Facts; from: RealmId }
  | { k: 'over' };
type GuestWord = { k: 'role'; role: Role } | { k: 'pick'; boon: BoonId } | { k: 'ready' };

const later = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
/** The front desk forgets a room after ten minutes, so it's swapped for a fresh one before that. Then, if nobody ever comes, it shuts. */
const FRESH_FOR = 9;
const GIVE_UP = 3;

interface Chair { link: Link; role: Role; ready: boolean; /** Which player he is in the world being played. */ hero: number; /** He's got the picture up and is waiting to start. */ set: boolean }

/** The host's end: the room, the friends in it, and the desk where their buttons arrive. */
export class HostParty {
  code = '';
  desk = new Desk([]);
  onSeats: () => void = () => {};
  onPick: (hero: number, boon: BoonId) => void = () => {};
  onLeft: (hero: number) => void = () => {};
  onExpired: () => void = () => {};
  private readonly chairs = new Map<number, Chair>();
  private room: Room | null = null;
  private looking = false;
  role: Role;

  constructor(role: Role) {
    this.role = role;
  }

  async open(): Promise<void> {
    this.room = await openRoom();
    this.code = this.room.code;
    this.looking = true;
    void this.lookOut();
  }

  /** The host first, then whoever's in the other two seats. */
  get seats(): (Role | null)[] {
    return [this.role, ...Array.from({ length: PARTY.most - 1 }, (_, i) => { const c = this.chairs.get(i + 1); return c?.ready ? c.role : null; })];
  }

  private async lookOut(): Promise<void> {
    let since = Date.now(), rooms = 1;
    while (this.looking && this.room) {
      if (Date.now() - since > FRESH_FOR * 60_000) {
        if (rooms >= GIVE_UP) { if (this.chairs.size === 0) this.onExpired(); return; }
        try {
          this.room = await openRoom();
          this.code = this.room.code;
          since = Date.now();
          rooms += 1;
          this.onSeats();
        } catch { await later(5000); }
        continue;
      }
      // A knock is answered quickly to begin with. After a minute there's less of a hurry.
      await later(Date.now() - since < 60_000 ? 1300 : 3000);
      if (!this.looking || this.chairs.size >= PARTY.most - 1) continue;
      try {
        for (const { slot, offer } of (await knocks(this.room)).guests) if (!this.chairs.has(slot)) void this.welcome(slot, offer);
      } catch { /* The desk may be back in a moment. */ }
    }
  }

  private async welcome(slot: number, offer: string): Promise<void> {
    const link = new Link(), chair: Chair = { link, role: 'sword', ready: false, hero: 0, set: false };
    this.chairs.set(slot, chair);
    link.onOpen = () => { chair.ready = true; this.tellSeats(); };
    link.onMessage = (m) => this.hear(chair, m);
    link.onClose = () => {
      if (this.chairs.get(slot) !== chair) return;
      this.chairs.delete(slot);
      if (this.room && this.looking) freeSeat(this.room, slot).catch(() => {});
      if (chair.hero > 0) { this.desk.leave(chair.hero); this.onLeft(chair.hero); }
      this.tellSeats();
    };
    try {
      await letIn(this.room!, slot, await link.answer(offer));
      await later(15_000);
      if (!chair.ready) link.close();
    } catch { link.close(); }
  }

  private hear(chair: Chair, raw: unknown): void {
    const m = raw as { i?: unknown; k?: string; role?: string; boon?: string } | null;
    if (typeof m !== 'object' || m === null) return;
    if (m.i !== undefined) { if (chair.hero > 0) this.desk.hear(chair.hero, m.i); return; }
    if (m.k === 'role' && m.role && m.role in ROLES && chair.hero === 0) { chair.role = m.role as Role; this.tellSeats(); }
    if (m.k === 'ready') chair.set = true;
    if (m.k === 'pick' && typeof m.boon === 'string' && chair.hero > 0) this.onPick(chair.hero, m.boon as BoonId);
  }

  setRole(role: Role): void {
    this.role = role;
    this.tellSeats();
  }

  tellSeats(): void {
    for (const [slot, c] of this.chairs) if (c.ready) c.link.sure({ k: 'seats', seats: this.seats, you: slot } satisfies HostWord);
    this.onSeats();
  }

  /** Shuts the door and gives everyone who's here a number. Returns their roles, host first. */
  seat(): Role[] {
    this.looking = false;
    if (this.room) shutRoom(this.room).catch(() => {});
    this.room = null;
    for (const [slot, c] of this.chairs) if (!c.ready) { this.chairs.delete(slot); c.link.close(); }
    [...this.chairs.values()].forEach((c, i) => { c.hero = i + 1; c.set = false; });
    this.desk = new Desk([...this.chairs.values()].map((c) => c.hero));
    return [this.role, ...[...this.chairs.values()].map((c) => c.role)];
  }

  /** Waits until everyone has the next world loaded, but not for ever. */
  async everyoneReady(most: number): Promise<void> {
    const until = Date.now() + most;
    while (Date.now() < until && [...this.chairs.values()].some((c) => !c.set)) await later(60);
    for (const c of this.chairs.values()) c.set = false;
  }

  /** Which of the players in the last world are still here, by number. */
  get present(): number[] {
    return [0, ...[...this.chairs.values()].map((c) => c.hero)];
  }

  tell(word: HostWord): void {
    for (const c of this.chairs.values()) c.link.sure(word);
  }

  tellOne(hero: number, word: HostWord): void {
    [...this.chairs.values()].find((c) => c.hero === hero)?.link.sure(word);
  }

  show(snaps: [number, Snap][]): void {
    for (const c of this.chairs.values()) { const mine = snaps.find(([id]) => id === c.hero); if (mine) c.link.quick({ s: mine[1] }); }
  }

  /** Nothing's moving at the moment, but we're still here. */
  rest(tick: number): void {
    for (const c of this.chairs.values()) c.link.quick({ rest: tick });
  }

  close(): void {
    this.looking = false;
    if (this.room) shutRoom(this.room).catch(() => {});
    this.room = null;
    this.onSeats = this.onLeft = this.onExpired = () => {};
    for (const c of [...this.chairs.values()]) c.link.close();
    this.chairs.clear();
  }
}

/** The host is trusted to run the game, but not to send nonsense. */
function sensible(word: HostWord): boolean {
  if (word.k === 'seats') return Array.isArray(word.seats) && word.seats.length <= PARTY.most && word.seats.every((r) => r === null || r in ROLES);
  if (word.k !== 'go') return true;
  const { realm, party, me } = word.setup;
  return ORDER.includes(realm) && Array.isArray(party) && party.length <= PARTY.most && party.every((h) => h.role in ROLES) && party[me] !== undefined;
}

/** A guest's end: one line, to the host. */
export class GuestParty {
  onWord: (word: HostWord) => void = () => {};
  onSnap: (snap: Snap) => void = () => {};
  onRest: (tick: number) => void = () => {};
  onLost: () => void = () => {};
  /** When the host was last heard from. */
  heard = Date.now();
  private readonly link = new Link();

  /** Knocks, waits to be let in, and says what kind of cat this is. */
  async join(code: string, role: Role): Promise<void> {
    const { link } = this;
    const open = new Promise<void>((done, fail) => { link.onOpen = done; link.onClose = () => fail(new RoomError('offline')); });
    // Handled below. This stops the browser grumbling if it fails before then.
    open.catch(() => {});
    link.onMessage = (raw) => {
      const m = raw as { s?: Snap; rest?: number; k?: string };
      this.heard = Date.now();
      if (m.s) this.onSnap(m.s);
      else if (m.rest !== undefined) this.onRest(m.rest);
      else if (m.k && sensible(m as HostWord)) this.onWord(m as HostWord);
    };
    try {
      const { slot, key } = await knock(code, await link.offer());
      let answer: string | null = null;
      for (let tries = 0; tries < 24 && !answer; tries++) {
        await later(700);
        answer = (await replyTo(code, slot, key)).answer;
      }
      if (!answer) throw new RoomError('gone');
      await link.accept(answer);
      await Promise.race([open, later(12_000).then(() => { throw new RoomError('offline'); })]);
    } catch (e) {
      link.onClose = () => {};
      link.close();
      throw e;
    }
    link.onClose = () => this.onLost();
    this.say({ k: 'role', role });
  }

  say(word: GuestWord): void {
    this.link.sure(word);
  }

  press(recent: Press[]): void {
    this.link.quick({ i: recent });
  }

  close(): void {
    this.onLost = () => {};
    this.link.close();
  }
}
