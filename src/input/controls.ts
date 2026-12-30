import type { InputFrame } from '../sim/types.ts';

export type Command = 'mute' | 'pause' | 'restart';

const MOVE: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
const COMMANDS: Record<string, Command> = { KeyM: 'mute', KeyP: 'pause', Escape: 'pause', KeyR: 'restart' };

/** Turns keys and thumbs into one InputFrame. The rules can't tell which one you used. */
export class Controls {
  onCommand: (command: Command) => void = () => {};
  /** True while the cat is being driven, so arrow keys and Space don't scroll the page or press buttons. */
  driving = false;
  onRelease: () => void = () => {};
  /** Set by the touch pad. */
  readonly stick = { x: 0, y: 0, sprint: false };
  private readonly held = new Set<string>();
  private pounce = false;
  private paw = false;

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const command = COMMANDS[e.code];
      if (command && !e.repeat) this.onCommand(command);
      if (!this.driving) return;
      if (e.code in MOVE || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      if (e.code === 'Space') this.pounce = true;
      if (e.code === 'KeyE' || e.code === 'KeyF') this.paw = true;
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.release());
  }

  press(button: 'pounce' | 'paw'): void {
    this[button] = true;
  }

  release(): void {
    this.held.clear();
    this.onRelease();
    Object.assign(this.stick, { x: 0, y: 0, sprint: false });
    this.pounce = false;
    this.paw = false;
  }

  /** Reads the controls for one step. Presses are handed over once, so a quick tap is never lost or doubled. */
  read(): InputFrame {
    let { x, y } = this.stick;
    for (const code of this.held) {
      const way = MOVE[code];
      if (way) {
        x += way[0];
        y += way[1];
      }
    }
    const frame = {
      x,
      y,
      sprint: this.stick.sprint || this.held.has('ShiftLeft') || this.held.has('ShiftRight'),
      pounce: this.pounce,
      paw: this.paw,
    };
    this.pounce = false;
    this.paw = false;
    return frame;
  }
}
