import type { RealmId, WeaponId } from '../sim/types.ts';

const VOLUME = 0.95;
/** Below this there is nothing to hear, and the browser refuses to fade a sound to zero. */
const SILENT = 0.0005;

/** A lyre, a drum and a drone. Notes are steps of the realm's scale, and dots are rests. */
interface Tune {
  root: number;
  scale: number[];
  beat: number;
  lyre: string[];
  low: string;
}

const TUNES: Record<RealmId, Tune> = {
  ruins: { root: 146.8, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.29, lyre: ['0.4.7.4.5.4.2...', '0.4.7.8.9.7.4...', '3.5.7.5.4.2.0...', '7.6.4.2.3.4.0...'], low: '0...0...3...4...' },
  below: { root: 110, scale: [0, 1, 4, 5, 7, 8, 10], beat: 0.34, lyre: ['0..1..0.4..1....', '7..5..4..1..0...', '0.1.4...5.4.1...', '8...7...4.1.0...'], low: '0.......1.......' },
  above: { root: 164.8, scale: [0, 2, 4, 6, 7, 9, 11], beat: 0.27, lyre: ['0.2.4.7.9.7.4.2.', '4.6.8.b.9.8.6...', '7.4.2.4.7.9.7...', '9.8.7.4.2.4.0...'], low: '0.....4...3.....' },
};

/**
 * Placeholder sound and music, made in the browser from noise and simple waves. Nothing is downloaded.
 * Recorded files can replace the insides later. The names other code calls would stay the same.
 */
export class Sound {
  private context: AudioContext | null = null;
  private out!: GainNode;
  private music!: GainNode;
  private hiss!: AudioBuffer;
  private tune: Tune | null = null;
  private heat = 0;
  private nextNote = 0;
  private stepNo = 0;
  muted: boolean;

  constructor() {
    this.muted = localStorage.getItem('tuna-muted') === '1';
    setInterval(() => this.compose(), 60);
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
    this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
    this.music = context.createGain();
    this.music.gain.value = 0.5;
    this.music.connect(this.out);
    this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('tuna-muted', this.muted ? '1' : '0');
    if (this.context) this.out.gain.setTargetAtTime(this.muted ? 0 : VOLUME, this.context.currentTime, 0.03);
    return this.muted;
  }

  play(realm: RealmId | null): void {
    this.tune = realm ? TUNES[realm] : null;
    this.stepNo = 0;
    if (this.context) this.nextNote = this.context.currentTime + 0.1;
  }

  /** 0 is a stroll, 1 is a fight, 2 is a boss. Drums come and go with it. */
  setHeat(heat: number): void {
    this.heat = heat;
  }

  /** Writes the next moment of music, a little ahead of time so it never stutters. */
  private compose(): void {
    const { context, tune } = this;
    if (!context || !tune || context.state !== 'running' || document.hidden) return;
    if (this.nextNote < context.currentTime - 1) this.nextNote = context.currentTime + 0.05;
    while (this.nextNote < context.currentTime + 0.25) {
      const at = this.nextNote - context.currentTime;
      const beat = tune.beat * (this.heat === 2 ? 0.72 : this.heat === 1 ? 0.84 : 1);
      const i = this.stepNo % 16;
      const bar = Math.floor(this.stepNo / 16);
      const pitch = (step: number): number => tune.root * 2 ** ((tune.scale[step % 7]! + 12 * Math.floor(step / 7)) / 12);
      const read = (row: string): number | null => (row[i] === undefined || row[i] === '.' ? null : Number.parseInt(row[i]!, 16));
      const lead = read(tune.lyre[(bar + (bar % 8 > 5 ? 1 : 0)) % tune.lyre.length]!);
      if (lead !== null) this.pluck(at, pitch(lead) * (bar % 4 === 3 ? 1 : 2), 0.12);
      const low = read(tune.low);
      if (low !== null) {
        this.note({ at, seconds: beat * 5, gain: 0.13, from: pitch(low) / 2, type: 'triangle', to: undefined }, this.music);
        this.note({ at, seconds: beat * 6, gain: 0.05, from: pitch(low), type: 'sine' }, this.music);
      }
      if (this.heat > 0) {
        if (i % 8 === 0 || (this.heat === 2 && i % 8 === 6)) this.note({ at, seconds: 0.18, gain: 0.5, from: 130, to: 44, type: 'sine' }, this.music);
        if (i % 4 === 2 || (this.heat === 2 && i % 2 === 1)) this.rush({ at, seconds: 0.05, gain: 0.09, from: 5200, q: 0.8 }, this.music);
        if (i % 8 === 4) this.rush({ at, seconds: 0.12, gain: 0.22, from: 1700, to: 700, q: 0.7 }, this.music);
        if (this.heat === 2 && i % 4 === 0) this.note({ at, seconds: beat * 1.6, gain: 0.09, from: tune.root / 2, type: 'sawtooth' }, this.music);
      }
      this.nextNote += beat;
      this.stepNo += 1;
    }
  }

