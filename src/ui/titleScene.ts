import type { Role } from '../sim/types.ts';

const SHARED = ['vista', 'cliff', 'letters', 'ship', 'crumb', 'kit_ginger', 'kit_grey', 'kit_cream'] as const;
const WORN = ['body', 'face', 'tail', 'scarf'] as const;
const HORIZON = 236;
const SUN_X = 560;
/** How much room the lettering and the cat need side by side, in the painting's own pixels. */
const SIDE_BY_SIDE = 640;
const SCARVES: Record<Role, string[]> = { sword: ['#ff7148', '#ffce71', '#f03449'], bow: ['#8fd45a', '#e8f07a', '#4fae4a'], mage: ['#b88af0', '#ffd76a', '#8a56d8'] };

/** The painting behind the title: layers from the art script, put together at whatever size the window is. */
export class TitleScene {
  readonly canvas = document.createElement('canvas');
  /** Which cat is on the cliff. */
  role: Role = 'sword';
  private readonly art = new Map<string, HTMLImageElement>();
  private timer = 0;
  private clock = 0;
  /** When he last changed his hat. */
  private changed = -99;

  constructor() {
    this.canvas.className = 'title-scene';
    this.canvas.setAttribute('aria-hidden', 'true');
    for (const name of SHARED) this.fetch(name);
    for (const role of ['sword', 'bow', 'mage'] as const) for (const part of WORN) this.fetch(`${part}_${role}`);
  }

  private fetch(name: string): void {
    const image = new Image();
    image.src = `art/${name}.png`;
    image.onload = () => this.draw();
    this.art.set(name, image);
  }

  wear(role: Role, quietly = false): void {
    if (role !== this.role && !quietly) this.changed = this.clock;
    this.role = role;
    this.draw();
  }

