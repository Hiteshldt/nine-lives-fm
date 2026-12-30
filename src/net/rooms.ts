/** What can go wrong at the front desk. */
export type Trouble = 'full' | 'gone' | 'busy' | 'offline';
export class RoomError extends Error {
  readonly why: Trouble;
  constructor(why: Trouble) {
    super(why);
    this.why = why;
  }
}

/** The front desk only introduces people. Once two browsers have met, it isn't involved. */
async function ask<T>(body: Record<string, unknown>): Promise<T> {
  let reply: Response;
  try {
    reply = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new RoomError('offline');
  }
  if (reply.ok) return (await reply.json()) as T;
  throw new RoomError(({ 404: 'gone', 409: 'full', 429: 'busy' } as Record<number, Trouble>)[reply.status] ?? 'offline');
}

export interface Room { code: string; key: string }
export const openRoom = (): Promise<Room> => ask({ do: 'open' });
/** Anyone at the door who hasn't been let in yet. */
export const knocks = (room: Room): Promise<{ guests: { slot: number; offer: string }[] }> => ask({ do: 'knocks', ...room });
export const letIn = (room: Room, slot: number, answer: string): Promise<unknown> => ask({ do: 'let-in', ...room, slot, answer });
export const freeSeat = (room: Room, slot: number): Promise<unknown> => ask({ do: 'free', ...room, slot });
export const shutRoom = (room: Room): Promise<unknown> => ask({ do: 'shut', ...room });
export const knock = (code: string, offer: string): Promise<{ slot: number; key: string }> => ask({ do: 'knock', code, offer });
export const replyTo = (code: string, slot: number, key: string): Promise<{ answer: string | null }> => ask({ do: 'reply', code, slot, key });

export const CODE = /^[A-HJ-NP-Z]{4}$/;
export const tidyCode = (text: string): string => text.toUpperCase().replace(/[^A-Z]/g, '').replace(/[IO]/g, '').slice(0, 4);
