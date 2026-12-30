/** Where a character's feet are inside its picture: across (`cx`) and down (`ground`). Shared by the art scripts and the renderer. */
export interface Footing {
  w: number;
  h: number;
  cx: number;
  ground: number;
}
export const CAT_SIZE = { w: 36, h: 32, cx: 18, ground: 28 };
export const FOOT: Record<string, Footing> = {
  pot: { w: 34, h: 42, cx: 17, ground: 39 },
  snake: { w: 44, h: 28, cx: 16, ground: 25 },
  bones: { w: 58, h: 50, cx: 19, ground: 46 },
  shade: { w: 40, h: 46, cx: 20, ground: 43 },
  harpy: { w: 54, h: 48, cx: 27, ground: 44 },
  cherub: { w: 46, h: 44, cx: 23, ground: 41 },
  statue: { w: 64, h: 72, cx: 27, ground: 65 },
  terry: { w: 112, h: 100, cx: 47, ground: 93 },
  gravy: { w: 126, h: 92, cx: 52, ground: 85 },
  bronton: { w: 128, h: 142, cx: 60, ground: 134 },
  phyllis: { w: 40, h: 48, cx: 18, ground: 44 },
  sharon: { w: 48, h: 60, cx: 20, ground: 56 },
  doorman: { w: 56, h: 56, cx: 28, ground: 52 },
};