  private pluck(at: number, pitch: number, gain: number): void {
    this.note({ at, seconds: 0.9, gain, from: pitch, type: 'triangle' }, this.music);
    this.note({ at, seconds: 0.25, gain: gain * 0.4, from: pitch * 2.01, type: 'square' }, this.music);
  }

  /** Filtered noise that fades out: footsteps, thumps, smashes. */
  private rush(o: { at?: number; seconds: number; gain: number; from: number; to?: number; q?: number; type?: BiquadFilterType }, into?: AudioNode): void {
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
    source.connect(filter).connect(this.fade(start, o.seconds, o.gain, into));
    source.start(start, Math.random(), o.seconds + 0.05);
  }

  /** A note that fades out: beeps, plucks, thuds. */
  private note(o: { at?: number; seconds: number; gain: number; from: number; to?: number | undefined; type?: OscillatorType }, into?: AudioNode): void {
    const { context } = this;
    if (!context || this.muted || o.gain < SILENT) return;
    const start = context.currentTime + (o.at ?? 0);
    const wave = context.createOscillator();
    wave.type = o.type ?? 'square';
    wave.frequency.setValueAtTime(o.from, start);
    if (o.to) wave.frequency.exponentialRampToValueAtTime(o.to, start + o.seconds);
    wave.connect(this.fade(start, o.seconds, o.gain, into));
    wave.start(start);
    wave.stop(start + o.seconds + 0.05);
  }

