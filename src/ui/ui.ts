import { BOON_TEXT, DIFFICULTY_TEXT, RELIC_TEXT, WEAPON_TEXT } from '../content/gear.ts';
import { BOSS_SCENES, NAMES, REALM_NAMES, type Line, type Speaker } from '../content/story.ts';
import type { Verse } from '../shared/verse.ts';
import { pocketOf, type Hero } from '../sim/hero.ts';
import { HERO } from '../sim/tuning.ts';
import type { BoonId, BossKind, Difficulty, RealmId, RelicId, WeaponId } from '../sim/types.ts';
import type { Foe, Prompt, World } from '../sim/world.ts';
import { button, clockText, el, setText } from './dom.ts';
import { icon } from './icons.ts';
import { TitleScene } from './titleScene.ts';

const VERBS: Record<Prompt['do'], string> = { open: 'open', talk: 'talk', scratch: 'scratch', leave: 'onwards' };
const DIFFICULTIES: Difficulty[] = ['house', 'alley', 'lion'];

export interface Totals {
  seconds: number;
  felled: number;
  deaths: number;
  vases: number;
}

/** Everything drawn with HTML: bars, speech, menus. It shows what it's told and reports button presses. */
export class Ui {
  onMute: () => void = () => {};
  onPause: () => void = () => {};
  onUse: () => void = () => {};
  onMurmur: (who: Speaker, letter: number) => void = () => {};
  onTick: () => void = () => {};
  touch = matchMedia('(pointer: coarse)').matches;
  private readonly root: HTMLElement;
  private readonly layer = el('div', 'layer');
  private readonly hp = el('i', 'fill');
  private readonly hpLag = el('i', 'lag');
  private readonly hpText = el('span', 'bar-text');
  private readonly rage = el('i', 'fill');
  private readonly rageBar: HTMLElement;
  private readonly xp = el('i', 'fill');
  private readonly level = el('b', 'level');
  private readonly tin = el('div', 'tin');
  private readonly lives = el('div', 'lives');
  private readonly weapon = el('div', 'weapon');
  private readonly bossBar = el('div', 'boss');
  private readonly bossFill = el('i', 'fill');
  private readonly bossName = el('p', 'boss-name');
  private readonly caption = el('p', 'caption');
  private readonly banner = el('div', 'banner');
  private readonly prompt: HTMLButtonElement;
  private readonly muteButton: HTMLButtonElement;
  private readonly title = new TitleScene();
  private captionTimer = 0;
  private bannerTimer = 0;
  private typing = 0;
  private advance: (() => void) | null = null;

  constructor(root: HTMLElement, touchPad: HTMLElement) {
    this.root = root;
    this.rageBar = el('div', 'bar rage', this.rage);
    this.muteButton = button('tool', '', () => this.onMute());
    const pause = button('tool', '', () => this.onPause());
    pause.append(icon('pause'));
    pause.setAttribute('aria-label', 'Pause');
    this.prompt = button('prompt', '', () => this.onUse());
    this.caption.setAttribute('aria-live', 'polite');
    this.bossBar.append(this.bossName, el('div', 'bar', this.bossFill));
    root.append(
      el('div', 'hud',
        el('div', 'vitals', el('div', 'bar hp', this.hpLag, this.hp, this.hpText), this.rageBar, el('div', 'under', this.level, el('div', 'bar xp', this.xp)), el('div', 'pockets', this.tin, this.lives)),
        this.bossBar,
        this.weapon,
      ),
      el('div', 'tools', this.muteButton, pause),
      this.prompt, this.caption, this.banner, touchPad, this.layer,
    );
    this.follow(this.touch);
    // A laptop with a touchscreen can be used either way, so follow whichever was used last.
    addEventListener('pointerdown', (e) => this.follow(e.pointerType === 'touch'), { capture: true });
    addEventListener('keydown', () => this.follow(false), { capture: true });
  }

  private follow(touch: boolean): void {
    this.touch = touch;
    this.root.classList.toggle('is-touch', touch);
  }

  setMuted(muted: boolean): void {
    this.muteButton.replaceChildren(icon(muted ? 'muted' : 'sound'));
    this.muteButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute');
  }

