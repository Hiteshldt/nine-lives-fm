import { describe, expect, it } from 'vitest';
import { POST } from '../api/room.ts';
import { ORDER, realmOf } from '../src/content/realms.ts';
import { Desk } from '../src/net/desk.ts';
import { Echo, isNews } from '../src/net/echo.ts';
import { readPress, type Press, type Snap } from '../src/net/wire.ts';
import { dist } from '../src/sim/geometry.ts';
import { newSave } from '../src/sim/hero.ts';
import { DT, PARTY } from '../src/sim/tuning.ts';
import { NO_INPUT, type InputFrame, type SimEvent } from '../src/sim/types.ts';
import { createWorld, step, type World } from '../src/sim/world.ts';
import { Bot } from '../tools/bot/bot.ts';

/** Two or three copies of the same game, with a slow and leaky wire between them. */
function table(roles: ('sword' | 'bow' | 'mage')[], lag = 4, loss = 0.1): { host: World; guests: Echo[]; run: (seconds: number, press: (id: number, t: number) => InputFrame, each?: () => void) => void; heard: SimEvent[][] } {
  const party = roles.map((r) => newSave(r)), options = { party, seed: 5 } as const;
  const host = createWorld(realmOf('ruins'), options);
  const guests = roles.slice(1).map((_, i) => new Echo(createWorld(realmOf('ruins'), { ...options, me: i + 1 })));
  const desk = new Desk(guests.map((_, i) => i + 1));
  const heard: SimEvent[][] = roles.map(() => []);
  let tick = 0, dice = 7;
  const lost = (): boolean => ((dice = (dice * 1103515245 + 12345) % 2147483648) / 2147483648) < loss;
  const post: { at: number; go: () => void }[] = [];
  const send = (go: () => void, sure = false): void => { if (sure || !lost()) post.push({ at: tick + lag, go }); };
  return {
    host, guests, heard,
    run(seconds, press, each) {
      for (let t = 0; t < seconds; t += DT) {
        tick += 1;
        for (const p of post.filter((q) => q.at <= tick)) { p.go(); post.splice(post.indexOf(p), 1); }
        guests.forEach((g, i) => { g.step(press(i + 1, t)); const note: Press[] = JSON.parse(JSON.stringify(g.recent)); if (tick % 2 === 0) send(() => desk.hear(i + 1, note)); });
        step(host, desk.deal(press(0, t)));
        heard[0]!.push(...host.events);
        const { news, snaps } = desk.after(host, () => host.realm.boss.at);
        for (const [id, snap] of snaps) { const note = JSON.stringify(snap); send(() => guests[id - 1]!.accept(JSON.parse(note) as Snap)); }
        if (news.length > 0) { const note = JSON.stringify(news); guests.forEach((_, i) => send(() => heard[i + 1]!.push(...(JSON.parse(note) as SimEvent[]).filter((e) => isNews(e, i + 1))), true)); }
        each?.();
      }
    },
  };
}
const walk = (x: number, y: number): InputFrame => ({ ...NO_INPUT, x, y });

