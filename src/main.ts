import './ui/style.css';
import { Sound } from './audio/sound.ts';
import { NIGHT_1 } from './content/night1.ts';
import { NIGHT_1_SCENERY } from './content/night1.scenery.ts';
import { openStage } from './game/boot.ts';
import { Controls } from './input/controls.ts';
import { Session } from './session.ts';
import { touchPad } from './ui/touch.ts';
import { Ui } from './ui/ui.ts';

const find = (id: string): HTMLElement => document.getElementById(id)!;

const controls = new Controls();
const stage = await openStage(find('game'));
const fit = (): void => stage.fit(innerWidth, innerHeight, devicePixelRatio);
fit();
addEventListener('resize', fit);

const session = new Session({
  level: NIGHT_1,
  scenery: NIGHT_1_SCENERY,
  stage,
  controls,
  ui: new Ui(find('ui'), touchPad(controls)),
  sound: new Sound(),
});
if (new URLSearchParams(location.search).has('play')) session.begin(true);
find('loading').remove();

// Lets the browser tests read the state of the game. They still have to press real keys to play it.
if (import.meta.env.DEV) Object.assign(window, { session });
