import type { Sound } from './audio/sound.ts';
import { ORDER, realmOf } from './content/realms.ts';
import { PLAYS } from './content/plays.ts';
import { BOSSES_SAY, CHATS, REMARKS, REMATCH, type Speaker } from './content/story.ts';
import { writtenVerse } from './content/verses.ts';
import { Director } from './game/director.ts';
import { hitStop } from './game/react.ts';
import { pile, Sunbeam, theft } from './game/scenes.ts';
import type { Stage } from './game/stage.ts';
import type { Controls } from './input/controls.ts';
import { FOOT } from './shared/spriteSize.ts';
import { parseVerse, type Verse } from './shared/verse.ts';
import { totalFelled } from './sim/deeds.ts';
import { angleTo, dist } from './sim/geometry.ts';
import { newSave, type HeroSave } from './sim/hero.ts';
import { DT, HERO } from './sim/tuning.ts';
import type { BossKind, Difficulty, OmenKind, RealmId, SimEvent, Vec } from './sim/types.ts';
import { bossOf, createWorld, LAST_WORDS, markOf, offerGifts, saveOf, step, takeGift, type Mark, type World } from './sim/world.ts';
import type { Totals, Ui } from './ui/ui.ts';

const SAVE_KEY = 'tuna-save-3';
/** The line of the last scene in which he goes to sleep. */
const NAP_LINE = 1;

/** An adventure in progress, as kept in the browser between visits. */
interface Journey {
  difficulty: Difficulty;
  realm: RealmId;
  hero: HeroSave;
  omens: OmenKind[];
  totals: Totals;
  /** How far he's got in this realm, if he's passed a scratching post. */
  mark: Mark | null;
}

interface Parts {
  stage: Stage;
  ui: Ui;
  sound: Sound;
  controls: Controls;
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const freshTotals = (): Totals => ({ seconds: 0, felled: 0, deaths: 0, vases: 0, treats: 0, kittens: 0 });
/** Who makes what noise when they open their mouths. */
const VOICES: Record<BossKind, [string, number]> = { terry: ['grumble', 0.75], maureen: ['hiss', 0.9], gravy: ['bark', 0.9], colin: ['oaf', 0.95], bronton: ['grumble', 0.6], duchess: ['meow', 0.62] };

/** Runs the adventure: steps the rules, then tells the picture, the sound and the page what happened. */
export class Session {
  world: World;
  /** The world only moves in 'play'. Everything else holds it still behind a page. */
  mode: 'title' | 'play' | 'scene' | 'menu' = 'title';
  private readonly p: Parts;
  private journey: Journey;
  private spare = 0;
  /** How fast time goes. Below 1 is slow motion. */
  private pace = 1;
  private hold = 0;
  private uiTimer = 0;
  private focus: Vec | null = null;
  private chats: Record<string, number> = {};
  private said = new Set<string>();
  private busy = false;
  /** The boss whose last scene is due. Timed by the game's clock, so pausing can't skip it. */
  private beaten: { kind: BossKind; at: Vec } | null = null;
  /** A scene that starts as soon as this step is over, or a moment later. */
  private due: { id: string; at: Vec; wait: number } | null = null;
  private director: Director | null = null;

  constructor(parts: Parts) {
    this.p = parts;
    this.journey = { difficulty: 'alley', realm: 'ruins', hero: newSave(), omens: [], totals: freshTotals(), mark: null };
    this.world = this.newWorld();
    const { stage, ui, sound, controls } = parts;
    stage.build(this.world);
    stage.onFrame = (dt) => this.frame(dt);
    ui.onMute = () => ui.setMuted(sound.toggleMute());
    ui.onPause = () => this.pause();
    ui.onUse = () => controls.press('use');
    ui.onSpeak = (who, loud) => this.voice(who, loud);
    stage.onNoise = (what, at) => {
      if (what === 'thunder') sound.play('thunder', { gain: 0.5, rate: 0.7 });
      else sound.play('meow', { gain: 0.5, rate: 1.9, from: at, ear: this.world.hero.at });
    };
    stage.onCaught = () => sound.play('tick', { gain: 0.22, rate: 1.5 });
    ui.onTick = () => sound.tick();
    ui.setMuted(sound.muted);
    controls.onCommand = (command) => {
      if (command === 'mute') ui.onMute();
      if (command === 'pause') this.pause();
      if (command === 'next' && this.mode === 'scene') ui.next();
    };
    for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => sound.unlock());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play') this.pause(); });
    this.title();
  }

