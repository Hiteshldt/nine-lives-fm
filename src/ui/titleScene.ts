/** The painting behind the title: layers from the art script, put together at whatever size the window is. */
const FILES = ['vista', 'cliff', 'body', 'face', 'tail', 'scarf', 'letters'] as const;
type Layer = (typeof FILES)[number];
const HORIZON = 236;
const SUN_X = 560;

export class TitleScene {
  readonly canvas = document.createElement('canvas');
  private readonly art = new Map<Layer, HTMLImageElement>();
  private timer = 0;
  private clock = 0;

  constructor() {
    this.canvas.className = 'title-scene';
    this.canvas.setAttribute('aria-hidden', 'true');
    for (const name of FILES) {
      const image = new Image();
      image.src = `art/${name}.png`;
      image.onload = () => this.draw();
      this.art.set(name, image);
    }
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
    const zoom = Math.max(1, Math.floor(tall ? cw / 330 : Math.min(cw / 560, ch / 300)));
    const [w, h] = [Math.ceil(cw / zoom), Math.ceil(ch / zoom)];
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    const pen = this.canvas.getContext('2d')!;
    const get = (name: Layer): HTMLImageElement | null => { const i = this.art.get(name)!; return i.complete && i.naturalWidth > 0 ? i : null; };
    const t = this.clock;
    pen.fillStyle = '#1c1a4a';
    pen.fillRect(0, 0, w, h);

    const vista = get('vista');
    // Held upright, the menu fills the bottom third, so the cat sits above it, but never up in the lettering.
    const floor = tall ? Math.round(Math.max(h * 0.63, h * 0.07 + 375)) : h - 70;
    // Keep the sun behind the lettering and the mountain in the open.
    const left = Math.round(tall ? w * 0.36 - SUN_X : Math.min(0, Math.max(w - 1000, w * 0.33 - SUN_X)));
    const top = Math.min(0, floor + 40 - HORIZON - 130) + (tall ? Math.max(0, h - 480) * 0.5 : 0);
    if (vista) {
      pen.drawImage(vista, left, Math.round(top));
      if (left + 1000 < w) pen.drawImage(vista, 700, 0, 300, 400, left + 1000, Math.round(top), 300, 400);
      const below = Math.round(top) + 400;
      if (below < h) { pen.fillStyle = '#1d3a68'; pen.fillRect(0, below, w, h - below); }
    }
    const cx = Math.round(tall ? w * 0.5 - 92 : Math.min(w - 300, w * 0.56));
    const cliff = get('cliff');
    if (cliff) pen.drawImage(cliff, Math.round(cx - 330 - (tall ? 160 : 96)), floor - 46);
    if (cliff && tall) for (let down = floor - 46 + 150; down < h; down += 60) pen.drawImage(cliff, 0, 90, 1000, 60, Math.round(cx - 490), down, 1000, 60);
    if (cliff && cx - 330 - 96 + 1000 < w) pen.drawImage(cliff, 600, 0, 400, 150, cx - 426 + 1000, floor - 46, 400, 150);
    const [body, face, tail, scarf] = [get('body'), get('face'), get('tail'), get('scarf')];
    const y = floor - 206 + 6;
    if (tail) pen.drawImage(tail, (tail.width / 12) * (Math.floor(t / 2) % 12), 0, tail.width / 12, tail.height, cx + 116, y + 122, tail.width / 12, tail.height);
    if (scarf) pen.drawImage(scarf, (scarf.width / 12) * (t % 12), 0, scarf.width / 12, scarf.height, cx + 98, y + 88, scarf.width / 12, scarf.height);
    if (body) pen.drawImage(body, cx, y + 112);
    if (face) pen.drawImage(face, t % 46 < 2 ? face.width / 2 : 0, 0, face.width / 2, face.height, cx, y - 4 + (Math.floor(t / 14) % 2), face.width / 2, face.height);
    const letters = get('letters');
    if (letters) {
      const lx = Math.round(tall ? (w - letters.width) / 2 : Math.max(10, w * 0.27 - letters.width / 2));
      pen.drawImage(letters, lx, Math.round(tall ? Math.max(12, h * 0.07) : Math.max(8, h * 0.1)));
    }
    // Petals on the wind
    for (let i = 0; i < 22; i++) {
      const x = (((i * 97 - t * (1.4 + (i % 3) * 0.5)) % (w + 20)) + w + 20) % (w + 20);
      const py = (i * 53 + t * (0.5 + (i % 4) * 0.16) + Math.sin(t / 9 + i) * 6) % h;
      pen.fillStyle = ['#ffb0a0', '#ffe0a0', '#ff8a8a'][i % 3]!;
      pen.fillRect(Math.round(x), Math.round(py), 2 + ((t + i) % 5 === 0 ? 1 : 0), 1 + ((t + i) % 3 === 0 ? 1 : 0));
    }
  }
}
