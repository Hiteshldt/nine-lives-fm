import { writtenBulletin } from './content/bulletins.ts';
import { adviceFor, DOG_SAYS, explainCatch, NEIGHBOURS, newsLine, type TipName } from './content/copy.ts';
import type { Scenery } from './content/night1.scenery.ts';
import type { Sound } from './audio/sound.ts';
import type { Mood, Stage } from './game/stage.ts';
import type { Controls } from './input/controls.ts';
import { parseBulletin, type Bulletin } from './shared/bulletin.ts';
import { clamp, dist } from './sim/geometry.ts';
import { blockAt, surfaceAt } from './sim/grid.ts';
import { rate } from './sim/rating.ts';
import { DT } from './sim/tuning.ts';
import { type LevelDef, type SimEvent, type Vec } from './sim/types.ts';
import { createWorld, step, type World } from './sim/world.ts';
import type { Ui } from './ui/ui.ts';

const BEST_KEY = 'nine-lives-best';
const NINE = 9;

interface Parts {
  level: LevelDef;
  scenery: Scenery;
  stage: Stage;
  ui: Ui;
  sound: Sound;
  controls: Controls;
}

/** Runs a night from title to broadcast: steps the rules, then tells the picture, the sound and the page what happened. */
export class Session {
  world: World;
  mood: Mood = 'title';
  paused = false;
  private readonly p: Parts;
  private lives = NINE;
  private brokenLamps: string[] = [];
  private spareTime = 0;
  private moodTime = 0;
  private slow = 0;
  private waitingForMove = false;
  private uiTimer = 0;
  private readonly seen = new Set<TipName>();
  private lastTip = -Infinity;
  private complaints = 0;

