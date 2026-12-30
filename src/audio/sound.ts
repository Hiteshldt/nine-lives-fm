import type { Surface } from '../sim/types.ts';

const VOLUME = 1;
/** Below this there is nothing to hear, and the browser refuses to fade a sound to zero. */
const SILENT = 0.0005;

/**
 * Placeholder sound, made in the browser from noise and simple waves. Nothing is downloaded.
 * Stage 2 swaps the insides for recorded files; the names other code calls stay the same.
 */
export class Sound {
  private context: AudioContext | null = null;
  private out!: GainNode;
  private hiss!: AudioBuffer;
  private pulse = 0;
  muted: boolean;

  constructor() {
    this.muted = localStorage.getItem('nine-lives-muted') === '1';
  }

  /** Browsers only allow sound after a click, tap or key press, so this is called from one. */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    this.out = context.createGain();
    this.out.gain.value = this.muted ? 0 : VOLUME;
    const limiter = context.createDynamicsCompressor();
    this.out.connect(limiter).connect(context.destination);
    this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.nightAir();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('nine-lives-muted', this.muted ? '1' : '0');
    if (this.context) this.out.gain.setTargetAtTime(this.muted ? 0 : VOLUME, this.context.currentTime, 0.03);
    return this.muted;
  }

  suspend(): void {
    void this.context?.suspend();
  }

  /** Filtered noise that fades out: footsteps, thumps, rustles, smashes. */
  private rush(o: { at?: number; seconds: number; gain: number; from: number; to?: number; q?: number; type?: BiquadFilterType; pan?: number }): void {
    const { context } = this;
    if (!context || this.muted || o.gain < SILENT) return;
    const start = context.currentTime + (o.at ?? 0);
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = o.type ?? 'bandpass';
    filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.from, start);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, start + o.seconds);
    source.connect(filter).connect(this.fade(start, o.seconds, o.gain, o.pan));
    source.start(start, Math.random(), o.seconds + 0.05);
  }

  /** A note that fades out: beeps, plucks, barks. */
  private note(o: { at?: number; seconds: number; gain: number; from: number; to?: number; type?: OscillatorType; pan?: number }): void {
    const { context } = this;
    if (!context || this.muted || o.gain < SILENT) return;
    const start = context.currentTime + (o.at ?? 0);
    const wave = context.createOscillator();
    wave.type = o.type ?? 'square';
    wave.frequency.setValueAtTime(o.from, start);
    if (o.to) wave.frequency.exponentialRampToValueAtTime(o.to, start + o.seconds);
    wave.connect(this.fade(start, o.seconds, o.gain, o.pan));
    wave.start(start);
    wave.stop(start + o.seconds + 0.05);
  }

  private fade(start: number, seconds: number, gain: number, pan = 0): AudioNode {
    const context = this.context!;
    const volume = context.createGain();
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.008, seconds / 4));
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    const side = context.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    volume.connect(side).connect(this.out);
    return volume;
  }

  private nightAir(): void {
    const context = this.context!;
    const air = context.createBufferSource();
    air.buffer = this.hiss;
    air.loop = true;
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 240;
    const volume = context.createGain();
    volume.gain.value = 0.045;
    air.connect(low).connect(volume).connect(this.out);
    air.start();
    const cricket = (): void => {
      if (context.state === 'running' && document.visibilityState === 'visible') {
        const pitch = 3900 + Math.random() * 500;
        const pan = Math.random() * 1.6 - 0.8;
        for (let i = 0; i < 3; i++) this.note({ at: i * 0.055, seconds: 0.035, gain: 0.012, from: pitch, type: 'sine', pan });
      }
      setTimeout(cricket, 900 + Math.random() * 2600);
    };
    cricket();
  }

  step(surface: Surface, sprinting: boolean): void {
    const gain = sprinting ? 0.16 : 0.075;
    const wobble = 0.85 + Math.random() * 0.3;
    if (surface === 'leaves') this.rush({ seconds: 0.11, gain: gain * 1.5, from: 3600 * wobble, q: 0.7 });
    else if (surface === 'gravel') this.rush({ seconds: 0.08, gain: gain * 1.4, from: 2300 * wobble, q: 1.2 });
    else if (surface === 'grass' || surface === 'soil') this.rush({ seconds: 0.06, gain: gain * 0.8, from: 700 * wobble, q: 0.6 });
    else {
      this.rush({ seconds: 0.045, gain, from: 1500 * wobble, q: 2 });
      if (sprinting) this.note({ seconds: 0.04, gain: 0.04, from: 190 * wobble, to: 110, type: 'triangle' });
    }
  }

  pounce(): void {
    this.rush({ seconds: 0.2, gain: 0.24, from: 500, to: 2400, q: 1.4 });
  }

  land(surface: Surface): void {
    this.note({ seconds: 0.1, gain: 0.2, from: 150, to: 60, type: 'sine' });
    this.step(surface, true);
  }

  swipe(): void {
    this.rush({ seconds: 0.09, gain: 0.07, from: 2600, to: 1200, q: 2 });
  }

  wobble(): void {
    for (let i = 0; i < 6; i++) this.note({ at: i * (0.27 - i * 0.022), seconds: 0.05, gain: 0.05 + i * 0.012, from: 520 + (i % 2) * 90, type: 'triangle' });
  }

  crash(pan: number): void {
    this.rush({ seconds: 0.3, gain: 0.5, from: 2400, to: 500, q: 0.5, pan });
    for (let i = 0; i < 6; i++) this.note({ at: 0.02 + Math.random() * 0.22, seconds: 0.16, gain: 0.07, from: 1600 + Math.random() * 2600, type: 'triangle', pan });
  }

  box(): void {
    this.rush({ seconds: 0.16, gain: 0.12, from: 900, to: 500, q: 0.8 });
    this.rush({ at: 0.12, seconds: 0.1, gain: 0.08, from: 700, q: 0.8 });
  }

  gnaw(): void {
    for (let i = 0; i < 5; i++) this.rush({ at: i * 0.2, seconds: 0.07, gain: 0.08, from: 1700, q: 5 });
  }

  /** Several detuned strings let go at once. */
  twang(): void {
    for (const [i, pitch] of [98, 147, 196.5, 293, 441].entries()) this.note({ at: i * 0.018, seconds: 1.3 - i * 0.16, gain: 0.17, from: pitch * 1.06, to: pitch, type: 'sawtooth' });
    this.rush({ seconds: 0.12, gain: 0.3, from: 3000, q: 1 });
  }

  lampListening(pan: number): void {
    this.note({ seconds: 0.07, gain: 0.05, from: 880, type: 'square', pan });
  }

  lampAlert(pan: number): void {
    for (let i = 0; i < 3; i++) this.note({ at: i * 0.13, seconds: 0.1, gain: 0.09, from: i % 2 ? 990 : 1320, type: 'square', pan });
  }

  message(pan: number): void {
    this.note({ seconds: 0.08, gain: 0.07, from: 1175, type: 'triangle', pan });
    this.note({ at: 0.09, seconds: 0.14, gain: 0.07, from: 1568, type: 'triangle', pan });
  }

  bark(pan: number): void {
    for (const at of [0, 0.19]) {
      this.note({ at, seconds: 0.13, gain: 0.32, from: 330, to: 140, type: 'sawtooth', pan });
      this.rush({ at, seconds: 0.11, gain: 0.26, from: 900, to: 420, q: 1.5, pan });
    }
  }

  sniff(pan: number, gain: number): void {
    for (let i = 0; i < 3; i++) this.rush({ at: i * 0.15, seconds: 0.08, gain: 0.22 * gain, from: 1900, to: 2700, q: 2.5, pan });
  }

  sigh(pan: number): void {
    this.rush({ seconds: 0.6, gain: 0.2, from: 1300, to: 300, q: 1.4, pan });
  }

  caught(): void {
    [392, 349, 294, 220].forEach((pitch, i) => this.note({ at: i * 0.17, seconds: 0.26, gain: 0.13, from: pitch, type: 'triangle' }));
  }

  /** Dead air: a needle drifting off the station. */
  deadAir(): void {
    this.rush({ seconds: 1.6, gain: 0.14, from: 1200, to: 3800, q: 0.8 });
    this.note({ seconds: 1.4, gain: 0.05, from: 620, to: 90, type: 'sine' });
  }

  onAir(): void {
    this.rush({ seconds: 0.7, gain: 0.12, from: 3500, to: 900, q: 0.9 });
    [262, 330, 392, 523, 659, 523, 784].forEach((pitch, i) => this.note({ at: 0.5 + i * 0.13, seconds: 0.34, gain: 0.1, from: pitch, type: 'triangle' }));
    [131, 98, 131].forEach((pitch, i) => this.note({ at: 0.5 + i * 0.39, seconds: 0.4, gain: 0.12, from: pitch, type: 'sine' }));
  }

  /** A murmur for each word the host says, until he has a real voice. */
  murmur(letter: number): void {
    this.note({ seconds: 0.055, gain: 0.018, from: 165 + (letter % 7) * 14, to: 140 + (letter % 5) * 12, type: 'triangle' });
  }

  tick(): void {
    this.note({ seconds: 0.05, gain: 0.06, from: 740, type: 'square' });
  }

  /** Called every frame. A heartbeat while Gravy is after you. */
  tension(chasing: boolean, dt: number): void {
    this.pulse = chasing ? this.pulse - dt : 0;
    if (!chasing || this.pulse > 0) return;
    this.pulse = 0.46;
    this.note({ seconds: 0.13, gain: 0.26, from: 82, to: 46, type: 'sine' });
    this.note({ at: 0.15, seconds: 0.11, gain: 0.17, from: 74, to: 44, type: 'sine' });
  }
}
