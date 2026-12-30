import type { Dog } from '../sim/dog.ts';
import type { Lamp } from '../sim/lamps.ts';
import { LAMP } from '../sim/tuning.ts';
import type { World } from '../sim/world.ts';
import { el, setText } from './dom.ts';

const FLOOR = 24;
const CEILING = 72;
const TRACE_HEIGHT = 14;
const COLORS = { quiet: '#7df0b2', listening: '#ffb454', alert: '#ff6b5e', broken: '#56609a' };
const STATE_WORDS = { quiet: 'quiet', listening: 'hears that', alert: 'told Gravy', broken: 'broken' };

const DOG_WORDS: Record<Dog['mode'], string> = {
  patrol: 'patrolling', guard: 'guarding yard', stare: 'watching you', investigate: 'investigating', chase: 'chasing you', search: 'searching',
};

interface Row {
  row: HTMLElement;
  pen: CanvasRenderingContext2D;
  level: HTMLElement;
  state: HTMLElement;
}

/**
 * The council's noise dashboard, which the cat has been reading on a guest login. It shows what each lamppost
 * hears right now, what counts as too loud, and what Gravy is doing about it.
 */
export class Hushnet {
  readonly root: HTMLElement;
  private readonly rows: Row[] = [];
  private readonly list = el('div', 'hush-rows');
  private readonly dog = el('span', 'hush-dog-state');
  private readonly latest = el('p', 'hush-news');

  constructor() {
    this.root = el('section', 'hushnet',
      el('header', '', 'HUSHNET'),
      this.list,
      el('div', 'hush-dog', el('b', '', 'GRAVY'), this.dog),
      this.latest,
    );
    this.root.setAttribute('aria-label', 'Noise sensors');
  }

  reset(lamps: Lamp[]): void {
    this.rows.length = 0;
    this.list.replaceChildren(...lamps.map((lamp) => {
      const canvas = el('canvas', 'hush-trace');
      canvas.width = LAMP.historyLength;
      canvas.height = TRACE_HEIGHT;
      const level = el('span', 'hush-level');
      const state = el('span', 'hush-state');
      const row = el('div', 'hush-row', el('b', '', lamp.id), canvas, level, state);
      row.setAttribute('role','img');
      this.rows.push({ row, pen: canvas.getContext('2d')!, level, state });
      return row;
    }));
    this.news('', 'plain');
  }

  news(text: string, tone: 'plain' | 'warn' | 'bad'): void {
    setText(this.latest, text);
    this.latest.dataset['tone'] = tone;
  }

  update(world: World): void {
    world.lamps.forEach((lamp, i) => {
      const { row, pen, level, state } = this.rows[i]!;
      row.dataset['state'] = lamp.state;
      setText(level, lamp.state === 'broken' ? '-- dB' : `${Math.round(lamp.ear.level)} dB`);
      setText(state, STATE_WORDS[lamp.state]);
      const label = [lamp.id,level.textContent,state.textContent].join(' ');
      if (row.getAttribute('aria-label')!==label) row.setAttribute('aria-label',label);
      this.trace(pen, lamp);
    });
    // One dog on night one. With more, the busiest one is worth showing.
    const busiest = world.dogs.find((d) => d.mode === 'chase') ?? world.dogs.find((d) => d.mode !== 'patrol') ?? world.dogs[0]!;
    setText(this.dog, DOG_WORDS[busiest.mode]);
    this.dog.dataset['mode'] = busiest.mode;
  }

  private trace(pen: CanvasRenderingContext2D, lamp: Lamp): void {
    const w = LAMP.historyLength;
    const y = (db: number): number => Math.round(TRACE_HEIGHT - 1 - ((Math.min(CEILING, Math.max(FLOOR, db)) - FLOOR) / (CEILING - FLOOR)) * (TRACE_HEIGHT - 1));
    pen.clearRect(0, 0, w, TRACE_HEIGHT);
    pen.fillStyle = '#56609a';
    for (let x = 0; x < w; x += 3) pen.fillRect(x, y(LAMP.ear.threshold), 1, 1);
    if (lamp.state === 'broken') return;
    lamp.history.forEach((db, x) => {
      const from = y(db);
      const to = y(lamp.history[Math.max(0, x - 1)]!);
      pen.fillStyle = db >= LAMP.ear.threshold ? (lamp.state === 'alert' ? COLORS.alert : COLORS.listening) : COLORS.quiet;
      pen.fillRect(x, Math.min(from, to), 1, Math.abs(from - to) + 1);
    });
    // How sure it is that it heard something, filling from the left.
    if (lamp.state !== 'quiet') {
      pen.fillStyle = COLORS[lamp.state];
      pen.fillRect(0, TRACE_HEIGHT - 1, Math.round(w * (lamp.state === 'alert' ? 1 : lamp.ear.suspicion)), 1);
    }
  }
}
