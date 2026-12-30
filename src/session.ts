import type { Sound } from './audio/sound.ts';
import { ORDER, realmOf } from './content/realms.ts';
import { ARRIVALS, BOSS_SCENES, CHATS, EPILOGUE, PROLOGUE, REMARKS, type Line } from './content/story.ts';
import { writtenVerse } from './content/verses.ts';
import { hitStop, type Stage } from './game/stage.ts';
import type { Controls } from './input/controls.ts';
import { parseVerse, type Verse } from './shared/verse.ts';
import { totalFelled } from './sim/deeds.ts';
import { angleTo, dist } from './sim/geometry.ts';
import { newSave, type HeroSave } from './sim/hero.ts';
import { DT, HERO } from './sim/tuning.ts';
import type { BossKind, Difficulty, OmenKind, RealmId, SimEvent, Vec } from './sim/types.ts';
import { bossOf, createWorld, LAST_WORDS, offerGifts, saveOf, step, takeGift, type World } from './sim/world.ts';
import type { Totals, Ui } from './ui/ui.ts';

const SAVE_KEY = 'tuna-save';
/** The line of the last scene in which he goes to sleep. */
const NAP_LINE = 2;

/** An adventure in progress, as kept in the browser between visits. */
interface Journey {
  difficulty: Difficulty;
  realm: RealmId;
  hero: HeroSave;
  omens: OmenKind[];
  totals: Totals;
}

interface Parts {
  stage: Stage;
  ui: Ui;
  sound: Sound;
  controls: Controls;
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** Runs the adventure: steps the rules, then tells the picture, the sound and the page what happened. */
export class Session {
  world: World;
  /** The world only moves in 'play'. Everything else holds it still behind a page. */
  mode: 'title' | 'play' | 'scene' | 'menu' = 'title';
  private readonly p: Parts;
  private journey: Journey;
  private spare = 0;
  private hold = 0;
  private uiTimer = 0;
  private focus: Vec | null = null;
  private chats: Record<string, number> = {};
  private said = new Set<string>();
  private busy = false;
  /** The boss whose last scene is due. Timed by the game's clock, so pausing can't skip it. */
  private beaten: { kind: BossKind; at: Vec } | null = null;

  constructor(parts: Parts) {
    this.p = parts;
    this.journey = { difficulty: 'alley', realm: 'ruins', hero: newSave(), omens: [], totals: { seconds: 0, felled: 0, deaths: 0, vases: 0 } };
    this.world = this.newWorld();
    const { stage, ui, sound, controls } = parts;
    stage.build(this.world);
    stage.onFrame = (dt) => this.frame(dt);
    ui.onMute = () => ui.setMuted(sound.toggleMute());
    ui.onPause = () => this.pause();
    ui.onUse = () => controls.press('use');
    ui.onMurmur = (who, letter) => sound.murmur(who, letter);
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
    const { realm, difficulty, hero, omens } = this.journey;
    return createWorld(realmOf(realm), { difficulty, hero, omens, seed: Math.floor(Math.random() * 1e9) });
  }

  private setMode(mode: Session['mode']): void {
    this.mode = mode;
    this.p.controls.driving = mode === 'play';
    this.p.controls.release();
  }

  // ---- the shape of the story

  private title(): void {
    this.setMode('title');
    this.p.sound.setHeat(0);
    this.p.sound.play('ruins');
    const saved = this.load();
    this.p.ui.showTitle({
      difficulty: saved?.difficulty ?? this.journey.difficulty,
      canContinue: saved ? `Continue, chapter ${ORDER.indexOf(saved.realm) + 1}` : null,
      onStart: (difficulty) => {
        this.journey = { difficulty, realm: 'ruins', hero: newSave(), omens: [], totals: { seconds: 0, felled: 0, deaths: 0, vases: 0 } };
        this.said.clear();
        void this.enter(PROLOGUE);
      },
      onContinue: () => {
        this.journey = saved!;
        void this.enter(ARRIVALS[saved!.realm] ?? null);
      },
    });
  }

  private load(): Journey | null {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Journey | null;
      return saved && ORDER.includes(saved.realm) && Array.isArray(saved.hero?.weapons) ? saved : null;
    } catch {
      return null;
    }
  }