describe('playing together', () => {
  it('keeps a guest where the host thinks he is, over a slow and leaky wire', () => {
    const { host, guests, run } = table(['sword', 'bow', 'mage'], 6, 0.15);
    for (const w of [host, guests[0]!.w, guests[1]!.w]) w.scenes = [];
    let worst = 0;
    run(8, (id, t) => (id === 0 ? NO_INPUT : { ...walk(Math.cos(t * 1.3 + id), Math.sin(t * 0.9)), dash: Math.round(t * 60) % 70 === 0 }));
    run(1.5, () => NO_INPUT, () => { worst = Math.max(...guests.map((g, i) => dist(g.w.hero.at, host.heroes[i + 1]!.at))); });
    expect(worst).toBeLessThan(0.05);
    // And everyone else is where he last heard they were.
    expect(dist(guests[0]!.w.heroes[2]!.at, host.heroes[2]!.at)).toBeLessThan(0.1);
  });

  it('moves a guest straight away, without waiting to be told', () => {
    const { guests, run } = table(['sword', 'bow'], 20, 0);
    const from = { ...guests[0]!.w.hero.at };
    run(0.25, (id) => (id === 1 ? walk(1, 0) : NO_INPUT));
    expect(dist(from, guests[0]!.w.hero.at)).toBeGreaterThan(0.5);
  });

  it('lets a guest win a fight, and shows everybody the same one', () => {
    const { host, guests, heard, run } = table(['sword', 'bow'], 4, 0.05);
    const g = guests[0]!;
    // He walks to the first crowd and shoots at whatever he can see. The host stays in bed.
    const bot = new Bot(host, 1, 5, 1);
    for (const h of host.heroes) h.maxHp = h.hp = 5000;
    run(40, (id) => (id === 1 ? bot.press() : NO_INPUT));
    const felled = heard[0]!.filter((e) => e.type === 'foeDown').length;
    expect(felled).toBeGreaterThan(4);
    expect(heard[1]!.filter((e) => e.type === 'foeDown').length).toBeGreaterThanOrEqual(felled - 2);
    run(0.5, () => NO_INPUT);
    expect(g.w.hero.xp).toBe(host.heroes[1]!.xp);
    expect(g.w.gates.map((q) => q.open)).toEqual(host.gates.map((q) => q.open));
    const near = host.foes.filter((f) => f.hp > 0 && dist(f.at, host.heroes[1]!.at) < 20);
    for (const f of near) expect(dist(g.w.foes.find((q) => q.id === f.id)!.at, f.at)).toBeLessThan(1);
  });

  it('does not tell a guest about his own swings twice', () => {
    expect(isNews({ type: 'dash', at: { x: 0, y: 0 }, angle: 0, who: 1 }, 1)).toBe(false);
    expect(isNews({ type: 'dash', at: { x: 0, y: 0 }, angle: 0, who: 2 }, 1)).toBe(true);
    expect(isNews({ type: 'hurtHero', at: { x: 0, y: 0 }, amount: 3, by: 'a pot', who: 1 }, 1)).toBe(true);
  });

  it('does not trust buttons that arrive over the wire', () => {
    expect(readPress([4, 9, -9, null, 1])!.frame).toMatchObject({ x: 1, y: -1, attack: true, dash: false });
    for (const bad of [null, 'x', [], [1, 2], [1, NaN, 0, null, 0], [1, '1', 0, null, 0], [1, 0, 0, 'up', 0], [Infinity, 0, 0, null, 0]]) expect(readPress(bad)).toBeNull();
    const desk = new Desk([1]);
    desk.hear(1, Array.from({ length: 5000 }, (_, i) => [i + 1, 1, 0, null, 0]));
    desk.hear(2, [[1, 1, 0, null, 0]]);
    expect(desk.deal(NO_INPUT)[1]!.length).toBeLessThanOrEqual(2);
  });

  it('gets tougher for every extra cat', () => {
    for (const id of ORDER) {
      const [one, two, three] = [1, 2, 3].map((n) => createWorld(realmOf(id), { party: Array.from({ length: n }, () => newSave()), seed: 3 })) as [World, World, World];
      expect(two.cast.length).toBeGreaterThan(one.cast.length * 1.3);
      expect(three.cast.length).toBeGreaterThan(two.cast.length * 1.2);
      const boss = (w: World): number => w.foes.find((f) => f.room === 99)!.maxHp;
      expect(boss(three)).toBeGreaterThan(boss(two));
      expect(boss(two)).toBeGreaterThan(boss(one) * 1.5);
      expect(new Set(three.cast.map((f) => f.kind)).size).toBeGreaterThan(new Set(one.cast.map((f) => f.kind)).size);
    }
  });
});

