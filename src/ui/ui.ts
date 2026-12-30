import { JOB, STYLES, TIPS, type TipName } from '../content/copy.ts';
import type { Bulletin } from '../shared/bulletin.ts';
import type { Prompt } from '../sim/cat.ts';
import type { NightLog } from '../sim/nightLog.ts';
import type { Rating } from '../sim/rating.ts';
import type { World } from '../sim/world.ts';
import { button, clockText, el, setText } from './dom.ts';
import { Hushnet } from './hushnet.ts';
import { Rooftop } from './rooftop.ts';
import { icon } from './icons.ts';

const VERBS: Record<Prompt['do'], string> = { grab: 'Steal aerial', hide: 'Hide in box', leave: 'Leave box', knock: 'Knock over' };
const LIVES = 9;

export interface LostReport {
  reason: 'caught' | 'late';
  steps: string[];
  advice: string;
  livesLeft: number;
}

export interface WonReport {
  bulletin: Bulletin;
  log: NightLog;
  rating: Rating;
  best: number;
  isBest: boolean;
}

/** Everything drawn with HTML: the dashboard, captions, menus. It shows what it's told and reports button presses. */
export class Ui {
  readonly hushnet = new Hushnet();
  private readonly rooftop = new Rooftop();
  private readonly frequency = el(
    'div',
    'frequency',
    el('span', 'meter', ...Array.from({ length: 7 }, () => el('i'))),
    el('span', '', '99.9'),
    el('span', 'unit', 'MHz'),
  );
  onTitle: () => void = () => {};
  onMute: () => void = () => {};
  onPause: () => void = () => {};
  onMurmur: (letter: number) => void = () => {};
  touch = matchMedia('(pointer: coarse)').matches;
  private readonly root: HTMLElement;
  private readonly hud: HTMLElement;
  private readonly clock = el('strong', 'clock-time');
  private readonly goal = el('p', 'goal');
  private readonly lives = el('div', 'lives');
  private readonly muteButton: HTMLButtonElement;
  private readonly tipBox = el('div', 'tip');
  private readonly promptBox = el('div', 'prompt');
  private readonly captions = el('div', 'captions');
  private readonly layer = el('div', 'layer');
  private tipTimer = 0;
  private typing = 0;

  constructor(root: HTMLElement, touchPad: HTMLElement) {
    this.root = root;
    this.muteButton = button('tool', '', () => this.onMute());
    const pause = button('tool pause', '', () => this.onPause());
    const full = button('tool full', '', () => {
      const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      void change.catch(() => {
        full.hidden = true;
      });
    });
    const fullState = () => {
      const active = !!document.fullscreenElement;
      full.replaceChildren(icon(active ? 'shrink' : 'expand'));
      full.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Fullscreen');
      full.hidden = !document.fullscreenEnabled;
    };
    fullState();
    document.addEventListener('fullscreenchange', fullState);
    pause.append(icon('pause'));
    pause.setAttribute('aria-label', 'Pause');
    this.hud = el(
      'div',
      'hud',
      el('section', 'tonight', el('p', 'clock', el('span', '', 'ON AIR IN'), this.clock, this.lives), this.goal),
      this.hushnet.root,
    );
    this.captions.setAttribute('aria-live', 'polite');
    root.append(
      this.hud,
      el('div', 'tools', this.muteButton, full, pause),
      this.promptBox,
      el('div', 'words', this.tipBox, this.captions),
      touchPad,
      this.layer,
    );
    root.classList.toggle('is-touch', this.touch);
    // A laptop with a touchscreen can be used either way, so follow whichever was used last.
    addEventListener(
      'pointerdown',
      (e) => {
        this.touch = e.pointerType === 'touch';
        root.classList.toggle('is-touch', this.touch);
      },
      { capture: true },
    );
  }

  setMuted(muted: boolean): void {
    this.muteButton.replaceChildren(icon(muted ? 'muted' : 'sound'));
    this.muteButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute');
    this.muteButton.setAttribute('aria-pressed', String(muted));
  }

  startNight(world: World, lives: number): void {
    this.close();
    this.hushnet.reset(world.lamps);
    this.captions.replaceChildren();
    this.showLives(this.lives, lives);
    this.root.dataset['screen'] = 'play';
    this.tip(null);
    this.update(world, null);
  }

  private showLives(node: HTMLElement, lives: number): void {
    node.replaceChildren(
      ...Array.from({ length: LIVES }, (_, i) => {
        const paw = icon('paw');
        paw.classList.toggle('spent', i >= lives);
        return paw;
      }),
    );
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', `${lives} of ${LIVES} lives left`);
  }

