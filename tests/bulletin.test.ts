import { describe, expect, it } from 'vitest';
import { writtenBulletin } from '../src/content/bulletins.ts';
import { LIMITS, parseBulletin, type Bulletin, type Tomorrow } from '../src/shared/bulletin.ts';
import { newNightLog, type NightLog } from '../src/sim/nightLog.ts';
import type { NoiseKind, PropKind, Surface } from '../src/sim/types.ts';

const tomorrow: Tomorrow = { extra_dog: ['street', 'yard'], closed_street: ['alley'], broken_sensor: ['L1', 'L2'], helpful_witness: ['pub'] };

const good = (): Bulletin => ({
  headline: 'Aerial stolen',
  script: 'Good evening. An aerial is missing, and the thief is described as handsome. More on this as I invent it.',
  changes: [{ kind: 'broken_sensor', target: 'L1', line: 'Lamppost L1 is out of order.' }],
});

const problems = (value: unknown): string => {
  const result = parseBulletin(value, tomorrow);
  return result.ok ? '' : result.problems.join('; ');
};

describe('parseBulletin accepts', () => {
  it('a correct bulletin, as an object or as JSON text', () => {
    expect(parseBulletin(good(), tomorrow)).toEqual({ ok: true, bulletin: good() });
    expect(parseBulletin(JSON.stringify(good()), tomorrow)).toEqual({ ok: true, bulletin: good() });
  });

  it('two different changes', () => {
    const b = good();
    b.changes.push({ kind: 'extra_dog', target: 'yard', line: 'Gravy has a colleague tonight.' });
    expect(problems(b)).toBe('');
  });

  it('accents, quotes and dashes that people really use', () => {
    expect(problems({ ...good(), headline: 'Café owner: “not my gnome” – it was' })).toBe('');
  });
});

describe('parseBulletin refuses', () => {
  const cases: [string, unknown, RegExp][] = [
    ['text that is not JSON', 'Good evening!', /not valid JSON/],
    ['JSON wrapped in a code fence', `\`\`\`json\n${JSON.stringify(good())}\n\`\`\``, /not valid JSON/],
    ['JSON with chatter after it', `${JSON.stringify(good())} Hope that helps!`, /not valid JSON/],
    ['null', null, /expected object/],
    ['a list', [good()], /expected object/],
    ['a missing headline', { ...good(), headline: undefined }, /headline/],
    ['an extra field', { ...good(), lives: 99 }, /lives|unrecognized/i],
    ['an extra field inside a change', { ...good(), changes: [{ ...good().changes[0], damage: 5 }] }, /damage|unrecognized/i],
    ['no changes', { ...good(), changes: [] }, /changes/],
    ['three changes', { ...good(), changes: [1, 2, 3].map(() => good().changes[0]) }, /changes/],
    ['a change that is not on the list', { ...good(), changes: [{ kind: 'release_tiger', target: 'yard', line: 'There is a tiger now.' }] }, /changes\.0\.kind/],
    ['a lamppost that does not exist', { ...good(), changes: [{ kind: 'broken_sensor', target: 'L9', line: 'Lamppost L9 is broken.' }] }, /"L9" can't have broken_sensor/],
    ['a real target for the wrong kind of change', { ...good(), changes: [{ kind: 'extra_dog', target: 'L1', line: 'There is a dog on L1.' }] }, /can't have extra_dog/],
    ['the same change twice', { ...good(), changes: [good().changes[0], { ...good().changes[0], target: 'L2' }] }, /listed twice/],
    ['a script that is too long', { ...good(), script: 'a'.repeat(LIMITS.script + 1) }, /script/],
    ['a script that is barely there', { ...good(), script: 'Hello.' }, /script/],
    ['HTML', { ...good(), headline: '<img src=x onerror=alert(1)>' }, /read aloud/],
    ['a link', { ...good(), script: `${good().script} Visit https://example.com now.` }, /link/],
    ['line breaks', { ...good(), headline: 'Aerial\nstolen' }, /read aloud/],
    ['a number where text should be', { ...good(), headline: 42 }, /headline/],
  ];
  it.each(cases)('%s', (_name, value, reason) => {
    expect(problems(value)).toMatch(reason);
  });
});

describe('the written bulletin', () => {
  const kinds: NoiseKind[] = ['walk', 'sprint', 'land', 'twang', 'pot', 'bottles', 'gnome'];
  const surfaces: Surface[] = ['grass', 'soil', 'stone', 'tarmac', 'cobble', 'planks', 'gravel', 'leaves'];
  const lamps: Tomorrow = { extra_dog: [], closed_street: [], broken_sensor: ['L1', 'L2', 'L3', 'L4'], helpful_witness: [] };

  it('passes the same checks as an AI one, whatever happened that night', () => {
    const nights: NightLog[] = [newNightLog(1, 'aerial')];
    for (const kind of kinds) {
      for (const surface of surfaces) {
        for (const knocked of [[], ['gnome'], ['pot', 'bottles', 'gnome']] as PropKind[][]) {
          for (const chases of [0, 2]) {
            nights.push({ ...newNightLog(1, 'aerial'), loudest: { kind, surface, db: 55.4, lamp: 'L3' }, knocked, chases, lampAlerts: chases ? ['L4'] : [] });
          }
        }
      }
    }
    for (const night of nights) {
      const result = parseBulletin(writtenBulletin(night), lamps);
      expect(result.ok ? [] : result.problems).toEqual([]);
    }
  });

  it('reports what really happened', () => {
    const log: NightLog = { ...newNightLog(1, 'aerial'), loudest: { kind: 'sprint', surface: 'cobble', db: 51.4, lamp: 'L2' }, knocked: ['gnome'], lampAlerts: ['L2'] };
    const b = writtenBulletin(log);
    expect(b.script).toContain('Lamppost L2 recorded sprinting on cobbles at 51 decibels');
    expect(b.script).toContain('gnome');
    expect(b.changes[0]).toMatchObject({ kind: 'broken_sensor', target: 'L2' });
  });
});
