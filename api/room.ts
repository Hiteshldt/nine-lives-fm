import { getCache } from '@vercel/functions';
import { z } from 'zod';

/**
 * The front desk. Two browsers can only talk directly once each knows how to reach the other, so this passes one note
 * each way and then it's out of the picture: no game traffic, no accounts, and nothing kept for more than ten minutes.
 */
const KEEP = 600;
const GUESTS = [1, 2] as const;
/** Limits for every ten minutes: rooms and knocks from one address, and rooms from everyone together. */
const LIMIT = { opens: 12, knocks: 40, everyone: 150 };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const code = z.string().regex(/^[A-HJ-NP-Z]{4}$/);
const key = z.string().min(16).max(64);
const slot = z.union([z.literal(1), z.literal(2)]);
/** A browser's description of how to reach it. Always starts the same way, and never this long. */
const note = z.string().max(7000).startsWith('v=0');
const Ask = z.discriminatedUnion('do', [
  z.object({ do: z.literal('open') }),
  z.object({ do: z.literal('knock'), code, offer: note }),
  z.object({ do: z.literal('knocks'), code, key }),
  z.object({ do: z.literal('let-in'), code, key, slot, answer: note }),
  z.object({ do: z.literal('free'), code, key, slot }),
  z.object({ do: z.literal('reply'), code, key, slot }),
  z.object({ do: z.literal('shut'), code, key }),
]);

interface RoomNote { key: string }
interface KnockNote { key: string; offer: string }

const cache = getCache({ namespace: 'tuna' });
const read = async <T>(name: string): Promise<T | null> => ((await cache.get(name)) as T | null | undefined) ?? null;
const write = (name: string, value: unknown): Promise<void> => cache.set(name, value, { ttl: KEEP, name: name.split(':')[0]! });
const say = (status: number, body: unknown = {}): Response => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const secret = (): string => crypto.randomUUID().replaceAll('-', '');
const newCode = (): string => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');

/** Counts something, and says whether it's happened too often. Two at the same instant may count as one, which is fine. */
async function tooMany(name: string, most: number): Promise<boolean> {
  const window = Math.floor(Date.now() / (KEEP * 1000));
  const count = (await read<number>(`count:${name}:${window}`)) ?? 0;
  if (count >= most) return true;
  await write(`count:${name}:${window}`, count + 1);
  return false;
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return say(403);
  const text = await request.text();
  if (text.length > 9000) return say(413);
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return say(400); }
  const parsed = Ask.safeParse(raw);
  if (!parsed.success) return say(400);
  const ask = parsed.data;
  const from = (request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for') ?? 'here').split(',')[0]!.trim();

  if (ask.do === 'open') {
    if (await tooMany(`open:${from}`, LIMIT.opens) || await tooMany('everyone', LIMIT.everyone)) return say(429);
    for (let tries = 0; tries < 6; tries++) {
      const name = newCode();
      if (await read(`room:${name}`)) continue;
      const room: RoomNote = { key: secret() };
      await write(`room:${name}`, room);
      return say(200, { code: name, key: room.key });
    }
    return say(429);
  }

  const room = await read<RoomNote>(`room:${ask.code}`);
  if (ask.do === 'knock') {
    if (await tooMany(`knock:${from}`, LIMIT.knocks)) return say(429);
    if (!room) return say(404);
    for (const n of GUESTS) {
      if (await read(`knock:${ask.code}:${n}`)) continue;
      const mine: KnockNote = { key: secret(), offer: ask.offer };
      await write(`knock:${ask.code}:${n}`, mine);
      return say(200, { slot: n, key: mine.key });
    }
    return say(409);
  }
  if (ask.do === 'reply') {
    const mine = await read<KnockNote>(`knock:${ask.code}:${ask.slot}`);
    if (!mine || mine.key !== ask.key) return say(404);
    return say(200, { answer: await read<string>(`answer:${ask.code}:${ask.slot}`) });
  }

  // From here on, only the host.
  if (!room || room.key !== ask.key) return say(404);
  if (ask.do === 'knocks') {
    const guests = [];
    for (const n of GUESTS) {
      const [waiting, answered] = await Promise.all([read<KnockNote>(`knock:${ask.code}:${n}`), read(`answer:${ask.code}:${n}`)]);
      if (waiting && !answered) guests.push({ slot: n, offer: waiting.offer });
    }
    return say(200, { guests });
  }
  if (ask.do === 'let-in') await write(`answer:${ask.code}:${ask.slot}`, ask.answer);
  if (ask.do === 'free') await Promise.all([cache.delete(`knock:${ask.code}:${ask.slot}`), cache.delete(`answer:${ask.code}:${ask.slot}`)]);
  if (ask.do === 'shut') await cache.delete(`room:${ask.code}`);
  return say(200);
}
