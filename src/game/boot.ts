import Phaser from 'phaser';
import { Stage } from './stage.ts';

/** Starts Phaser with only the parts this game uses. Input and sound are handled elsewhere. */
export function openStage(parent: HTMLElement): Promise<Stage> {
  return new Promise((resolve) => {
    new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      backgroundColor: '#0b0f26',
      pixelArt: true,
      banner: false,
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      scale: { mode: Phaser.Scale.NONE, width: 320, height: 180 },
      scene: new Stage(resolve),
    });
  });
}
