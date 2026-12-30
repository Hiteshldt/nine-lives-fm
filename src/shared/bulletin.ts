import * as z from 'zod';

/**
 * The contract between the bulletin writer and the game. The writer can be a person (content/bulletins.ts) or an AI
 * model behind the server function. The game trusts neither: everything goes through parseBulletin first.
 */

export const CHANGE_KINDS = ['extra_dog', 'closed_street', 'broken_sensor', 'helpful_witness'] as const;
export type ChangeKind = (typeof CHANGE_KINDS)[number];

/** What each kind of change may point at tomorrow. An empty list means that change isn't available. */
export type Tomorrow = Record<ChangeKind, string[]>;

export const LIMITS = { headline: 60, script: 620, line: 130, changes: 2 };

/** Plain spoken text only. It gets shown on screen and later read aloud, so no markup, links or control characters. */
const spoken = (min: number, max: number): z.ZodString =>
  z.string()
    .min(min)
    .max(max)
    .regex(/^[^<>{}[\]\\|`\p{Cc}]*$/u, 'has characters that cannot be read aloud')
    .regex(/^(?!.*(?:https?:|www\.|@\w)).*$/iu, 'has a link or a handle in it')
    .regex(/^\S(?:.*\S)?$/u, 'starts or ends with a space');

export const bulletinSchema = z.strictObject({
  headline: spoken(4, LIMITS.headline),
  script: spoken(60, LIMITS.script),
  changes: z.array(z.strictObject({
    kind: z.enum(CHANGE_KINDS),
    target: z.string().min(1).max(24),
    line: spoken(8, LIMITS.line),
  })).min(1).max(LIMITS.changes),
});

export type Bulletin = z.infer<typeof bulletinSchema>;
export type Change = Bulletin['changes'][number];
export type Parsed = { ok: true; bulletin: Bulletin } | { ok: false; problems: string[] };

/** Accepts JSON text or an object. Anything unexpected is refused whole, never patched up. */
export function parseBulletin(input: unknown, tomorrow: Tomorrow): Parsed {
  let value = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input);
    } catch {
      return { ok: false, problems: ['not valid JSON'] };
    }
  }
  const checked = bulletinSchema.safeParse(value);
  if (!checked.success) return { ok: false, problems: checked.error.issues.map((i) => `${i.path.join('.') || 'bulletin'}: ${i.message}`) };

  const { changes } = checked.data;
  const problems: string[] = [];
  for (const [i, change] of changes.entries()) {
    if (!tomorrow[change.kind].includes(change.target)) problems.push(`changes.${i}: "${change.target}" can't have ${change.kind} tomorrow`);
    if (changes.findIndex((c) => c.kind === change.kind) !== i) problems.push(`changes.${i}: ${change.kind} is listed twice`);
  }
  return problems.length > 0 ? { ok: false, problems } : { ok: true, bulletin: checked.data };
}