  private fade(start: number, seconds: number, gain: number, into?: AudioNode): AudioNode {
    const volume = this.context!.createGain();
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.008, seconds / 4));
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    volume.connect(into ?? this.out);
    return volume;
  }

  private chord(pitches: number[], gap: number, seconds: number, gain: number, type: OscillatorType = 'triangle'): void {
    pitches.forEach((from, i) => this.note({ at: i * gap, seconds, gain, from, type }));
  }

  swing(weapon: WeaponId, last: boolean): void {
    const low = weapon === 'herring';
    this.rush({ seconds: low ? 0.2 : 0.13, gain: 0.3, from: low ? 500 : 1100, to: low ? 1700 : 3600, q: 1.2 });
    if (last) this.rush({ at: 0.03, seconds: 0.2, gain: 0.2, from: 2600, to: 700, q: 0.8 });
    if (weapon === 'fork') this.note({ seconds: 0.1, gain: 0.05, from: 1900, to: 500, type: 'sawtooth' });
  }

  hit(big: boolean, wet: boolean): void {
    this.note({ seconds: big ? 0.18 : 0.09, gain: big ? 0.5 : 0.3, from: big ? 170 : 230, to: 60, type: 'sine' });
    this.rush({ seconds: big ? 0.16 : 0.07, gain: big ? 0.42 : 0.24, from: wet ? 900 : 2100, to: wet ? 300 : 700, q: 0.6 });
  }

  down(): void {
    this.rush({ seconds: 0.35, gain: 0.3, from: 1800, to: 260, q: 0.6 });
    this.note({ seconds: 0.3, gain: 0.16, from: 420, to: 70, type: 'triangle' });
  }

  hurt(): void {
    this.note({ seconds: 0.2, gain: 0.26, from: 620, to: 240, type: 'sawtooth' });
    this.rush({ seconds: 0.14, gain: 0.32, from: 700, to: 200, q: 0.7 });
  }

  dash(): void {
    this.rush({ seconds: 0.2, gain: 0.26, from: 500, to: 2600, q: 1.3 });
  }

  special(): void {
    this.note({ seconds: 0.6, gain: 0.34, from: 90, to: 260, type: 'sawtooth' });
    this.rush({ seconds: 0.7, gain: 0.36, from: 400, to: 4200, q: 0.7 });
    this.chord([392, 523, 659, 784], 0.05, 0.4, 0.1);
  }

  windup(): void {
    this.note({ seconds: 0.12, gain: 0.06, from: 880, to: 1200, type: 'square' });
  }

  boom(size: number): void {
    this.note({ seconds: 0.35, gain: 0.26 * size, from: 120, to: 34, type: 'sine' });
    this.rush({ seconds: 0.4, gain: 0.26 * size, from: 900, to: 120, q: 0.5 });
  }

  thunder(): void {
    this.rush({ seconds: 0.12, gain: 0.4, from: 5200, to: 1500, q: 0.5 });
    this.rush({ at: 0.05, seconds: 0.5, gain: 0.26, from: 500, to: 90, q: 0.4 });
  }

  shot(): void {
    this.note({ seconds: 0.16, gain: 0.08, from: 760, to: 320, type: 'triangle' });
  }

  vase(): void {
    this.rush({ seconds: 0.22, gain: 0.36, from: 3400, to: 1100, q: 0.6 });
    for (let i = 0; i < 5; i++) this.note({ at: Math.random() * 0.16, seconds: 0.12, gain: 0.07, from: 1700 + Math.random() * 2400, type: 'triangle' });
  }

  chest(): void {
    this.chord([262, 330, 392, 523, 659, 784, 1047], 0.075, 0.5, 0.15);
  }

  level(): void {
    this.chord([392, 494, 587, 784, 988], 0.07, 0.6, 0.14);
  }

  heal(): void {
    this.chord([523, 659, 784], 0.06, 0.35, 0.1, 'sine');
  }

  gate(): void {
    this.rush({ seconds: 0.7, gain: 0.26, from: 300, to: 1600, q: 0.8 });
    this.chord([294, 440, 587], 0.1, 0.6, 0.1);
  }

  die(): void {
    this.chord([392, 349, 294, 220, 147], 0.16, 0.4, 0.17);
  }

  nope(): void {
    this.note({ seconds: 0.12, gain: 0.1, from: 180, to: 130, type: 'square' });
  }

  roar(): void {
    this.note({ seconds: 0.9, gain: 0.34, from: 150, to: 62, type: 'sawtooth' });
    this.note({ seconds: 0.9, gain: 0.2, from: 97, to: 48, type: 'square' });
    this.rush({ seconds: 0.9, gain: 0.3, from: 700, to: 180, q: 0.6 });
  }

  win(): void {
    this.chord([262, 330, 392, 523, 392, 523, 659, 784, 1047], 0.12, 0.8, 0.17);
  }

  tick(): void {
    this.note({ seconds: 0.05, gain: 0.07, from: 740, type: 'square' });
  }

  /** A murmur for each word somebody says, until they have real voices. */
  murmur(who: string, letter: number): void {
    if (who === 'tuna') {
      this.note({ seconds: 0.28, gain: 0.12, from: 620 + (letter % 5) * 40, to: 430, type: 'triangle' });
      return;
    }
    const base = { chorus: 210, phyllis: 330, sharon: 175, doorman: 125, terry: 100, gravy: 120, bronton: 74 }[who] ?? 200;
    this.note({ seconds: 0.06, gain: 0.07, from: base * (1 + (letter % 7) * 0.05), to: base * 0.88, type: who === 'bronton' || who === 'terry' ? 'sawtooth' : 'triangle' });
  }
}
