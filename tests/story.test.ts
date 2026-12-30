import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ORDER, realmOf } from '../src/content/realms.ts';
import { BOSSES_SAY, CHATS } from '../src/content/story.ts';

const plays = readFileSync('src/content/plays.ts', 'utf8');
const words = (line: string): number => line.split(/\s+/).filter(Boolean).length;

describe('the story', () => {
  it('has a scene written for every spot that asks for one', () => {
    for (const id of ORDER) for (const s of realmOf(id).scenes) expect(plays, s.id).toContain(`async ${s.id}(`);
  });

  it('gives everyone he can talk to something to say', () => {
    for (const id of ORDER) for (const p of realmOf(id).people) expect(CHATS[p.id]?.length, p.id).toBeGreaterThan(0);
  });

  it('never makes a speech', () => {
    const lines = [...Object.values(BOSSES_SAY).flatMap((b) => [...b.before, ...b.after].map(([, text]) => text)), ...Object.values(CHATS).flat(), ...[...plays.matchAll(/d\.say\([^,]+(?:\([^)]*\))?, (?:'([^']+)'|"([^"]+)")/g)].map((m) => m[1] ?? m[2]!)];
    expect(lines.length).toBeGreaterThan(50);
    for (const line of lines) expect(words(line), line).toBeLessThanOrEqual(6);
  });
});