  update(world: World, promptAt: { x: number; y: number } | null): void {
    setText(this.clock, clockText(world.clock));
    this.clock.classList.toggle('hurry', world.clock < 30);
    setText(this.goal, world.cat.carrying ? JOB.comeBack : JOB.goThere);
    this.hushnet.update(world);

    const { prompt } = world;
    this.promptBox.hidden = !prompt || !promptAt;
    if (!prompt || !promptAt) return;
    const key = this.touch ? 'Paw' : 'E';
    const text = `${key} ${VERBS[prompt.do]}`;
    if (this.promptBox.dataset['text'] !== text) {
      this.promptBox.dataset['text'] = text;
      this.promptBox.replaceChildren(el('kbd', '', key), VERBS[prompt.do]);
    }
    this.promptBox.style.transform = `translate(${Math.round(promptAt.x)}px, ${Math.round(promptAt.y)}px) translate(-50%, -100%)`;
  }

  caption(speaker: string, text: string, seconds = 3.2): void {
    if (this.captions.lastElementChild?.textContent === speaker + ' ' + text) return;
    const line = el('p', 'caption', el('b', '', speaker), ' ', text);
    this.captions.append(line);
    while (this.captions.childElementCount > 2) this.captions.firstElementChild!.remove();
    setTimeout(() => line.remove(), seconds * 1000);
  }

  tip(name: TipName | null, seconds = 7): void {
    clearTimeout(this.tipTimer);
    this.tipBox.classList.toggle('shown', name !== null);
    if (!name) return;
    setText(this.tipBox, this.touch ? TIPS[name].touch : TIPS[name].keys);
    this.tipTimer = window.setTimeout(() => this.tipBox.classList.remove('shown'), seconds * 1000);
  }

  private open(screen: string, content: HTMLElement, focus?: HTMLElement): void {
    this.close();
    this.root.dataset['screen'] = screen;
    this.layer.replaceChildren(content);
    this.layer.scrollTop = 0;
    // So Enter works straight away. Phones don't need it, and it draws a box around the button.
    if (!this.touch) {
      focus?.classList.add('initial');
      focus?.focus({ preventScroll: true });
      focus?.addEventListener('blur', () => focus.classList.remove('initial'), { once: true });
    }
  }

  close(): void {
    this.rooftop.stop();
    clearInterval(this.typing);
    this.layer.replaceChildren();
    this.promptBox.hidden = true;
  }

  /** Back to the game after a pause. */
  resume(): void {
    this.close();
    this.root.dataset['screen'] = 'play';
  }

  showTitle(onStart: () => void): void {
    const go = button('big start', 'Start game', onStart);
    go.prepend(icon('play'));
    const logo = el('img', 'logo');
    Object.assign(logo, { src: 'art/logo.png', alt: 'Nine Lives FM', width: 220, height: 132 });
    const help = button('help', 'How to play', () => {
      const keys = this.touch
        ? [
            ['Stick', 'Walk gently or push far to sprint'],
            ['Pounce', 'Jump a fence'],
            ['Paw', 'Hide, knock things over or steal'],
          ]
        : [
            ['WASD / ↑↓←→', 'Walk quietly'],
            ['Shift', 'Sprint'],
            ['Space', 'Pounce over fences'],
            ['E', 'Hide, distract or steal'],
            ['P / M / R', 'Pause, mute or retry'],
          ];
      const back = button('plain', 'Back', () => this.showTitle(onStart));
      const start = button('big', 'Start game', onStart);
      this.open(
        'help',
        el(
          'main',
          'title',
          this.rooftop.canvas,
          this.frequency,
          el(
            'section',
            'sheet instructions',
            el('p', 'eyebrow', 'NIGHT 01 / LANTERN STREET'),
            el('h2', '', 'Steal the aerial'),
            el('p', '', 'Find the gold aerial on the red TV in the yard to the right. Bring it back to the boat before airtime.'),
            el('p', 'advice', 'The lamps report noise to Gravy. Stay out of his beam. The green dots show where a jump will land.'),
            el('dl', 'keys', ...keys.flatMap(([key, what]) => [el('dt', '', el('kbd', '', key!)), el('dd', '', what!)])),
            el('div', 'actions', start, back),
          ),
        ),
        start,
      );
      this.rooftop.play();
    });
    this.open(
      'title',
      el('main', 'title', this.rooftop.canvas, this.frequency, el('div', 'menu', el('h1', '', logo), el('div', 'choices', go, help))),
      go,
    );
    this.rooftop.play();
  }