  private open(screen: string, content: HTMLElement, focus?: HTMLElement): void {
    this.close();
    this.root.dataset['screen'] = screen;
    this.layer.replaceChildren(content);
    this.banner.classList.remove('shown');
    this.caption.classList.remove('shown');
    if (!this.touch) focus?.focus({ preventScroll: true });
  }

  private close(): void {
    clearInterval(this.typing);
    this.advance = null;
    this.title.stop();
    this.layer.replaceChildren();
    this.prompt.hidden = true;
  }

  play(): void {
    this.close();
    this.root.dataset['screen'] = 'play';
  }

  /** The key or tap that means "yes, go on". Returns false if nothing was waiting for it. */
  next(): boolean {
    if (!this.advance) return false;
    this.advance();
    return true;
  }

  // ---- while playing

  update(w: World, promptAt: { x: number; y: number } | null, boss: Foe | null): void {
    const { hero } = w;
    this.hp.style.width = `${(100 * hero.hp) / hero.maxHp}%`;
    this.hpLag.style.width = this.hp.style.width;
    setText(this.hpText, `${Math.max(0, Math.ceil(hero.hp))}`);
    this.rage.style.width = `${(100 * hero.fury) / HERO.fury.max}%`;
    this.rageBar.classList.toggle('ready', hero.fury >= HERO.fury.cost);
    this.xp.style.width = `${(100 * hero.xp) / HERO.xpFor(hero.level)}%`;
    setText(this.level, `Level ${hero.level}`);
    this.root.classList.toggle('low', hero.hp > 0 && hero.hp < hero.maxHp * 0.3);
    this.pockets(hero);

    this.bossBar.hidden = !boss;
    if (boss) {
      this.bossFill.style.width = `${Math.max(0, (100 * boss.hp) / boss.maxHp)}%`;
      this.bossBar.classList.toggle('stunned', boss.mode === 'stun');
      setText(this.bossName, BOSS_SCENES[boss.kind as BossKind].title);
    }
    const { prompt } = w;
    this.prompt.hidden = !prompt || !promptAt;
    if (!prompt || !promptAt) return;
    const text = `${this.touch ? '' : 'E '}${VERBS[prompt.do]}`;
    if (this.prompt.dataset['text'] !== text) {
      this.prompt.dataset['text'] = text;
      this.prompt.replaceChildren(...(this.touch ? [VERBS[prompt.do]] : [el('kbd', '', 'E'), VERBS[prompt.do]]));
    }
    this.prompt.style.transform = `translate(${Math.round(promptAt.x)}px, ${Math.round(promptAt.y)}px) translate(-50%, -100%)`;
  }

  private pockets(hero: Hero): void {
    const key = `${hero.sardines}/${pocketOf(hero)}/${hero.lives}/${hero.weapon}/${hero.weapons.length}`;
    if (this.tin.dataset['key'] === key) return;
    this.tin.dataset['key'] = key;
    this.tin.replaceChildren(...Array.from({ length: pocketOf(hero) }, (_, i) => { const fish = this.picture('sardine'); fish.classList.toggle('gone', i >= hero.sardines); return fish; }), el('kbd', '', 'F'));
    this.tin.setAttribute('aria-label', `${hero.sardines} sardines`);
    this.lives.replaceChildren(icon('paw'), `x${hero.lives}`);
    this.lives.setAttribute('aria-label', `${hero.lives} lives`);
    this.weapon.replaceChildren(this.picture(`w_${hero.weapon}`), el('span', '', WEAPON_TEXT[hero.weapon].name), hero.weapons.length > 1 ? el('kbd', '', 'Q') : '');
  }

  private picture(name: string): HTMLImageElement {
    const image = el('img', 'pic');
    image.src = `art/${name}.png`;
    image.alt = '';
    return image;
  }

  /** A line from the Chorus while you're busy. */
  remark(text: string, seconds = 4.2): void {
    clearTimeout(this.captionTimer);
    this.caption.replaceChildren(el('b', '', 'Chorus'), ` ${text}`);
    this.caption.classList.add('shown');
    this.captionTimer = window.setTimeout(() => this.caption.classList.remove('shown'), seconds * 1000);
  }

  private announce(className: string, seconds: number, ...content: HTMLElement[]): void {
    clearTimeout(this.bannerTimer);
    this.banner.className = `banner shown ${className}`;
    this.banner.replaceChildren(...content);
    this.bannerTimer = window.setTimeout(() => this.banner.classList.remove('shown'), seconds * 1000);
  }

