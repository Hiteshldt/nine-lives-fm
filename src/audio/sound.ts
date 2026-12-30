import { clamp, dist } from '../sim/geometry.ts';
import type { BossKind, FoeKind, RealmId, SimEvent, Vec, ZoneLook } from '../sim/types.ts';
import type { World } from '../sim/world.ts';

/** How each place sounds: what plays, what's in the air, and how much it echoes. */
interface Place {
  tracks: string[];
  air: string | null;
  echo: { seconds: number; wet: number };
}

const PLACES: Record<RealmId, Place> = {
  ruins: { tracks: ['ruins_1', 'ruins_2'], air: 'air_birds', echo: { seconds: 0.5, wet: 0.06 } },
  garden: { tracks: ['garden_1', 'garden_2'], air: 'air_birds', echo: { seconds: 0.7, wet: 0.09 } },
  below: { tracks: ['below_1', 'below_2'], air: 'air_cave', echo: { seconds: 2.2, wet: 0.3 } },
  forge: { tracks: ['forge_1'], air: 'air_fire', echo: { seconds: 1.5, wet: 0.2 } },
  above: { tracks: ['above_1', 'above_2'], air: 'air_wind', echo: { seconds: 1.3, wet: 0.16 } },
};

type Shout = [name: string, rate: number, gain: number];
/** What each creature says when it's about to do something, and when it's finished. */
const VOICES: Record<FoeKind, { warn: Shout; down: Shout; hit: string }> = {
  pot: { warn: ['grumble', 1.7, 0.25], down: ['smash', 0.9, 0.9], hit: 'smash' },
  snake: { warn: ['hiss', 1.2, 0.5], down: ['hiss', 0.8, 0.6], hit: 'hit' },
  bones: { warn: ['clank', 0.8, 0.2], down: ['rubble', 1.4, 0.8], hit: 'clank' },
  shade: { warn: ['ghost', 1, 0.8], down: ['ghost', 1.6, 1], hit: 'soul' },
  harpy: { warn: ['squawk', 1, 0.3], down: ['squawk', 0.8, 0.35], hit: 'hit' },
  cherub: { warn: ['giggle', 1, 0.5], down: ['giggle', 0.7, 0.6], hit: 'hit' },
  statue: { warn: ['stone', 0.7, 0.6], down: ['rubble', 0.8, 1], hit: 'stone' },
  satyr: { warn: ['grumble', 1.15, 0.6], down: ['grumble', 0.8, 0.7], hit: 'hit' },
  hedge: { warn: ['leaves', 0.8, 0.9], down: ['leaves', 0.6, 1], hit: 'leaves' },
  ember: { warn: ['fire', 1.6, 0.5], down: ['fire', 1.1, 0.8], hit: 'fire' },
  golem: { warn: ['clank', 0.5, 0.5], down: ['fall', 0.8, 0.9], hit: 'clank' },
  crab: { warn: ['clank', 1.7, 0.25], down: ['rubble', 1.8, 0.6], hit: 'clank' },
  bee: { warn: ['spell', 1.9, 0.25], down: ['pop', 1.6, 0.5], hit: 'hit' },
  bat: { warn: ['squawk', 1.7, 0.2], down: ['squawk', 1.4, 0.3], hit: 'hit' },
  book: { warn: ['page', 0.7, 0.9], down: ['page', 0.5, 1], hit: 'page' },
};
const BOSS_VOICES: Record<BossKind, { shout: Shout; stun: Shout }> = {
  terry: { shout: ['roar', 0.85, 0.9], stun: ['dizzy', 1, 0.7] },
  maureen: { shout: ['shriek', 1, 0.45], stun: ['shriek', 1.4, 0.4] },
  gravy: { shout: ['bark', 0.75, 0.9], stun: ['howl', 1, 0.7] },
  colin: { shout: ['oaf', 0.8, 0.9], stun: ['dizzy', 0.8, 0.7] },
  bronton: { shout: ['roar', 0.65, 0.9], stun: ['snore', 1, 1.2] },
  duchess: { shout: ['hiss', 0.75, 0.9], stun: ['meow', 0.6, 0.8] },
};
const BOOMS: Record<ZoneLook, Shout> = {
  slam: ['slam', 1, 0.75], bolt: ['crack', 1, 0.6], fire: ['fire', 1, 0.45], rock: ['rubble', 0.9, 0.8], ring: ['slam', 0.8, 0.55], charge: ['dash', 1, 0],
  spikes: ['stab', 0.8, 0.45], geyser: ['fire', 0.7, 0.8], thorn: ['leaves', 1.1, 0.7], gaze: ['stone', 0.8, 0.9], quills: ['stab', 1.3, 0.35], magic: ['spell', 0.7, 0.9],
};

