import type { InputFrame } from '../sim/types.ts';

export type Command = 'mute' | 'pause' | 'next';
export type Button = 'attack' | 'power' | 'dash' | 'use' | 'eat' | 'swap';

const MOVE: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const PRESS: Record<string, Button> = { KeyJ: 'attack', KeyX: 'attack', KeyK: 'power', KeyC: 'power', Space: 'dash', KeyL: 'dash', ShiftLeft: 'dash', KeyE: 'use', KeyF: 'eat', KeyH: 'eat', KeyQ: 'swap', Tab: 'swap' };
const COMMANDS: Record<string, Command> = { KeyM: 'mute', KeyP: 'pause', Escape: 'pause' };

/** Turns keys, the mouse and thumbs into one InputFrame. The rules can't tell which one you used. */
export class Controls {
  onCommand: (command: Command) => void = () => {};
  onRelease: () => void = () => {};
  /** True while the cat is being driven, so keys don't scroll the page or press buttons. */
  driving = false;
  /** Set by the touch pad. */
  readonly stick = { x: 0, y: 0 };
  /** Where the mouse is on the page, and whether it was what pressed attack last. */
  readonly mouse = { x: 0, y: 0, used: false };
  private readonly held = new Set<string>();
  private pressed = new Set<Button>();
  private holdingAttack = false;

  constructor(surface: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const command = COMMANDS[e.code];
      if (command && !e.repeat) this.onCommand(command);
      if (!this.driving) {
        if (!e.repeat && ['Space', 'Enter', 'KeyE', 'KeyJ'].includes(e.code)) this.onCommand('next');
        return;
      }
      const button = PRESS[e.code];
      if (e.code in MOVE || button) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      if (button) this.press(button);
      if (button === 'attack') this.mouse.used = false;
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.release());
    surface.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') Object.assign(this.mouse, { x: e.clientX, y: e.clientY }); });
    surface.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || !this.driving) return;
      Object.assign(this.mouse, { x: e.clientX, y: e.clientY, used: true });
      if (e.button === 0) this.holdingAttack = true;
      this.press(e.button === 2 ? 'power' : 'attack');
    });
    addEventListener('pointerup', () => { this.holdingAttack = false; });
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  press(button: Button): void {
    this.pressed.add(button);
  }

  release(): void {
    this.held.clear();
    this.pressed.clear();
    this.holdingAttack = false;
    Object.assign(this.stick, { x: 0, y: 0 });
    this.onRelease();
  }

  /** Reads the controls for one step. Presses are handed over once, so a quick tap is never lost or doubled. */
  read(aim: number | null): InputFrame {
    let { x, y } = this.stick;
    for (const code of this.held) {
      const way = MOVE[code];
      if (!way) continue;
      x += way[0];
      y += way[1];
    }
    // Holding attack keeps swinging. Nobody's thumb should hurt.
    const attack = this.pressed.has('attack') || this.holdingAttack || this.held.has('KeyJ') || this.held.has('KeyX');
    const has = (b: Button): boolean => this.pressed.has(b);
    const frame: InputFrame = { x, y, aim: this.mouse.used ? aim : null, attack, power: has('power'), dash: has('dash'), use: has('use'), eat: has('eat'), swap: has('swap') };
    this.pressed.clear();
    return frame;
  }
}