  /** Walks into a realm, with something to say on the way in. */
  private async enter(lines: Line[] | null): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const { stage, ui, sound } = this.p;
    const { realm } = this.journey;
    if (realm !== 'ruins') localStorage.setItem(SAVE_KEY, JSON.stringify(this.journey));
    await stage.fetch(realm);
    this.busy = false;
    this.world = this.newWorld();
    this.focus = null;
    this.beaten = null;
    this.spare = 0;
    stage.build(this.world);
    sound.setHeat(0);
    sound.play(realm);
    const begin = (): void => {
      this.resume();
      ui.arrive(realm);
      if (realm === 'ruins') setTimeout(() => this.say('start', REMARKS.start[ui.touch ? 1 : 0]!), 3400);
      // Fetch the next chapter's pictures while there's nothing else to do.
      const after = ORDER[ORDER.indexOf(realm) + 1];
      if (after) setTimeout(() => void stage.fetch(after), 5000);
    };
    if (lines) this.talk(lines, begin);
    else begin();
  }

  private resume(): void {
    this.setMode('play');
    this.p.ui.play();
  }

  private talk(lines: Line[], done: () => void): void {
    this.setMode('scene');
    this.p.ui.scene(lines, done);
  }

  private pause(): void {
    if (this.mode === 'menu' && !document.hidden) return;
    if (this.mode !== 'play') return;
    this.setMode('menu');
    this.p.ui.showPause(this.world, () => this.resume(), () => this.title());
  }

  private gift(): void {
    const { world } = this;
    this.setMode('menu');
    this.p.ui.showGifts(world.hero.level - world.gifts + 1, offerGifts(world), world.hero.boons, (boon) => {
      takeGift(world, boon);
      this.p.sound.heal();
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
  }

  private leaveRealm(): void {
    const { ui, sound } = this.p;
    this.count();
    const verse = this.verse();
    const { deeds } = this.world;
    sound.win();
    this.setMode('menu');
    ui.showVerse(verse, { seconds: deeds.seconds, felled: totalFelled(deeds), deaths: deeds.deaths, vases: deeds.vases }, 'Turn the page', () => {
      // The next realm may take a moment to arrive. A second click mustn't turn two pages.
      if (this.busy) return;
      const realm = ORDER[ORDER.indexOf(this.journey.realm) + 1]!;
      this.journey = { ...this.journey, realm, hero: { ...saveOf(this.world.hero), lives: HERO.lives }, omens: verse.omens.map((o) => o.kind) };
      void this.enter(ARRIVALS[realm] ?? null);
    });
  }

  private finale(): void {
    this.count();
    localStorage.removeItem(SAVE_KEY);
    this.talk(EPILOGUE, () => {
      this.setMode('menu');
      this.p.sound.win();
      this.p.ui.showEnding(this.verse(), this.journey.totals, this.journey.difficulty, () => this.title());
    });
  }

  // ---- every frame

  private frame(dt: number): void {
    const { stage, ui, controls } = this.p;
    const { world } = this;
    if (this.mode !== 'play') {
      if (this.mode !== 'title') stage.draw(world, 1, this.mode === 'scene' ? dt : 0, this.focus);
      return;
    }
    this.hold = Math.max(0, this.hold - dt);
    // Everything stops for a moment when a hit lands. That's what makes it feel like one.
    this.spare += this.hold > 0 ? dt * 0.05 : dt;
    while (this.spare >= DT && this.mode === 'play') {
      this.spare -= DT;
      const spot = stage.toWorld(controls.mouse.x, controls.mouse.y);
      step(world, controls.read(angleTo(world.hero.at, { x: spot.x, y: spot.y + 0.4 })));
      for (const event of [...world.events]) this.tell(event);
      if (world.phase === 'over') this.over();
    }
    if (this.mode !== 'play') return;
    if (this.beaten && world.sinceBoss > LAST_WORDS - 0.1) {
      this.lastWords(this.beaten);
      return;
    }
    if (!this.beaten && world.gifts > 0 && this.hold === 0 && world.phase === 'playing') this.gift();
    stage.draw(world, this.spare / DT, this.hold > 0 ? dt * 0.25 : dt, null);

    this.uiTimer += dt;
    if (this.uiTimer < 1 / 40) return;
    this.uiTimer = 0;
    const boss = bossOf(world);
    const fighting = world.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, world.hero.at) < 11);
    this.p.sound.setHeat(boss?.awake && boss.hp > 0 ? 2 : fighting ? 1 : 0);
    ui.update(world, world.prompt ? stage.toPage(world.prompt.at, 44) : null, boss?.awake && boss.hp > 0 ? boss : null);
    if (world.hero.fury >= HERO.fury.cost) this.say('rage', ui.touch ? REMARKS.firstRageTouch : REMARKS.firstRage);
  }

  private lastWords({ kind, at }: { kind: BossKind; at: Vec }): void {
    this.beaten = null;
    this.focus = at;
    const { after } = BOSS_SCENES[kind];
    if (kind === 'bronton') {
      this.talk(after.slice(0, NAP_LINE), () => {
        this.napOn(at);
        this.talk(after.slice(NAP_LINE), () => this.finale());
      });
      return;
    }
    this.talk(after, () => {
      this.focus = null;
      this.resume();
      this.p.sound.play(this.world.realm.id);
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

  private over(): void {
    this.setMode('menu');
    this.p.sound.play(null);
    this.p.ui.showOver(this.world.deeds.lastKiller ?? 'something', () => {
      this.journey.hero.lives = HERO.lives;
      void this.enter(null);
    }, () => this.title());
  }

  /** Something the Chorus only needs to say once. */
  private say(key: string, text: string): void {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.p.ui.remark(text, 5.5);
  }

  /** Passes one event to everything that shows or plays something. */
  private tell(e: SimEvent): void {
    const { stage, ui, sound } = this.p;
    const { world } = this;
    stage.react(e, world);
    this.hold = Math.max(this.hold, hitStop(e));
    switch (e.type) {
      case 'swing': sound.swing(e.weapon, e.stage === 2); break;
      case 'special': sound.special(); break;
      case 'tooAngry': sound.nope(); ui.remark(REMARKS.calm, 2.4); break;
      case 'hurtFoe': sound.hit(e.big, world.hero.weapon === 'herring'); break;
      case 'foeDown': sound.down(); break;
      case 'windup': sound.windup(); break;
      case 'hurtHero': sound.hurt(); break;
      case 'dash': sound.dash(); break;
      case 'shot': if (e.look !== 'yarn') sound.shot(); break;
      case 'boom': if (e.look === 'bolt') sound.thunder(); else if (e.look !== 'charge' && !(e.look === 'fire' && e.r < 2)) sound.boom(e.look === 'rock' ? 0.7 : 1); break;
      case 'zap': sound.thunder(); break;
      case 'vase': {
        sound.vase();
        const text = REMARKS.vase[this.journey.totals.vases + e.count];
        if (text) ui.remark(text);
        break;
      }
      case 'chest': sound.chest(); ui.found(e.gives); break;
      case 'post': sound.heal(); break;
      case 'pick': sound.tick(); break;
      case 'eat': sound.heal(); break;
      case 'noFish': sound.nope(); ui.remark(REMARKS.noFish, 2.4); break;
      case 'swap': sound.tick(); break;
      case 'level': sound.level(); break;
      case 'gate': sound.gate(); ui.remark(pick(REMARKS.gate)); break;
      case 'wave': sound.roar(); ui.remark(pick(REMARKS.wave)); break;
      case 'nap': ui.remark(pick(REMARKS.nap), 3); break;
      case 'saved': sound.level(); ui.remark(REMARKS.saved); break;
      case 'heroDown':
        sound.die();
        if (e.livesLeft > 0) ui.remark(e.livesLeft === 1 ? REMARKS.last : pick(REMARKS.down).replace('{by}', e.by[0]!.toUpperCase() + e.by.slice(1)).replace('{n}', String(e.livesLeft)));
        break;
      case 'talk': {
        const chats = CHATS[e.id]!;
        const n = this.chats[e.id] ?? 0;
        this.chats[e.id] = n + 1;
        this.talk(chats[n % chats.length]!, () => this.resume());
        break;
      }
      case 'bossWake':
        this.focus = { ...bossOf(world)!.at };
        sound.roar();
        if (this.said.has(`met-${e.kind}`)) {
          this.focus = null;
          ui.bossCard(e.kind);
        } else {
          this.said.add(`met-${e.kind}`);
          this.talk(BOSS_SCENES[e.kind].before, () => {
            this.focus = null;
            this.resume();
            ui.bossCard(e.kind);
            sound.roar();
          });
        }
        break;
      case 'bossPhase': sound.roar(); ui.remark(REMARKS.phase[e.kind]); break;
      case 'bossStun': ui.remark(pick(REMARKS.stun[e.kind]), 2.4); break;
      case 'bossDown':
        sound.play(null);
        sound.win();
        this.beaten = { kind: e.kind, at: { ...e.at } };
        break;
      case 'leave':
        if (ORDER.at(-1) === this.journey.realm) this.finale();
        else this.leaveRealm();
        break;
      default:
    }
  }
}