  start(): void {
    this.stop();
    this.draw();
    this.timer = window.setInterval(() => { this.clock += 1; this.draw(); }, 90);
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private draw(): void {
    const [cw, ch] = [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio];
    const tall = ch > cw;
    const zoom = Math.max(1, Math.floor(tall ? cw / 330 : Math.min(cw / SIDE_BY_SIDE, ch / 330)));
    const [w, h] = [Math.ceil(cw / zoom), Math.ceil(ch / zoom)];
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    const pen = this.canvas.getContext('2d')!;
    const get = (name: string): HTMLImageElement | null => { const i = this.art.get(name)!; return i.complete && i.naturalWidth > 0 ? i : null; };
    const t = this.clock;
    pen.fillStyle = '#1c1a4a';
    pen.fillRect(0, 0, w, h);

    const vista = get('vista');
    // Held upright, the menu fills the bottom third, so the cat sits above it, but never up in the lettering.
    const floor = tall ? Math.round(Math.max(h * 0.6, h * 0.07 + 375)) : h - 62;
    const letters = get('letters'), wide = letters?.width ?? 330;
    const lx = Math.round(tall ? (w - wide) / 2 : Math.max(8, Math.min(w * 0.05, w - SIDE_BY_SIDE)));
    // The cat keeps clear of the lettering, whatever shape the window is.
    const cx = Math.round(tall ? w * 0.5 - 92 : Math.min(w - 262, Math.max(lx + wide + 14, w * 0.6)));
    // Keep the sun behind the lettering and the mountain in the open.
    const left = Math.round(tall ? w * 0.36 - SUN_X : Math.min(0, Math.max(w - 1000, w * 0.33 - SUN_X)));
    const top = Math.round(Math.min(0, floor + 40 - HORIZON - 130) + (tall ? Math.max(0, h - 480) * 0.5 : 0));
    const sea = top + HORIZON;
    if (vista) {
      pen.drawImage(vista, left, top);
      if (left + 1000 < w) pen.drawImage(vista, 700, 0, 300, 400, left + 1000, top, 300, 400);
      const below = top + 400;
      if (below < h) { pen.fillStyle = '#1d3a68'; pen.fillRect(0, below, w, h - below); }
    }
    // Rays from the sun, turning very slowly.
    const [sx, sy] = [left + SUN_X, top + 196];
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI * (0.08 + (k / 9) * 0.84) + Math.sin(t * 0.012 + k * 1.7) * 0.05, wide2 = 0.035 + 0.02 * Math.sin(t * 0.03 + k * 2.1);
      pen.fillStyle = `rgba(255, 190, 110, ${0.05 + 0.035 * Math.sin(t * 0.05 + k * 1.3)})`;
      pen.beginPath();
      pen.moveTo(sx, sy);
      pen.lineTo(sx + Math.cos(a - wide2) * 620, sy + Math.sin(a - wide2) * 620);
      pen.lineTo(sx + Math.cos(a + wide2) * 620, sy + Math.sin(a + wide2) * 620);
      pen.fill();
    }
    pen.restore();
    // Light on the water.
    for (let i = 0; i < 46; i++) {
      const y = sea + 4 + ((i * 37) % 120), spread = 26 + (y - sea) * 0.9, on = Math.sin(t * 0.3 + i * 2.4);
      if (on < 0.35) continue;
      pen.fillStyle = on > 0.8 ? '#fff6d0' : '#ffc48a';
      pen.fillRect(Math.round(sx + Math.sin(i * 7.3) * spread), y, 3 + (i % 4) * 2, 1);
    }
    // Somebody else's odyssey, going past.
    const ship = get('ship');
    if (ship) { const x = ((t * 0.35) % (w + 160)) - 90; pen.drawImage(ship, Math.round(x), sea - 33 + Math.round(Math.sin(t * 0.09)), 52, 47); }
    for (let i = 0; i < 5; i++) {
      const x = (((t * (0.7 + i * 0.08) + i * 61) % (w + 60)) + w + 60) % (w + 60) - 30, y = top + 84 + i * 9 + Math.sin(t * 0.08 + i) * 5, up = Math.floor(t / 3 + i) % 2;
      pen.fillStyle = '#3a2350';
      pen.fillRect(Math.round(x) - 3, Math.round(y) - up, 3, 1);
      pen.fillRect(Math.round(x), Math.round(y) - 1 + up, 1, 1);
      pen.fillRect(Math.round(x) + 1, Math.round(y) - up, 3, 1);
    }
    // The gods are in.
    if (t % 83 < 3) { pen.fillStyle = `rgba(255, 244, 200, ${0.26 - (t % 83) * 0.08})`; pen.fillRect(0, 0, w, sea); }

    const cliff = get('cliff');
    if (cliff) pen.drawImage(cliff, Math.round(cx - 330 - (tall ? 160 : 96)), floor - 46);
    if (cliff && tall) for (let down = floor - 46 + 150; down < h; down += 60) pen.drawImage(cliff, 0, 90, 1000, 60, Math.round(cx - 490), down, 1000, 60);
    if (cliff && cx - 330 - 96 + 1000 < w) pen.drawImage(cliff, 600, 0, 400, 150, cx - 426 + 1000, floor - 46, 400, 150);
    const worn = (part: (typeof WORN)[number]): HTMLImageElement | null => get(`${part}_${this.role}`);
    const [body, face, tail, scarf] = [worn('body'), worn('face'), worn('tail'), worn('scarf')];
    // A little hop when he changes his hat.
    const since = t - this.changed, hop = since < 5 ? Math.round(Math.sin((since / 5) * Math.PI) * 9) : 0;
    const y = floor - 206 + 6 - hop;
    if (tail) pen.drawImage(tail, (tail.width / 12) * (Math.floor(t / 2) % 12), 0, tail.width / 12, tail.height, cx + 116, y + 122, tail.width / 12, tail.height);
    if (scarf) pen.drawImage(scarf, (scarf.width / 12) * (t % 12), 0, scarf.width / 12, scarf.height, cx + 98, y + 88, scarf.width / 12, scarf.height);
    if (body) pen.drawImage(body, cx, y + 112);
    if (face) pen.drawImage(face, t % 46 < 2 ? face.width / 2 : 0, 0, face.width / 2, face.height, cx, y - 4 + (Math.floor(t / 14) % 2), face.width / 2, face.height);
    // His following.
    // The hill falls away to the left of him, and they stand on it.
    const small = (name: string, x: number, beat: number): void => { const image = get(name); if (image) pen.drawImage(image, Math.round(x), floor - image.height + 7 + Math.round(Math.max(0, (cx + 34 - x) * 0.5)) - (Math.floor((t + beat) / 9) % 5 === 0 ? 2 : 0)); };
    small('crumb', cx - 22, 0);
    if (w - cx > 274) { small('kit_ginger', cx + 218, 4); small('kit_grey', cx + 246, 11); }
    if (tall) small('kit_cream', cx + 196, 7);
    for (let i = 0; since < 9 && i < 26; i++) {
      const a = i * 0.9, d = since * (5 + (i % 5) * 2);
      pen.fillStyle = SCARVES[this.role][i % 3]!;
      pen.fillRect(Math.round(cx + 74 + Math.cos(a) * d * 1.3), Math.round(y + 70 + Math.sin(a) * d + since * since * 0.5), 3, 3);
    }
    if (letters) {
      const ly = Math.round(tall ? Math.max(12, h * 0.07) : Math.max(6, h * 0.045));
      pen.drawImage(letters, lx, ly);
      // A gleam runs across it now and then.
      const at = (t % 74) * 11 - 60;
      if (at < wide + 60) {
        for (let k = 0; k < 3; k++) { const gx = lx + at + k * 9, gy = ly + 16 + ((k * 53 + Math.floor(t / 74) * 31) % 130); if (at > 0 && at < wide) { pen.fillStyle = '#ffffff'; pen.fillRect(gx - 4, gy, 9, 1); pen.fillRect(gx, gy - 4, 1, 9); pen.fillRect(gx - 1, gy - 1, 3, 3); } }
      }
    }
    // Petals on the wind
    for (let i = 0; i < 30; i++) {
      const x = (((i * 97 - t * (1.4 + (i % 3) * 0.5)) % (w + 20)) + w + 20) % (w + 20);
      const py = (i * 53 + t * (0.5 + (i % 4) * 0.16) + Math.sin(t / 9 + i) * 6) % h;
      pen.fillStyle = ['#ffb0a0', '#ffe0a0', '#ff8a8a'][i % 3]!;
      pen.fillRect(Math.round(x), Math.round(py), 2 + ((t + i) % 5 === 0 ? 1 : 0), 1 + ((t + i) % 3 === 0 ? 1 : 0));
    }
  }
}