  private newWorld(): World {
    const { realm, difficulty, hero, omens, mark } = this.journey;
    return createWorld(realmOf(realm), { difficulty, hero, omens, mark, seed: Math.floor(Math.random() * 1e9) });
  }

  private setMode(mode: Session['mode']): void {
    this.mode = mode;
    this.p.controls.driving = mode === 'play';
    this.p.controls.release();
  }

  // ---- the shape of the story

  private title(): void {
    this.setMode('title');
    this.p.sound.setRain(0);
    this.p.sound.setHeat(0);
    this.p.sound.enter('ruins');
    const saved = this.load();
    this.p.ui.showTitle({
      difficulty: saved?.difficulty ?? this.journey.difficulty,
      canContinue: saved ? ORDER.indexOf(saved.realm) + 1 : null,
      onStart: (difficulty) => {
        this.journey = { difficulty, realm: 'ruins', hero: newSave(), omens: [], totals: freshTotals(), mark: null };
        this.said.clear();
        void this.enter(true);
      },
      onContinue: () => {
        this.journey = saved!;
        void this.enter();
      },
    });
  }

  private load(): Journey | null {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Journey | null;
      return saved && ORDER.includes(saved.realm) && Array.isArray(saved.hero?.weapons) && Array.isArray(saved.hero.freed) ? saved : null;
    } catch {
      return null;
    }
  }

  /** Walks into a realm. The first time, there's something to see first. */
  private async enter(opening = false): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const { stage, ui, sound } = this.p;
    const { realm } = this.journey;
    if (realm !== 'ruins') this.keep();
    await stage.fetch(realm);
    this.busy = false;
    this.world = this.newWorld();
    this.focus = null;
    this.beaten = null;
    this.due = null;
    this.spare = 0;
    this.pace = 1;
    stage.build(this.world);
    sound.setRain(0);
    sound.setHeat(0);
    sound.enter(realm);
    const { start } = this.world.realm;
    const begin = (): void => {
      if (opening) Object.assign(this.world.hero, { at: { ...start }, prev: { ...start } });
      this.focus = null;
      this.resume();
      ui.arrive(realm);
      ui.hint(false);
      if (realm === 'ruins') setTimeout(() => { if (this.journey.realm === 'ruins') ui.hint(true); }, 1200);
      // Fetch the next chapter's picture while there's nothing else to do.
      const after = ORDER[ORDER.indexOf(realm) + 1];
      if (after) setTimeout(() => void stage.fetch(after), 5000);
    };
    if (opening) {
      this.setMode('scene');
      this.focus = { x: start.x, y: start.y - 0.4 };
      const skip = theft(stage, this.world, {
        say: (text, loud) => ui.bubble(text, () => this.over('tuna'), 1.2, loud),
        sound: (name, gain, rate) => sound.play(name, { ...(gain ? { gain } : {}), ...(rate ? { rate } : {}) }),
        done: begin,
      });
      ui.watch(skip);
      void stage.eye(true, 1.1);
      return;
    }
    begin();
    void stage.eye(true, 0.8);
  }

  private keep(): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.journey));
  }

  private resume(): void {
    this.setMode('play');
    this.p.sound.hush(false);
    this.p.ui.play();
  }

  /** Where a speech bubble should point, on the page. */
  private over(who: Speaker): Vec {
    const { stage } = this.p;
    const { hero } = this.world;
    const boss = bossOf(this.world);
    if (who === 'tuna' || !boss) return stage.toPage(hero.at, 30);
    // Three heads, three bubbles, no overlapping.
    const [shift, lift] = { boss: boss.kind === 'gravy' ? [-0.6, 1.3] : [0.4, 1], head2: [2.6, 0.98], head3: [5, 0.6] }[who] as [number, number];
    return stage.toPage({ x: boss.at.x + shift * (Math.cos(boss.heading) < 0 ? -1 : 1), y: boss.at.y }, FOOT[boss.kind]!.ground * lift + 4);
  }

  private voice(who: Speaker, loud: boolean): void {
    const { sound } = this.p;
    if (who === 'tuna') return sound.meow();
    const [name, rate] = VOICES[bossOf(this.world)!.kind as BossKind];
    sound.play(name, { gain: loud ? 0.9 : 0.6, rate: rate * (who === 'boss' ? 1 : who === 'head2' ? 1.35 : 0.8) });
  }

  private pause(): void {
    if (this.mode === 'menu' && !document.hidden) return;
    if (this.mode !== 'play') return;
    this.setMode('menu');
    this.p.sound.hush(true);
    this.p.ui.showPause(this.world, () => this.resume(), () => this.title());
  }

  private gift(): void {
    const { world } = this;
    this.setMode('menu');
    this.p.sound.hush(true);
    this.p.ui.showGifts(offerGifts(world), world.hero.boons, (boon) => {
      takeGift(world, boon);
      this.p.sound.play('level', { gain: 0.6, rate: 1.2 });
      this.resume();
    });
  }

  /** A server function can write this one day. Either way it has to pass the same checks. */
  private verse(): Verse {
    const checked = parseVerse(writtenVerse(this.world.deeds));
    if (!checked.ok) throw new Error(`The written verse broke its own rules: ${checked.problems.join('; ')}`);
    return checked.verse;
  }

  private count(): void {
    const { totals } = this.journey;
    const { deeds } = this.world;
    totals.seconds += deeds.seconds;
    totals.felled += totalFelled(deeds);
    totals.deaths += deeds.deaths;
    totals.vases += deeds.vases;
    totals.treats = this.world.hero.treats;
    totals.kittens = this.world.hero.freed.length;
  }

  private async leaveRealm(): Promise<void> {
    const { ui, sound, stage } = this.p;
    this.count();
    const verse = this.verse();
    const { deeds, realm, treats, cages } = this.world;
    this.setMode('scene');
    sound.hush(true);
    await stage.eye(false, 0.6);
    this.setMode('menu');
    sound.win();
    ui.showVerse(verse, { seconds: deeds.seconds, felled: totalFelled(deeds), deaths: deeds.deaths, vases: deeds.vases, treats: realm.treats.length - treats.length, kittens: cages.filter((c) => !c.solid.on).length }, this.journey.realm, () => {
      // The next realm may take a moment to arrive. A second click mustn't turn two pages.
      if (this.busy) return;
      sound.page();
      const next = ORDER[ORDER.indexOf(this.journey.realm) + 1]!;
      this.journey = { ...this.journey, realm: next, hero: { ...saveOf(this.world.hero), lives: HERO.lives }, omens: verse.omens.map((o) => o.kind), mark: null };
      void this.enter();
    });
  }

  /** He gets it back. */
  private finale(at: Vec): void {
    const { stage, ui, sound } = this.p;
    this.count();
    localStorage.removeItem(SAVE_KEY);
    const beam = new Sunbeam(stage, { x: at.x, y: at.y + 0.5 }, 1.6, 0.7);
    const leave = pile(stage, { x: at.x, y: at.y + 0.3 }, this.world.hero.freed, (name, gain = 0.5, rate = 1) => sound.play(name, { gain, rate }));
    stage.shade = 0xa898c8;
    sound.play('level', { gain: 0.8, rate: 0.8 });
    sound.setPurr(true);
    const end = (): void => {
      clearTimeout(timer);
      beam.destroy();
      leave();
      stage.shade = null;
      sound.setPurr(false);
      this.setMode('menu');
      sound.win();
      ui.showEnding(this.verse(), this.journey.totals, this.world.hero.freed, () => this.title());
    };
    const timer = window.setTimeout(end, 9500);
    ui.watch(end);
  }

  // ---- every frame

  private frame(dt: number): void {
    const { stage, ui, controls, sound } = this.p;
    const { world } = this;
    ui.frame();
    sound.setPurr(this.mode === 'play' && world.hero.napping);
    if (this.mode !== 'play') {
      if (this.mode === 'scene') this.director?.tick(dt);
      if (this.mode !== 'title') stage.draw(world, 1, this.mode === 'scene' ? dt : 0, this.focus);
      return;
    }
    this.hold = Math.max(0, this.hold - dt);
    this.pace += (1 - this.pace) * Math.min(1, dt * 1.6);
    // Everything stops for a moment when a hit lands. That's what makes it feel like one.
    const rate = (this.hold > 0 ? 0.05 : 1) * this.pace;
    this.spare += dt * rate;
    while (this.spare >= DT && this.mode === 'play') {
      this.spare -= DT;
      const spot = stage.toWorld(controls.mouse.x, controls.mouse.y);
      step(world, controls.read(angleTo(world.hero.at, { x: spot.x, y: spot.y + 0.4 })));
      for (const event of [...world.events]) this.tell(event);
      if (world.phase === 'over') this.gone();
    }
    if (this.mode !== 'play') return;
    if (this.due && (this.due.wait -= dt) <= 0) {
      void this.perform(this.due.id, this.due.at);
      return;
    }
    if (this.beaten && world.sinceBoss > LAST_WORDS - 0.1) {
      this.lastWords(this.beaten);
      return;
    }
    if (!this.beaten && world.gifts > 0 && this.hold === 0 && world.phase === 'playing') this.gift();
    stage.draw(world, this.spare / DT, dt * Math.max(0.25, rate), null);

    this.uiTimer += dt;
    if (this.uiTimer < 1 / 40) return;
    this.uiTimer = 0;
    const boss = bossOf(world);
    const fighting = world.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, world.hero.at) < 11);
    sound.setHeat(boss?.awake && boss.hp > 0 ? 2 : fighting ? 1 : 0);
    ui.update(world, world.prompt ? stage.toPage(world.prompt.at, 44) : null, boss?.awake && boss.hp > 0 ? boss : null);
    if (world.time > 9) ui.hint(false);
    sound.setRain(stage.rain);
  }

  /** Puts on one of the little plays along the way. */
  private async perform(id: string, at: Vec): Promise<void> {
    const { stage, ui, sound } = this.p;
    this.due = null;
    const play = PLAYS[id];
    if (!play) return;
    this.setMode('scene');
    const d = new Director(stage, this.world, {
      bubble: (text, where, seconds, loud) => ui.bubble(text, where, seconds, loud),
      sound: (name, gain, rate) => sound.play(name, { ...(gain ? { gain } : {}), ...(rate ? { rate } : {}) }),
      focus: (spot) => { this.focus = spot; },
    });
    this.director = d;
    ui.watch(() => d.skip());
    await play(d, at);
    d.close();
    this.director = null;
    this.focus = null;
    this.resume();
  }

  private lastWords({ kind, at }: { kind: BossKind; at: Vec }): void {
    const { ui, sound } = this.p;
    this.beaten = null;
    this.focus = at;
    this.setMode('scene');
    const { after } = BOSSES_SAY[kind];
    const place = (who: Speaker): Vec => this.over(who);
    if (kind === 'bronton') {
      ui.strip(after.slice(0, NAP_LINE), place, () => {
        this.napOn(at);
        sound.meow();
        ui.strip(after.slice(NAP_LINE), place, () => this.finale(at));
      });
      return;
    }
    ui.strip(after, place, () => {
      this.focus = null;
      this.resume();
      sound.enter(this.world.realm.id);
    });
  }

  /** The most terrible thing a cat can do to a god. */
  private napOn(god: Vec): void {
    const { hero } = this.world;
    hero.at = { x: god.x, y: god.y + 0.3 };
    hero.prev = { ...hero.at };
    hero.swing = null;
    hero.dash = null;
    hero.napping = true;
  }

  private gone(): void {
    this.setMode('menu');
    this.p.sound.silence();
    this.p.ui.showOver(() => {
      // Nine more, from the last post he passed.
      this.journey.hero.lives = HERO.lives;
      if (this.journey.mark) this.journey.mark.hero.lives = HERO.lives;
      void this.enter();
    }, () => this.title());
  }

  /** Passes one event to everything that shows or plays something. */
  private tell(e: SimEvent): void {
    const { stage, ui, sound } = this.p;
    const { world } = this;
    stage.react(e, world);
    sound.react(e, world);
    this.hold = Math.max(this.hold, hitStop(e));
    switch (e.type) {
      case 'vase': {
        const text = REMARKS.vase[this.journey.totals.vases + e.count];
        if (text) ui.remark(text);
        break;
      }
      case 'chest': ui.found(e.gives); break;
      case 'noFish': ui.remark(REMARKS.noFish, 1.8); break;
      case 'wave': ui.remark(pick(REMARKS.wave), 1.8); break;
      case 'nap': ui.remark(pick(REMARKS.nap), 2.4); break;
      case 'saved': ui.remark(REMARKS.saved); break;
      case 'heroDown':
        this.pace = 0.3;
        if (e.livesLeft === 1) ui.remark(REMARKS.last);
        break;
      case 'lit': case 'post':
        this.journey.mark = markOf(world);
        this.keep();
        break;
      case 'talk': {
        const lines = CHATS[e.id]!;
        const n = this.chats[e.id] ?? 0;
        this.chats[e.id] = n + 1;
        const { at } = world.realm.people.find((p) => p.id === e.id)!;
        ui.bubble(lines[n % lines.length]!, () => stage.toPage(at, FOOT[e.id]!.ground + 4), 2);
        sound.play('giggle', { gain: 0.4, rate: 0.6 });
        break;
      }
      case 'bossWake': {
        const boss = bossOf(world)!;
        const { name, before } = BOSSES_SAY[e.kind];
        const met = `met-${e.kind}-${world.realm.id}`;
        if (this.said.has(met)) {
          ui.bossCard(name);
          break;
        }
        this.said.add(met);
        this.focus = { ...boss.at };
        this.setMode('scene');
        ui.strip(e.kind === 'duchess' && world.realm.id === 'forge' ? REMATCH : before, (who) => this.over(who), () => {
          this.focus = null;
          this.resume();
          ui.bossCard(name);
          sound.shout(e.kind);
          stage.jolt(9);
          stage.lens.kick(0.08, 1.2);
        });
        break;
      }
      case 'scene': this.due = { id: e.id, at: this.world.realm.scenes.find((s) => s.id === e.id)!.at, wait: 0 }; break;
      case 'duelWon':
        this.pace = 0.25;
        sound.enter(world.realm.id);
        this.due = { id: world.realm.id === 'garden' ? 'wonGarden' : 'wonForge', at: { ...e.at }, wait: 1 };
        break;
      case 'freed': ui.remark(REMARKS.freed[(world.hero.freed.length - 1) % REMARKS.freed.length]!, 2); break;
      case 'bossStun': ui.remark(REMARKS.stun[e.kind], 1.8); break;
      case 'bossDown':
        this.pace = 0.16;
        sound.silence();
        this.beaten = { kind: e.kind, at: { ...e.at } };
        break;
      case 'leave':
        if (ORDER.at(-1) === this.journey.realm) this.finale(world.hero.at);
        else void this.leaveRealm();
        break;
      default:
    }
  }
}