describe('a friend on the floor', () => {
  const pair = (): World => { const w = createWorld(realmOf('ruins'), { party: [newSave(), newSave('mage')], seed: 2 }); w.foes = []; w.scenes = []; return w; };
  const wait = (w: World, seconds: number, seen: SimEvent[] = []): SimEvent[] => { for (let t = 0; t < seconds; t += DT) { step(w, [[NO_INPUT], [NO_INPUT]]); seen.push(...w.events); } return seen; };

  it('can be helped up by standing next to him', () => {
    const w = pair();
    w.hero = w.heroes[1]!;
    w.onHeroDown('a test');
    w.hero = w.heroes[0]!;
    expect(w.heroes[1]!.down).toBe(true);
    expect(w.phase).toBe('playing');
    const seen = wait(w, PARTY.revive + 0.3);
    expect(w.heroes[1]!.down).toBe(false);
    expect(w.heroes[1]!.hp).toBeGreaterThan(0);
    expect(seen.some((e) => e.type === 'revived' && e.who === 1)).toBe(true);
    expect(w.heroes[0]!.lives).toBe(9);
  });

  it('costs a life only when everyone is down', () => {
    const w = pair();
    for (const h of w.heroes) { w.hero = h; w.onHeroDown('a test'); }
    w.hero = w.heroes[0]!;
    expect(w.phase).toBe('down');
    wait(w, 2.5);
    expect(w.phase).toBe('playing');
    expect(w.heroes.map((h) => [h.lives, h.down, h.hp === h.maxHp])).toEqual([[8, false, true], [8, false, true]]);
  });
});

describe('the front desk', () => {
  let from = 0;
  const ask = async (body: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: Record<string, unknown> }> => {
    const reply = await POST(new Request('http://tuna.test/api/room', { method: 'POST', headers: { host: 'tuna.test', 'x-real-ip': `10.0.0.${from}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
    return { status: reply.status, body: (await reply.json()) as Record<string, unknown> };
  };

  it('introduces two friends, and has no chair for a fourth', async () => {
    from += 1;
    const { body: room } = await ask({ do: 'open' });
    expect(room['code']).toMatch(/^[A-HJ-NP-Z]{4}$/);
    const first = await ask({ do: 'knock', code: room['code'], offer: 'v=0 one' });
    const second = await ask({ do: 'knock', code: room['code'], offer: 'v=0 two' });
    expect([first.body['slot'], second.body['slot']]).toEqual([1, 2]);
    expect((await ask({ do: 'knock', code: room['code'], offer: 'v=0 three' })).status).toBe(409);
    expect((await ask({ do: 'knocks', ...room })).body['guests']).toEqual([{ slot: 1, offer: 'v=0 one' }, { slot: 2, offer: 'v=0 two' }]);
    const mine = { do: 'reply', code: room['code'], slot: 1, key: first.body['key'] };
    expect((await ask(mine)).body['answer']).toBeNull();
    await ask({ do: 'let-in', ...room, slot: 1, answer: 'v=0 hello' });
    expect((await ask(mine)).body['answer']).toBe('v=0 hello');
    expect((await ask({ do: 'knocks', ...room })).body['guests']).toHaveLength(1);
    await ask({ do: 'free', ...room, slot: 1 });
    expect((await ask({ do: 'knock', code: room['code'], offer: 'v=0 four' })).body['slot']).toBe(1);
    await ask({ do: 'shut', ...room });
    expect((await ask({ do: 'knock', code: room['code'], offer: 'v=0 late' })).status).toBe(404);
  });

  it('only listens to the people it should', async () => {
    from += 1;
    const { body: room } = await ask({ do: 'open' });
    const nosy = { code: room['code'], key: 'x'.repeat(32) };
    for (const what of ['knocks', 'shut']) expect((await ask({ do: what, ...nosy })).status).toBe(404);
    expect((await ask({ do: 'open' }, { origin: 'https://elsewhere.test' })).status).toBe(403);
    expect((await ask('{nonsense')).status).toBe(400);
    expect((await ask({ do: 'knock', code: room['code'], offer: 'not a note' })).status).toBe(400);
    expect((await ask({ do: 'knock', code: room['code'], offer: `v=0${'x'.repeat(9000)}` })).status).toBe(413);
  });

  it('stops somebody who keeps opening rooms', async () => {
    from += 1;
    const codes = [];
    for (let i = 0; i < 14; i++) codes.push((await ask({ do: 'open' })).status);
    expect(codes.filter((s) => s === 200)).toHaveLength(12);
    expect(codes.at(-1)).toBe(429);
  });
});