  dismissHelp(): void {
    if (this.root.dataset['screen'] === 'help') this.onTitle();
  }

  showPause(onResume: () => void, onRestart: () => void): void {
    const go = button('big', 'Carry on', onResume);
    this.open(
      'pause',
      el(
        'div',
        'sheet',
        el('p', 'eyebrow', 'NIGHT 01 / LANTERN STREET'),
        el('h2', '', 'Paused'),
        el('p', '', 'The cat is pretending to be asleep.'),
        go,
        button('plain', 'Restart night', onRestart),
        button('plain', 'Main menu', this.onTitle),
      ),
      go,
    );
  }

  showLost(report: LostReport, onRetry: () => void): void {
    const over = report.livesLeft === 0;
    const go = button('big', over ? 'Start over with nine lives' : 'Try again', onRetry);
    const lives = el('div', 'lives');
    this.showLives(lives, report.livesLeft);
    this.open(
      'lost',
      el(
        'div',
        'sheet',
        el('p', 'eyebrow', 'NIGHT 01 / LANTERN STREET'),
        el('h2', '', report.reason === 'late' ? 'Dead air' : over ? 'That was all nine' : 'Caught'),
        el(
          'p',
          '',
          report.reason === 'late'
            ? "Three o'clock came and went. Listeners heard eleven minutes of boat."
            : 'Gravy has you by the scruff. He is being very gentle about it.',
        ),
        report.steps.length > 0 && el('h3', '', 'How it happened'),
        report.steps.length > 0 && el('ol', '', ...report.steps.map((s) => el('li', '', s))),
        el('p', 'advice', report.advice),
        lives,
        el('div', 'actions', go, button('plain', 'Main menu', this.onTitle)),
      ),
      go,
    );
  }

  showBroadcast(report: WonReport, onNext: () => void): void {
    const { bulletin, log, rating } = report;
    const spokenText = el('p', 'script');
    spokenText.setAttribute('aria-hidden', 'true');
    const go = button('big', 'Replay', onNext);
    const change = bulletin.changes[0]!;
    const fact = (label: string, value: string): HTMLElement[] => [el('dt', '', label), el('dd', '', value)];
    const after = el(
      'div',
      'after',
      el(
        'div',
        'column',
        el(
          'dl',
          'facts',
          ...fact('Listeners', `${rating.listeners}${report.isBest ? ' (new best)' : ` (best ${report.best})`}`),
          ...fact('Home in', clockText(log.seconds)),
          ...fact('Loudest', log.loudest ? `${Math.round(log.loudest.db)} dB at ${log.loudest.lamp}` : 'not a peep'),
          ...fact('Lamppost alerts', String(log.lampAlerts.length)),
          ...fact('Gravy lost you', log.escapes === 0 ? 'never' : log.escapes === 1 ? 'once' : `${log.escapes} times`),
        ),
        el('div', 'actions', go, button('plain', 'Main menu', this.onTitle)),
      ),
      el(
        'div',
        'column',
        el('p', 'style', el('b', '', STYLES[rating.style].name), ` ${STYLES[rating.style].line}`),
        el('div', 'paper', el('h3', '', 'On the replay'), el('p', '', change.line)),
      ),
    );
    const skip = button('plain skip', 'Skip', () => finish());
    const live = el('span', 'live', 'ON AIR');
    this.open(
      'broadcast',
      el(
        'article',
        'panel radio',
        el('header', '', live, el('b', '', '99.9 Nine Lives FM')),
        el('h2', '', bulletin.headline),
        el('p', 'unseen', bulletin.script),
        spokenText,
        skip,
        after,
      ),
      skip,
    );

    let shown = 0;
    const finish = (): void => {
      clearInterval(this.typing);
      spokenText.textContent = bulletin.script;
      skip.remove();
      if (!after.classList.contains('shown')) {
        after.classList.add('shown');
        if (!this.touch) go.focus({ preventScroll: true });
      }
    };
    this.typing = window.setInterval(() => {
      shown += 1;
      spokenText.textContent = bulletin.script.slice(0, shown);
      if (bulletin.script[shown - 1] === ' ') this.onMurmur(bulletin.script.charCodeAt(shown) || 0);
      if (shown >= bulletin.script.length) finish();
    }, 28);
  }
}