const VOLUME = 0.9;
const CROSSFADE = 2.5;
const VOICES_AT_ONCE = 26;

/** Plays recorded sounds from public/sound. Nothing is fetched until the first click, tap or key press. */
export class Sound {
  private context: AudioContext | null = null;
  private out!: GainNode;
  private effects!: GainNode;
  private echo!: ConvolverNode;
  private echoGain!: GainNode;
  private musicTone!: BiquadFilterNode;
  private musicGain!: GainNode;
  private clips: Record<string, [number, number][]> = {};
  private sheet: AudioBuffer | null = null;
  private readonly decks: { player: HTMLAudioElement; gain: GainNode }[] = [];
  private deck = 0;
  private list: string[] = [];
  private song = 0;
  private place: RealmId | null = null;
  private air: { name: string; source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private purr: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private rain: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private rainComing = false;
  private wet = 0;
  private readonly loops = new Map<string, Promise<AudioBuffer>>();
  private heat = 0;
  private hushed = false;
  private playing = 0;
  private last = new Map<string, number>();
  muted: boolean;

  constructor() {
    this.muted = localStorage.getItem('tuna-muted') === '1';
    setInterval(() => this.turnOver(), 250);
    document.addEventListener('visibilitychange', () => {
      if (!this.context) return;
      if (document.hidden) void this.context.suspend();
      else void this.context.resume();
      for (const { player } of this.decks) if (document.hidden) player.pause(); else if (player.src && player === this.decks[this.deck]!.player) void player.play().catch(() => {});
    });
  }

  /** Browsers only allow sound after a click, tap or key press, so this is called from one. */
  unlock(): void {
    if (this.context) {
      if (this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    this.out = context.createGain();
    this.out.gain.value = this.muted ? 0 : VOLUME;
    const squeeze = context.createDynamicsCompressor();
    squeeze.threshold.value = -14;
    squeeze.ratio.value = 5;
    this.out.connect(squeeze).connect(context.destination);
    this.effects = context.createGain();
    this.effects.connect(this.out);
    this.echo = context.createConvolver();
    this.echoGain = context.createGain();
    this.effects.connect(this.echo).connect(this.echoGain).connect(this.out);
    this.musicTone = context.createBiquadFilter();
    this.musicTone.type = 'lowpass';
    this.musicTone.frequency.value = 5000;
    this.musicGain = context.createGain();
    this.musicGain.gain.value = 0.5;
    this.musicTone.connect(this.musicGain).connect(this.out);
    for (let i = 0; i < 2; i++) {
      const player = new Audio();
      player.preload = 'auto';
      const gain = context.createGain();
      gain.gain.value = 0;
      context.createMediaElementSource(player).connect(gain).connect(this.musicTone);
      this.decks.push({ player, gain });
      // Phones only let a player start later if it was first touched during a tap.
      void player.play().catch(() => {});
    }
    // No sound is better than no game, so a failed download just stays quiet.
    this.fetchEffects(context).catch(() => {});
    const { place, list } = this;
    this.place = null;
    if (place) this.enter(place);
    else if (list.length > 0) this.cue(list);
  }

  private async fetchEffects(context: AudioContext): Promise<void> {
    const [clips, sheet] = await Promise.all([fetch('sound/effects.json').then((r) => r.json()), fetch('sound/effects.flac').then((r) => r.arrayBuffer())]);
    this.sheet = await context.decodeAudioData(sheet as ArrayBuffer);
    this.clips = clips as Record<string, [number, number][]>;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('tuna-muted', this.muted ? '1' : '0');
    if (this.context) this.out.gain.setTargetAtTime(this.muted ? 0 : VOLUME, this.context.currentTime, 0.03);
    return this.muted;
  }

  // ---- music and air

  /** Walks into a place: its music, its air and its echo. */
  enter(place: RealmId): void {
    const same = this.place === place && this.list === PLACES[place].tracks;
    this.place = place;
    if (!this.context || same) return;
    const { tracks, air, echo } = PLACES[place];
    this.cue(tracks);
    this.echo.buffer = this.room(echo.seconds);
    this.echoGain.gain.value = echo.wet;
    this.setAir(air).catch(() => {});
  }

  /** A boss brings their own band. */
  boss(kind: BossKind): void {
    this.cue([kind]);
  }

  silence(): void {
    this.list = [];
    this.fadeDecks(0.6);
  }

  /** 0 is a stroll, 1 is a fight, 2 is a boss. The music opens up and gets closer. */
  setHeat(heat: number): void {
    if (heat === this.heat) return;
    this.heat = heat;
    this.mix();
  }

  /** Muffles everything behind a menu. */
  hush(on: boolean): void {
    if (on === this.hushed) return;
    this.hushed = on;
    this.mix();
  }

  private mix(): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.musicTone.frequency.setTargetAtTime(this.hushed ? 700 : [4200, 12000, 20000][this.heat]!, now, 0.5);
    this.musicGain.gain.setTargetAtTime(this.hushed ? 0.34 : [0.46, 0.6, 0.66][this.heat]!, now, 0.4);
  }

  private cue(list: string[]): void {
    this.list = list;
    this.song = 0;
    if (this.context) this.start(list[0]!);
  }

  private fadeDecks(seconds: number): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const { player, gain } of this.decks) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, seconds / 3);
      const { src } = player;
      setTimeout(() => { if (player.src === src && gain.gain.value < 0.02) player.pause(); }, seconds * 1000 + 400);
    }
  }

  private start(name: string): void {
    if (!this.context) return;
    this.fadeDecks(CROSSFADE * 0.7);
    this.deck = 1 - this.deck;
    const { player, gain } = this.decks[this.deck]!;
    player.src = `sound/${name}.mp3`;
    gain.gain.cancelScheduledValues(this.context.currentTime);
    gain.gain.setTargetAtTime(1, this.context.currentTime, 0.5);
    if (!document.hidden) void player.play().catch(() => {});
  }

  /** Starts the next track a little before this one ends, so there's never a hole. */
  private turnOver(): void {
    if (!this.context || this.list.length === 0) return;
    const { player } = this.decks[this.deck]!;
    if (!Number.isFinite(player.duration) || player.duration - player.currentTime > CROSSFADE) return;
    this.song = (this.song + 1) % this.list.length;
    this.start(this.list[this.song]!);
  }

  private loop(name: string): Promise<AudioBuffer> {
    let found = this.loops.get(name);
    if (!found) this.loops.set(name, (found = fetch(`sound/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => this.context!.decodeAudioData(b))));
    // Forget a failure, so walking back in tries again.
    found.catch(() => this.loops.delete(name));
    return found;
  }

  private async startLoop(name: string, volume: number): Promise<{ source: AudioBufferSourceNode; gain: GainNode }> {
    const buffer = await this.loop(name);
    const context = this.context!;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = 0.05;
    source.loopEnd = buffer.duration - 0.05;
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(volume, context.currentTime, 0.8);
    source.connect(gain).connect(this.out);
    source.start();
    return { source, gain };
  }

  private async setAir(name: string | null): Promise<void> {
    const old = this.air;
    if (old?.name === name) return;
    this.air = null;
    if (old) {
      old.gain.gain.setTargetAtTime(0, this.context!.currentTime, 0.4);
      old.source.stop(this.context!.currentTime + 2);
    }
    if (!name) return;
    const started = await this.startLoop(name, 0.7);
    // Somewhere else by the time it arrived.
    if (this.air !== null || !this.place || PLACES[this.place].air !== name) started.source.stop();
    else this.air = { name, ...started };
  }

  /** How hard it's raining, from 0 to 1. */
  setRain(amount: number): void {
    const { context } = this;
    if (!context) return;
    if (amount > 0.05 && !this.rain && !this.rainComing) {
      this.rainComing = true;
      void this.startLoop('air_rain', 0).then((r) => { this.rain = r; }).catch(() => {}).finally(() => { this.rainComing = false; });
    }
    if (this.rain && Math.abs(amount - this.wet) > 0.02) {
      this.wet = amount;
      this.rain.gain.gain.setTargetAtTime(amount * 0.8, context.currentTime, 0.6);
    }
  }

  /** He purrs in his sleep. */
  setPurr(on: boolean): void {
    if (!this.context || on === (this.purr !== null)) return;
    if (!on) {
      this.purr!.gain.gain.setTargetAtTime(0, this.context.currentTime, 0.15);
      this.purr!.source.stop(this.context.currentTime + 1);
      this.purr = null;
      return;
    }
    void this.startLoop('purr', 1).then((p) => { if (this.purr) p.source.stop(); else this.purr = p; }).catch(() => {});
  }

  /** Noise that dies away, which is all an echo is. */
  private room(seconds: number): AudioBuffer {
    const context = this.context!;
    const n = Math.round(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, n, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < n; i++) {
        soft += ((Math.random() * 2 - 1) - soft) * (0.5 - 0.35 * (i / n));
        data[i] = soft * (1 - i / n) ** 3.2;
      }
    }
    return buffer;
  }

  // ---- effects

  /** Plays one take of a sound. `from` and `ear` place it left or right, and make far things quieter. */
  play(name: string, o: { gain?: number; rate?: number; from?: Vec; ear?: Vec; delay?: number } = {}): void {
    const { context, sheet } = this;
    const takes = this.clips[name];
    if (!context || !sheet || !takes || this.muted || context.state !== 'running' || this.playing >= VOICES_AT_ONCE) return;
    const now = context.currentTime;
    if (now - (this.last.get(name) ?? -1) < 0.03) return;
    this.last.set(name, now);
    let gain = o.gain ?? 0.8;
    let pan = 0;
    if (o.from && o.ear) {
      gain /= 1 + (dist(o.from, o.ear) / 9) ** 2;
      pan = clamp((o.from.x - o.ear.x) / 11, -0.75, 0.75);
    }
    if (gain < 0.02) return;
    const [at, length] = takes[Math.floor(Math.random() * takes.length)]!;
    const source = context.createBufferSource();
    source.buffer = sheet;
    source.playbackRate.value = (o.rate ?? 1) * (0.94 + Math.random() * 0.12);
    const level = context.createGain();
    level.gain.value = gain;
    const side = context.createStereoPanner();
    side.pan.value = pan;
    source.connect(level).connect(side).connect(this.effects);
    source.start(now + (o.delay ?? 0), at, length);
    this.playing += 1;
    source.onended = () => { this.playing -= 1; };
  }

  tick(): void { this.play('tick', { gain: 0.5 }); }
  page(): void { this.play('page', { gain: 0.6 }); }
  meow(): void { this.play('meow', { gain: 0.8 }); }
  win(): void { this.play('riches', { gain: 0.5 }); this.play('gong', { gain: 0.6 }); }
  shout(kind: BossKind): void {
    const [name, rate, gain] = BOSS_VOICES[kind].shout;
    this.play(name, { rate, gain });
  }

  /** The sound of one thing the rules say happened. */
  react(e: SimEvent, w: World): void {
    const ear = w.hero.at;
    const say = ([name, rate, gain]: Shout, from?: Vec, delay = 0): void => this.play(name, { rate, gain, delay, ...(from ? { from, ear } : {}) });
    const kindOf = (id: number): FoeKind | BossKind | undefined => w.foes.find((f) => f.id === id)?.kind;
    switch (e.type) {
      case 'swing':
        if (e.weapon === 'yarn') this.play('toss', { gain: 0.45 });
        else this.play(e.weapon === 'fork' ? 'stab' : e.weapon === 'opener' && e.stage < 2 ? 'swing' : 'swingBig', { gain: e.stage === 2 ? 0.7 : 0.5, rate: e.weapon === 'opener' ? 1 : 0.95 });
        break;
      case 'special':
        this.play({ opener: 'dash', herring: 'slap', yarn: 'spell', fork: 'thunder', pan: 'pan', bow: 'toss', wand: 'spell' }[e.weapon], { gain: 0.9, rate: 0.9 });
        this.play('boom', { gain: 0.5 });
        this.play('meow', { gain: 0.35, rate: 1.2 });
        break;
      case 'tooAngry': case 'noFish': this.play('nope', { gain: 0.5 }); break;
      case 'hurtFoe': {
        const kind = kindOf(e.id);
        const own = kind && kind in VOICES ? VOICES[kind as FoeKind].hit : 'hit';
        this.play(e.big ? 'hitBig' : 'hit', { gain: e.big ? 0.8 : 0.55, from: e.at, ear });
        if (own !== 'hit') this.play(own, { gain: 0.3, rate: 1.1, from: e.at, ear });
        if (w.hero.weapon === 'herring') this.play('slap', { gain: 0.55, from: e.at, ear });
        if (w.hero.weapon === 'pan') this.play('pan', { gain: 0.5, from: e.at, ear });
        break;
      }
      case 'foeDown':
        if (e.kind in VOICES) { say(VOICES[e.kind as FoeKind].down, e.at); this.play('pop', { gain: 0.6, from: e.at, ear }); }
        break;
      case 'windup': {
        const kind = kindOf(e.id);
        if (!kind) break;
        if (kind in VOICES) say(VOICES[kind as FoeKind].warn, e.at);
        else if (Math.random() < 0.5) say([BOSS_VOICES[kind as BossKind].shout[0], BOSS_VOICES[kind as BossKind].shout[1] * 1.15, 0.4], e.at);
        break;
      }
      case 'hurtHero': this.play('hitBig', { gain: 0.8 }); this.play('hurt', { gain: 0.7 }); break;
      case 'heroDown': this.play('die', { gain: 0.9 }); this.play('gong', { gain: 0.7, delay: 0.25, rate: 0.8 }); break;
      case 'saved': this.play('meow', { gain: 0.7 }); this.play('level', { gain: 0.6 }); break;
      case 'dash': this.play('dash', { gain: 0.5 }); break;
      case 'shot':
        if (e.look !== 'yarn') this.play({ soul: 'soul', arrow: 'arrow', fire: 'fire', spark: 'spell', shard: 'stone', coal: 'fire', venom: 'hiss', letter: 'page', quill: 'arrow', magic: 'spell' }[e.look], { gain: 0.45, from: e.at, ear });
        break;
      case 'clang': this.play('pan', { gain: 0.9, rate: 1.2 }); break;
      case 'boom': if (!(e.look === 'fire' && e.r < 2)) say(BOOMS[e.look], e.at); if (e.look === 'slam' && e.r > 2) this.play('rubble', { gain: 0.4, from: e.at, ear }); break;
      case 'zap': this.play('crack', { gain: 0.35, rate: 1.3 }); break;
      case 'blink': this.play('ghost', { gain: 0.6, rate: 1.4, from: e.to, ear }); break;
      case 'vase': this.play('smash', { gain: 0.8, from: e.at, ear }); break;
      case 'chest': this.play('chest', { gain: 0.8 }); this.play('riches', { gain: 0.6, delay: 0.2 }); this.play('level', { gain: 0.6, delay: 0.3 }); break;
      case 'treat': this.play('gold', { gain: 0.8 }); this.play('bell', { gain: 0.6, delay: 0.1 }); this.play('meow', { gain: 0.4, delay: 0.25 }); break;
      case 'post': this.play('scratch', { gain: 0.7 }); this.play('bell', { gain: 0.6, delay: 0.15 }); break;
      case 'lit': this.play('bell', { gain: 0.5, rate: 1.3 }); break;
      case 'pick': this.play('pick', { gain: 0.7 }); break;
      case 'eat': this.play('eat', { gain: 0.8 }); if (Math.random() < 0.25) this.play('burp', { gain: 0.5, delay: 0.7, rate: 1.5 }); break;
      case 'swap': this.play('stab', { gain: 0.35 }); break;
      case 'level': this.play('level', { gain: 0.8 }); this.play('bell', { gain: 0.6, rate: 1.2 }); break;
      case 'clash': this.play('pan', { gain: 0.6, rate: 1.6, from: e.at, ear }); break;
      case 'freed': this.play('smash', { gain: 0.7 }); this.play('gate', { gain: 0.5, rate: 1.5 }); this.play('meow', { gain: 0.7, rate: 1.9, delay: 0.15 }); this.play('level', { gain: 0.6, delay: 0.2, rate: 1.2 }); break;
      case 'duelWon': this.play('boom', { gain: 0.8 }); this.play('shriek', { gain: 0.4, rate: 1.3 }); this.play('riches', { gain: 0.6, delay: 0.4 }); break;
      case 'floored': this.play('die', { gain: 0.6, from: e.at, ear }); break;
      case 'revived': this.play('level', { gain: 0.6, rate: 1.2 }); this.play('meow', { gain: 0.5, rate: 1.2 }); break;
      case 'heal': this.play('bell', { gain: 0.5, rate: 1.4 }); break;
      case 'gate': this.play('gate', { gain: 0.8 }); this.play('bell', { gain: 0.5, delay: 0.2 }); break;
      case 'wave': this.play('gong', { gain: 0.5, rate: 1.2 }); this.play('rubble', { gain: 0.5, delay: 0.05 }); break;
      case 'bossWake': this.boss(e.kind); this.shout(e.kind); this.play('gong', { gain: 0.8 }); break;
      case 'bossPhase': this.shout(e.kind); this.play('boom', { gain: 0.7 }); break;
      case 'bossStun': say(BOSS_VOICES[e.kind].stun); if (e.why === 'wall') this.play('rubble', { gain: 0.8 }); this.play('giggle', { gain: 0.35, delay: 0.35 }); break;
      case 'bossDown': this.play('boom', { gain: 1 }); this.play('slam', { gain: 0.8, delay: 0.17 }); this.play('riches', { gain: 0.6, delay: 0.6 }); this.play('gong', { gain: 0.8, delay: 0.5 }); break;
      case 'leave': this.play('portal', { gain: 0.8 }); break;
      default:
    }
  }
}
