import type { Rating } from '../sim/rating.ts';
import type { Cause, NoiseKind, PropKind, SimEvent, Surface } from '../sim/types.ts';

// Every word the player reads that isn't part of a bulletin.

const UNDERFOOT: Record<Surface, string> = {
  grass: 'grass', soil: 'soil', stone: 'paving', tarmac: 'tarmac', cobble: 'cobbles', planks: 'planks', gravel: 'gravel', leaves: 'dry leaves',
};
const THINGS: Record<PropKind | 'twang', string> = { pot: 'a flowerpot', bottles: 'milk bottles', gnome: 'a garden gnome', twang: 'an aerial coming loose' };

/** Reads as something a sensor would write down: "sprinting on cobbles". */
export function noiseName({ kind, surface }: { kind: NoiseKind; surface: Surface }): string {
  switch (kind) {
    case 'walk': return `footsteps on ${UNDERFOOT[surface]}`;
    case 'sprint': return `sprinting on ${UNDERFOOT[surface]}`;
    case 'land': return `a heavy landing on ${UNDERFOOT[surface]}`;
    default: return THINGS[kind];
  }
}

const metres = (m: number): string => `${Math.max(1, Math.round(m))} m`;

/** One line for the dashboard, or null if the event isn't worth a line. */
export function newsLine(event: SimEvent): { text: string; tone: 'plain' | 'warn' | 'bad' } | null {
  switch (event.type) {
    case 'lampListening': return { text: `${event.lamp} can hear ${noiseName(event.heard)}.`, tone: 'warn' };
    case 'lampAlert': return { text: `${event.lamp} heard ${noiseName(event.heard)}, ${Math.round(event.heard.db)} dB. Telling Gravy.`, tone: 'bad' };
    case 'dogCurious':
      if (event.cause.why === 'ears') return { text: `Gravy heard ${noiseName(event.cause.heard)} himself, ${metres(event.cause.metres)} away.`, tone: 'warn' };
      if (event.cause.why === 'eyes') return { text: 'Gravy thinks he saw something.', tone: 'warn' };
      return { text: `Gravy got ${event.cause.why === 'lamp' ? `${event.cause.lamp}'s` : 'the'} message. He's on his way.`, tone: 'bad' };
    case 'dogGuard': return { text: "That's miles away. Gravy will wait by the aerial instead.", tone: 'warn' };
    case 'dogChase': return { text: `Gravy saw you from ${metres(event.cause.why === 'eyes' ? event.cause.metres : 1)}${event.cause.why === 'eyes' && event.cause.lamp ? `, lit up by ${event.cause.lamp}` : ''}.`, tone: 'bad' };
    case 'dogLost': return { text: 'Gravy has lost sight of you.', tone: 'plain' };
    case 'dogGaveUp': return { text: 'Gravy has decided it was the wind.', tone: 'plain' };
    case 'overDog': return { text: 'You went over Gravy. He will think about this for days.', tone: 'plain' };
    case 'grabbed': return { text: 'Aerial unplugged. Reception in the area may suffer.', tone: 'plain' };
    default: return null;
  }
}

/** Speech and noises off, for the captions. */
export const NEIGHBOURS = [
  'Gravy! Is that you?',
  'Some of us have a funeral at nine!',
  'That was my good one!',
  'I am writing to the council. Again.',
  "If that's the wind, tell it to stop.",
];
export const DOG_SAYS = { chase: 'Boof!', message: '[reads message, importantly]', curious: '[one ear goes up]', lost: '[sniffing, with intent]', gaveUp: '[sighs through nose]' };

export const JOB = {
  name: 'The aerial',
  brief: 'Every station needs an aerial. Volta & Sons have one in their yard at the far end of Lantern Street, on top of a broken TV. They will not miss it. They have not looked up since 1998.',
  goThere: 'Steal the aerial from Volta & Sons',
  comeBack: 'Take the aerial back to the boat',
};

export interface Tip {
  keys: string;
  touch: string;
}

export const TIPS = {
  walk: { keys: 'WASD or arrows to walk. Space to jump the hedge.', touch: 'Push gently to walk. Pounce over the hedge.' },
  sprint: { keys: 'Hold Shift to sprint. It is not quiet.', touch: 'Push the stick all the way to sprint. It is not quiet.' },
  ring: { keys: 'Keep the noise ring clear of lampposts.', touch: 'Keep the noise ring clear of lampposts.' },
  lamp: { keys: 'That lamppost can hear you. Stop, or it tells Gravy.', touch: 'That lamppost can hear you. Stop, or it tells Gravy.' },
  fence: { keys: 'Face a fence. Space jumps to the green ring.', touch: 'Face a fence. Pounce to the green ring.' },
  loud: { keys: 'Dry leaves and gravel are loud, even at a walk.', touch: 'Dry leaves and gravel are loud, even at a walk.' },
  box: { keys: 'Boxes work best when Gravy isn’t looking.', touch: 'Boxes work best when Gravy isn’t looking.' },
  knock: { keys: 'E to push it over. It wobbles first, so be somewhere else when it lands.', touch: 'Paw to push it over. It wobbles first, so be somewhere else when it lands.' },
  loot: { keys: 'Press E, then hold still.', touch: 'Tap Paw, then hold still.' },
  run: { keys: 'Everybody heard that. Go.', touch: 'Everybody heard that. Go.' },
} satisfies Record<string, Tip>;
export type TipName = keyof typeof TIPS;

/** The chain of events that got you caught, in order. */
export function explainCatch(because: Cause[]): string[] {
  const steps: string[] = [];
  for (const cause of because) {
    if (cause.why === 'lamp') steps.push(`${cause.lamp} heard ${noiseName(cause.heard)} at ${Math.round(cause.heard.db)} dB and messaged Gravy.`);
    if (cause.why === 'ears') steps.push(`Gravy heard ${noiseName(cause.heard)} from ${metres(cause.metres)} away.`);
    if (cause.why === 'eyes') steps.push(cause.lamp ? `He saw you from ${metres(cause.metres)}, standing in ${cause.lamp}'s light.` : `He saw you from ${metres(cause.metres)} in his torchlight.`);
    if (cause.why === 'box') steps.push('He watched you get into the box.');
  }
  return steps;
}

export function adviceFor(because: Cause[]): string {
  if (because.some((c) => c.why === 'box')) return 'Get out of sight first, then get in the box.';
  const heard = because.find((c) => c.why === 'lamp' || c.why === 'ears');
  if (heard && 'heard' in heard) {
    if (heard.heard.kind === 'twang') return 'The aerial is always loud. Know your way out before you pull it.';
    if (heard.heard.kind === 'sprint') return 'Sprint between lampposts, not past them.';
    if (heard.heard.surface === 'leaves' || heard.heard.surface === 'gravel') return 'Pounce over loud ground, or go round it.';
    if (heard.heard.kind !== 'walk' && heard.heard.kind !== 'land') return 'When something falls, he goes to where it fell. Be elsewhere.';
  }
  if (because.some((c) => c.why === 'eyes' && c.lamp)) return 'He sees much further under a lamp. The dark is free.';
  return 'His torch shows exactly what he can see. Fences and TVs block it.';
}

export const STYLES: Record<Rating['style'], { name: string; line: string }> = {
  ghost: { name: 'Ghost', line: 'Nobody saw you. Nobody will believe you, either.' },
  showoff: { name: 'Show-off', line: 'You jumped over the dog. There was room to go round.' },
  percussionist: { name: 'Percussionist', line: 'You broke everything that was breakable.' },
  slippery: { name: 'Slippery', line: 'He had you. Then he had a face full of hedge.' },
  boxed: { name: 'Box enthusiast', line: 'You came for the aerial and stayed for the box.' },
  hurry: { name: 'In a hurry', line: 'In and out, like a cat at a door.' },
  stray: { name: 'Stray', line: 'Not elegant. Not caught.' },
};
