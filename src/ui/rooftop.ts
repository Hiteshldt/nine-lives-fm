import { el } from './dom.ts';

const sources = ['skyline', 'roof', 'body', 'tail', 'scarf', 'face', 'wire'] as const;
type Source = (typeof sources)[number];

/** An illustrated title sequence. Background and actors stay on the same pixel grid at every aspect ratio. */
export class Rooftop {
  readonly canvas = el('canvas', 'rooftop');
  private readonly ctx = this.canvas.getContext('2d')!;
  private readonly images = {} as Record<Source, HTMLImageElement>;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private frame = 0;
  private ready = false;
  private last = -100;
  private readonly size = new ResizeObserver(() => this.draw(performance.now()));

  constructor() {
    this.canvas.setAttribute('aria-hidden', 'true');
    const pending = sources.map((name) => {
      const img = new Image();
      img.src = 'art/' + name + '.png';
      this.images[name] = img;
      return img.decode();
    });
    void Promise.all(pending)
      .then(() => {
        this.ready = true;
        this.play();
      })
      .catch(() => {
        // A failed decoration should never prevent the player from starting the night.
        this.canvas.style.background = 'center / cover url("art/skyline.png")';
      });
    this.reduced.addEventListener('change', () => this.play());
  }

  play(): void {
    this.stop();
    if (!this.canvas.isConnected || !this.ready) return;
    this.size.observe(this.canvas);
    this.last = -100;
    const tick = (now: number) => {
      if (now - this.last >= 1000 / 24) {
        this.last = now;
        this.draw(now);
      }
      if (!this.reduced.matches) this.frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.size.disconnect();
  }

  private draw(ms: number): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const portrait = width < height;
    const scale = portrait ? Math.min(width / 245, height / 434) : Math.min(width / 444, height / 304);
    const w = Math.round(width / scale),
      h = Math.round(height / scale);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const ctx = this.ctx;
    const t = this.reduced.matches ? 0 : ms / 1000;
    const left = Math.round(w * (portrait ? 0.545 : 0.745)) - 720;
    const top = Math.round((h - 304) * (portrait ? 0.605 : 0.5));
    ctx.fillStyle = '#080f35';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0a0b23';
    ctx.fillRect(0, top + 290, w, h);
    ctx.save();
    ctx.translate(left, top);
    const cel = (name: Source, x = 0, y = 0, n = 0, frames = 1) => {
      const img = this.images[name];
      const width = img.width / frames;
      ctx.drawImage(img, (n % frames) * width, 0, width, img.height, x, y, width, img.height);
    };
    // Repeat only the outer sky on ultra-wide monitors.
    if (left > 0) ctx.drawImage(this.images.skyline, 0, 0, 310, 304, -left, 0, left, 304);
    if (w - left > 1080) ctx.drawImage(this.images.skyline, 900, 0, 180, 304, 1080, 0, w - left - 1080, 304);
    cel('skyline');

    const sparkle = (x: number, y: number, phase: number) => {
      const v = Math.max(0, Math.sin(phase + t * 2.3)) ** 4;
      ctx.fillStyle = '#fff9c7';
      ctx.globalAlpha = 0.28 + 0.72 * v;
      const r = Math.round(2 * v);
      ctx.fillRect(x - r, y, 2 * r + 1, 1);
      ctx.fillRect(x, y - r, 1, r * 2 + 1);
    };
    for (let i = 0; i < 75; i++) {
      const x = (i * 151) % 1043,
        y = (i * 67) % 129;
      if (Math.hypot(x - 714, y - 93) > 65) sparkle(x, y, i * 8.3);
    }
    ctx.globalAlpha = 1;
    const flash = (1 + Math.cos(t * 3.9)) / 2;
    ctx.fillStyle = '#ff3641';
    ctx.globalAlpha = 0.7 * flash;
    ctx.fillRect(592, 55, 5, 4);
    ctx.fillStyle = '#fff5ae';
    ctx.fillRect(593, 56, 3, 2);
    ctx.globalAlpha = 1;
    // Each passing meteor burns out before it reaches the roofs.
    const age = t % 8;
    if (age < 1.2) {
      for (let j = 0; j < 25; j++) {
        const dx = Math.round(age * 107) - j;
        ctx.globalAlpha = Math.min(1, age * 4, 1.2 - age) * (1 - j / 25);
        ctx.fillRect(650 - dx, 4 + Math.floor(dx * 0.43), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    cel('roof');
    cel('tail', 756, 161, Math.floor(t * 5), 16);
    const bob = Math.round(Math.sin(t * 2.2));
    cel('scarf', 737, 126 + bob, Math.floor(t * 8), 16);
    cel('body', 647, 153);
    const blink = t % 5.4 > 5.23 || (t % 11 > 2 && t % 11 < 2.12);
    cel('face', 647, 80 + bob, blink ? 1 : 0, 2);
    cel('wire', 651, 162 + bob);
    // Fireflies are sparse and brighter close to the ledge.
    for (let i = 0; i < 32; i++) {
      const x = 280 + ((i * 137) % 649),
        y = 146 + ((i * 53) % 142);
      if (x > 591 && x < 805 && y < 248) continue;
      ctx.fillStyle = i % 3 ? '#ffcb70' : '#ff7954';
      ctx.globalAlpha = 0.46 + 0.42 * Math.sin(i + t * 1.5);
      ctx.fillRect(x + Math.floor(Math.sin(t * 0.6 + i) * 5), y + Math.floor(Math.cos(t * 0.8 + i) * 6), i % 5 ? 1 : 2, 1);
    }
    ctx.restore();
    // Extend the sky and shadow at the foot of the roof for tall displays.
    if (top > 0) {
      const sky = ctx.createLinearGradient(0, top, 0, top + 22);
      sky.addColorStop(0, '#080f35');
      sky.addColorStop(1, '#080f3500');
      ctx.fillStyle = sky;
      ctx.fillRect(0, top, w, 22);
      for (let i = 0; i < w / 5; i++) {
        const x = ((i + 5) * 139 + i * i * 17) % w,
          y = ((i + 2) * 53 + i * i * 29) % (top + 15);
        ctx.fillStyle = i % 4 ? '#373562' : '#7d709f';
        ctx.fillRect(x, y, 1, 1);
      }
      const bottom = top + 304;
      const fade = ctx.createLinearGradient(0, bottom - 40, 0, bottom);
      fade.addColorStop(0, '#0a0b2300');
      fade.addColorStop(1, '#0a0b23');
      ctx.fillStyle = fade;
      ctx.fillRect(0, bottom - 40, w, 40);
    }
  }
}