  found(gives: { weapon: WeaponId } | { relic: RelicId }): void {
    const text = 'weapon' in gives ? WEAPON_TEXT[gives.weapon] : RELIC_TEXT[gives.relic];
    this.announce('find', 5, this.picture('weapon' in gives ? `w_${gives.weapon}` : `r_${gives.relic}`), el('h2', '', text.name), el('p', '', text.line));
  }

  arrive(id: RealmId): void {
    this.announce('realm', 3.6, el('h2', '', REALM_NAMES[id].name), el('p', '', REALM_NAMES[id].line));
  }

  bossCard(kind: BossKind): void {
    const [name, rest] = [NAMES[kind].split(',')[0]!, BOSS_SCENES[kind].title];
    this.announce('foe', 2.6, el('h2', '', name), el('p', '', rest));
  }

  // ---- talking

  /** Plays a conversation. The world waits. */
  scene(lines: Line[], done: () => void): void {
    let at = -1;
    const plate = el('b', 'plate');
    const words = el('p', 'words');
    const spoken = el('p', 'unseen');
    spoken.setAttribute('aria-live', 'polite');
    words.setAttribute('aria-hidden', 'true');
    const figure = el('div', 'figure');
    const more = el('span', 'more', this.touch ? 'tap' : 'Space');
    const box = el('div', 'speech', plate, words, spoken, more);
    const skip = button('plain skip', 'Skip', () => finish());
    const whole = el('div', 'scene', figure, box, skip);
    this.open('scene', whole);

    const finish = (): void => {
      clearInterval(this.typing);
      this.advance = null;
      done();
    };
    let full = '';
    let shown = 0;
    const go = (): void => {
      if (shown < full.length) {
        shown = full.length;
        words.textContent = full;
        return;
      }
      at += 1;
      const line = lines[at];
      if (!line) {
        finish();
        return;
      }
      const [who, text, alias] = line;
      full = text;
      shown = 0;
      plate.textContent = alias ?? NAMES[who];
      spoken.textContent = `${plate.textContent}: ${text}`;
      whole.dataset['who'] = who;
      if (figure.dataset['who'] !== who) {
        figure.dataset['who'] = who;
        figure.replaceChildren(who === 'tuna' ? el('div', 'tuna-face') : this.picture(`talk_${who}`));
      }
      clearInterval(this.typing);
      this.typing = window.setInterval(() => {
        if (shown >= full.length) return;
        shown += 1;
        words.textContent = full.slice(0, shown);
        if (shown === 1 || full[shown - 1] === ' ') this.onMurmur(who, full.charCodeAt(shown) || 0);
      }, 24);
    };
    this.advance = go;
    whole.addEventListener('pointerdown', (e) => { if (!(e.target instanceof HTMLButtonElement)) go(); });
    go();
  }

  // ---- menus

  showTitle(o: { difficulty: Difficulty; canContinue: string | null; onStart: (d: Difficulty) => void; onContinue: () => void }): void {
    let chosen = o.difficulty;
    const note = el('p', 'note', DIFFICULTY_TEXT[chosen].line);
    const picks = DIFFICULTIES.map((d) => {
      const b = button('pick', DIFFICULTY_TEXT[d].name, () => choose(d));
      b.setAttribute('role', 'radio');
      return b;
    });
    const choose = (d: Difficulty): void => {
      chosen = d;
      note.textContent = DIFFICULTY_TEXT[d].line;
      picks.forEach((b, i) => { b.classList.toggle('on', DIFFICULTIES[i] === d); b.setAttribute('aria-checked', String(DIFFICULTIES[i] === d)); });
      this.onTick();
    };
    const group = el('div', 'picks', ...picks);
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', 'Difficulty');
    const start = button('big', 'Begin the epic', () => o.onStart(chosen));
    const keys = this.touch ? 'Left thumb walks. Right thumb claws, dodges and rages.' : 'WASD walk, J or click attack, Space dodge, K rage, F eat, Q swap, E talk';
    const menu = el('main', 'menu', el('h1', 'unseen', 'Wrath of Tuna: an epic about a nap'), el('p', 'tagline', 'The gods stole his sunbeam. He would like it back.'), group, note, el('div', 'actions', start, o.canContinue && button('plain', o.canContinue, o.onContinue)), el('p', 'keys', keys));
    this.open('title', el('div', 'title', this.title.canvas, menu), start);
    choose(chosen);
    this.title.start();
  }

