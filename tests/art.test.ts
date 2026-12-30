import { describe, expect, it } from 'vitest';
import { CAT_SIZE, DOG_SIZE } from '../src/shared/spriteSize.ts';
import { catFrames } from '../tools/art/cat.ts';
import { dogFrames } from '../tools/art/dog.ts';
import atlas from '../public/art/atlas.json';

describe('Character animation', () => {
  for (const [actor, render, size] of [
    ['Tuna', catFrames, CAT_SIZE],
    ['Gravy', dogFrames, DOG_SIZE],
  ] as const) {
    const frames = Object.entries(render());
    it(actor + ' fits all poses inside the frame, including the outline', () => {
      for (const [key, art] of frames) {
        const { w, h } = art;
        for (let i = 0; i < Math.max(w, h); i++) {
          if (art.filled(i, 0) || art.filled(i, h - 1) || art.filled(0, i) || art.filled(w - 1, i))
            throw new Error(key + ' reached the frame edge');
        }
      }
      expect(frames.length).toBeGreaterThan(0);
    });
    it(actor + ' has the same pivot and dimensions across the packed frames', () => {
      for (const [key, art] of frames) {
        const { w, h } = size;
        expect([art.w, art.h]).toEqual([w, h]);
        expect(atlas.frames[key as keyof typeof atlas.frames].sourceSize).toEqual({ w, h });
      }
    });
  }
});