  constructor(parts: Parts) {
    this.p = parts;
    this.world = this.newWorld();
    const { stage, ui, sound, controls } = parts;
    stage.build(this.world, parts.scenery);
    stage.onFrame = (dt) => this.frame(dt);
    ui.onTitle = () => this.title();
    ui.onMute = () => this.mute();
    ui.onPause = () => this.pause(!this.paused);
    ui.onMurmur = (letter) => sound.murmur(letter);
    ui.setMuted(sound.muted);
    controls.onCommand = (command) => {
      if (command === 'mute') this.mute();
      if (command === 'pause') {
        if (this.mood === 'title') ui.dismissHelp();
        else this.pause(!this.paused);
      }
      if (command === 'restart' && ((this.mood === 'play' && !this.paused) || this.mood === 'lost')) this.begin();
    };
    for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => sound.unlock());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause(true);
    });
    this.title();
  }

  private newWorld(): World {
    return createWorld(this.p.level, { seed: Math.floor(Math.random() * 1e9), brokenLamps: this.brokenLamps });
  }

  private setMood(mood: Mood): void {
    this.mood = mood;
    this.moodTime = 0;
    this.p.controls.driving = mood === 'play';
    this.p.controls.release();
  }

  private title(): void {
    this.setMood('title');
    this.paused = false;
    this.lives = NINE;
    this.brokenLamps = [];
    this.seen.clear();
    this.p.stage.cameras.main.setVisible(false);
    this.p.ui.showTitle(() => this.begin());
  }

  /** Starts an attempt. Retrying is instant, because the best stealth runs are the angry ones. */
  begin(waitForMove = false): void {
    this.waitingForMove = waitForMove;
    const { stage, ui, sound } = this.p;
    if (this.lives === 0) this.lives = NINE;
    this.world = this.newWorld();
    this.spareTime = 0;
    this.slow = 0;
    this.paused = false;
    stage.reset(this.world);
    stage.cameras.main.setVisible(true);
    stage.snap(this.world.cat.pos);
    this.setMood('play');
    ui.startNight(this.world, this.lives);
    sound.tick();
    this.lastTip = -Infinity;
    if (waitForMove) ui.tip('walk', 3600);
    else this.tip('walk');
  }

  private mute(): void {
    this.p.ui.setMuted(this.p.sound.toggleMute());
  }

  pause(on: boolean): void {
    if (this.mood !== 'play' || on === this.paused) return;
    this.paused = on;
    this.p.controls.driving = !on;
    this.p.controls.release();
    if (on)
      this.p.ui.showPause(
        () => this.pause(false),
        () => this.begin(),
      );
    else this.p.ui.resume();
  }

  private frame(dt: number): void {
    const { stage, ui, sound, controls } = this.p;
    if (this.mood === 'title') return;
    // Behind a pause or a report the picture holds still.
    if (this.paused || this.mood === 'lost') {
      stage.draw(this.world, this.mood, 1, 0);
      return;
    }
    this.moodTime += dt;
    // A short freeze when he gets you, so it lands.
    this.slow = Math.max(0, this.slow - dt);
    const pace = this.slow > 0 ? 0.12 : 1;

    this.spareTime += dt * pace;
    while (this.spareTime >= DT) {
      this.spareTime -= DT;
      const playing = this.mood === 'play';
      if (!playing) break;
      const input = controls.read();
      // A direct play link can sit on the dock until the player takes control.
      if (this.waitingForMove) {
        if (!input.x && !input.y && !input.pounce && !input.paw) continue;
        this.waitingForMove = false;
        ui.tip(null);
      }
      step(this.world, input);
      for (const event of this.world.events) this.tell(event);
      if (this.world.phase !== 'playing') {
        this.spareTime = 0;
        this.end();
        break;
      }
    }
    if (this.mood === 'caught' && this.moodTime > 1.5) this.lost('caught');
    if (this.mood === 'broadcast') this.tuneIn(dt);

    stage.draw(this.world, this.mood, this.mood === 'play' ? this.spareTime / DT : 1, dt * pace, this.moodTime);
    if (this.mood !== 'play') return;
    sound.tension(
      this.world.dogs.some((d) => d.mode === 'chase'),
      dt,
    );
    this.teach();
    this.uiTimer += dt;
    if (this.uiTimer > 1 / 30) {
      this.uiTimer = 0;
      const { prompt } = this.world;
      // Keep the prompt clear of the new ears, even when hiding in a box.
      const above = prompt?.do === 'grab' ? 80 : prompt?.do === 'leave' ? 41 : 43;
      ui.update(this.world, prompt ? stage.toPage(prompt.at, above) : null);
    }
  }

  private end(): void {
    const { sound, ui } = this.p;
    if (this.world.phase === 'caught') {
      this.setMood('caught');
      this.slow = 0.35;
      this.lives -= 1;
      sound.caught();
      ui.caption('Gravy', '[has you by the scruff]', 1.4);
    } else if (this.world.phase === 'late') this.lost('late');
    else if (this.world.phase === 'home') this.broadcast();
  }

  private lost(reason: 'caught' | 'late'): void {
    const because = this.world.log.caughtBecause;
    this.setMood('lost');
    if (reason === 'late') this.p.sound.deadAir();
    this.p.ui.showLost(
      {
        reason,
        steps: reason === 'caught' ? explainCatch(because) : [],
        advice:
          reason === 'caught' ? adviceFor(because) : 'You have two and a half minutes. The road is quicker than the gardens, but it listens.',
        livesLeft: this.lives,
      },
      () => this.begin(),
    );
  }

  private broadcast(): void {
    const { ui, sound, level } = this.p;
    const { log } = this.world;
    this.setMood('broadcast');
    sound.onAir();
    const rating = rate(log, level.secondsToAir);
    const before = Number(localStorage.getItem(BEST_KEY) ?? 0);
    const isBest = rating.listeners > before;
    if (isBest) localStorage.setItem(BEST_KEY, String(rating.listeners));
    const bulletin = this.tonightsBulletin();
    ui.showBroadcast({ bulletin, log, rating, best: Math.max(before, rating.listeners), isBest }, () => {
      this.brokenLamps = bulletin.changes.filter((c) => c.kind === 'broken_sensor').map((c) => c.target);
      this.lives = NINE;
      this.begin();
    });
  }

  /** Stage 2 asks the server for this first. Either way it has to pass the same checks. */
  private tonightsBulletin(): Bulletin {
    const lamps = this.p.level.lamps.map((l) => l.id);
    const checked = parseBulletin(writtenBulletin(this.world.log), {
      extra_dog: [],
      closed_street: [],
      broken_sensor: lamps,
      helpful_witness: [],
    });
    if (!checked.ok) throw new Error(`The written bulletin broke its own rules: ${checked.problems.join('; ')}`);
    return checked.bulletin;
  }

  private tuneIn(dt: number): void {
    this.uiTimer += dt;
    if (this.uiTimer > 0.55 && this.moodTime > 1.2) {
      this.uiTimer = 0;
      this.p.stage.tuneIn();
    }
  }

  /** Passes one event to everything that shows or plays something. */
  private tell(event: SimEvent): void {
    const { stage, ui, sound } = this.p;
    stage.react(event, this.world);
    const news = newsLine(event);
    if (news) ui.hushnet.news(news.text, news.tone);

    switch (event.type) {
      case 'noise':
        if (event.heard.kind === 'walk' || event.heard.kind === 'sprint') sound.step(event.heard.surface, event.heard.kind === 'sprint');
        break;
      case 'pounce':
        ui.tip(null);
        sound.pounce();
        break;
      case 'land':
        sound.land(event.surface);
        break;
      case 'swipe':
        sound.swipe();
        break;
      case 'hide':
      case 'unhide':
        ui.tip(null);
        sound.box();
        break;
      case 'wobble':
        ui.tip(null);
        sound.wobble();
        break;
      case 'crash': {
        sound.crash(this.side(event.at));
        const window = stage.wake(event.at);
        const night = this.world;
        if (window)
          setTimeout(() => {
            if (this.world === night && this.mood === 'play' && !this.paused)
              ui.caption('A window', NEIGHBOURS[this.complaints++ % NEIGHBOURS.length]!);
          }, 500);
        break;
      }
      case 'grabStart':
        ui.tip(null);
        sound.gnaw();
        break;
      case 'grabbed':
        sound.twang();
        this.tip('run', true);
        break;
      case 'lampListening':
        sound.lampListening(this.side(this.lampAt(event.lamp)));
        break;
      case 'lampAlert':
        sound.lampAlert(this.side(this.lampAt(event.lamp)));
        break;
      case 'dogMessaged':
        sound.message(this.side(this.dogAt(event.dog)));
        ui.caption('Gravy', DOG_SAYS.message);
        break;
      case 'dogCurious':
        if (event.cause.why === 'ears') ui.caption('Gravy', DOG_SAYS.curious, 2);
        break;
      case 'dogChase':
        sound.bark(this.side(this.dogAt(event.dog)));
        ui.caption('Gravy', DOG_SAYS.chase, 2);
        break;
      case 'dogLost':
        ui.caption('Gravy', DOG_SAYS.lost);
        break;
      case 'dogSniff':
        sound.sniff(this.side(event.at), clamp(1 - dist(event.at, this.world.cat.pos) / 12, 0, 1));
        break;
      case 'dogGaveUp':
        sound.sigh(this.side(this.dogAt(event.dog)));
        ui.caption('Gravy', DOG_SAYS.gaveUp);
        break;
      default:
    }
  }

  private side(at: Vec): number {
    return clamp((at.x - this.world.cat.pos.x) / 14, -0.9, 0.9);
  }

  private lampAt(id: string): Vec {
    return this.world.lamps.find((l) => l.id === id)!.at;
  }

  private dogAt(id: string): Vec {
    return this.world.dogs.find((d) => d.id === id)!.pos;
  }

  /** Shows a tip the first time it comes up. A tip already on screen gets a moment to be read, unless this one can't wait. */
  private tip(name: TipName, urgent = false): void {
    if (this.seen.has(name) || (!urgent && this.world.time - this.lastTip < 2.6)) return;
    this.seen.add(name);
    this.lastTip = this.world.time;
    this.p.ui.tip(name);
  }

  /** Teaches by watching what the player is next to, or what they just did. */
  private teach(): void {
    const { cat, time, prompt, grid, lamps } = this.world;
    if (cat.hiddenIn || cat.pounce || cat.grab !== null) return;
    const nextToFence = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => blockAt(grid, cat.pos.x + dx! * 1.15, cat.pos.y + dy! * 1.15) === 'fence');
    if (cat.gait === 'sprint') {
      this.seen.add('sprint');
      this.tip('ring');
    }
    if (lamps.some((l) => l.state === 'listening' && l.ear.heard?.kind === 'sprint')) this.tip('lamp', true);
    if (prompt?.do === 'grab') this.tip('loot', true);
    else if (prompt?.do === 'hide') this.tip('box');
    else if (prompt?.do === 'knock') this.tip('knock');
    else if (nextToFence) this.tip('fence');
    else if (cat.gait === 'walk' && ['leaves', 'gravel'].includes(surfaceAt(grid, cat.pos))) this.tip('loud');
    else if (time > 7) this.tip('sprint');
  }
}