  showPause(w: World, onResume: () => void, onQuit: () => void): void {
    const { hero } = w;
    const go = button('big', 'Carry on', onResume);
    const thing = (pic: string, name: string, line: string): HTMLElement => el('li', '', this.picture(pic), el('div', '', el('b', '', name), el('p', '', line)));
    const boons = (Object.entries(hero.boons) as [BoonId, number][]).filter(([, n]) => n > 0).map(([b, n]) => `${BOON_TEXT[b].name}${n > 1 ? ` x${n}` : ''}`);
    this.open('pause', el('div', 'sheet wide', el('h2', '', 'Paused'), el('p', 'dim', 'The cat is washing. It may be some time.'),
      el('ul', 'gear', ...hero.weapons.map((id) => thing(`w_${id}`, WEAPON_TEXT[id].name, `${WEAPON_TEXT[id].line} Rage: ${WEAPON_TEXT[id].rage}.`)), ...hero.relics.map((id) => thing(`r_${id}`, RELIC_TEXT[id].name, RELIC_TEXT[id].line))),
      boons.length > 0 && el('p', 'dim', `Learned: ${boons.join(', ')}.`),
      el('div', 'actions', go, button('plain', 'Give up and go home', onQuit)),
    ), go);
  }

  showGifts(level: number, gifts: BoonId[], owned: Record<BoonId, number>, onPick: (b: BoonId) => void): void {
    const rows = gifts.map((b, i) => {
      const node = button('gift', '', () => onPick(b));
      node.append(el('kbd', '', String(i + 1)), el('div', '', el('b', '', `${BOON_TEXT[b].name}${owned[b] ? ` (${owned[b] + 1})` : ''}`), el('p', '', BOON_TEXT[b].line)));
      return node;
    });
    const sheet = el('div', 'sheet gifts', el('h2', '', `Level ${level}`), el('p', 'dim', 'The Muse offers a gift. He may sniff all three, but he only gets one.'), ...rows);
    this.open('gifts', sheet, rows[0]);
    sheet.addEventListener('keydown', (e) => { const row = rows[Number(e.key) - 1]; if (row) row.click(); });
  }

  showVerse(v: Verse, totals: Totals, next: string, onNext: () => void): void {
    const go = button('big', next, onNext);
    this.open('verse', el('div', 'verse', this.picture('talk_chorus'), el('h2', '', v.title), el('p', 'lines', v.verse), this.facts(totals), el('div', 'omens', el('h3', '', 'What comes next'), ...v.omens.map((o) => el('p', '', o.line))), go), go);
  }

  private facts(t: Totals): HTMLElement {
    const fact = (label: string, value: string): HTMLElement => el('div', '', el('dt', '', label), el('dd', '', value));
    return el('dl', 'facts', fact('Time', clockText(t.seconds)), fact('Felled', String(t.felled)), fact('Lives lost', String(t.deaths)), fact('Vases', String(t.vases)));
  }

  showOver(by: string, onRetry: () => void, onQuit: () => void): void {
    const go = button('big', 'Again, with nine new ones', onRetry);
    this.open('over', el('div', 'sheet', el('h2', '', 'That was all nine'), el('p', '', `The last one went to ${by}. The Chorus has put down its instruments.`), el('p', 'dim', 'He keeps everything he had when he walked into this realm.'), el('div', 'actions', go, button('plain', 'Go home', onQuit))), go);
  }

  showEnding(v: Verse, totals: Totals, difficulty: Difficulty, onHome: () => void): void {
    const go = button('big', 'Home, to the sunbeam', onHome);
    const harder = difficulty === 'lion' ? 'There is no harder setting. There is only the sofa.' : `Next time, try ${DIFFICULTY_TEXT[difficulty === 'house' ? 'alley' : 'lion'].name}.`;
    this.open('ending', el('div', 'verse', el('div', 'tuna-face asleep'), el('h2', '', 'The end, for now. He is asleep.'), el('p', 'lines', v.verse), this.facts(totals), el('p', 'dim', harder), go), go);
  }
}
