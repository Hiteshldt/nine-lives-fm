// Colours as they look under a street lamp. The game's light layer turns them blue in the dark,
// so nothing here is painted "night coloured".

export const INK = '#1a1530';

export const STONE = { main: '#74869a', light: '#90a0ab', dark: '#627383', gap: '#4d5a72' };
export const COBBLE = { main: '#38476d', light: '#495b80', dark: '#313f65', gap: '#23324d' };
export const TARMAC = { main: '#564a79', light: '#696090', dark: '#403c67', line: '#d5d7ea' };
export const GRASS = { main: '#287064', light: '#5fa97b', dark: '#236658', deep: '#246072' };
export const LEAF = { a: '#d08544', b: '#b0603d', c: '#e8ad58', d: '#8f4a39' };
export const SOIL = { main: '#7e594b', light: '#956c5a', dark: '#66453a' };
export const GRAVEL = { main: '#7779a0', light: '#9b9bb6', dark: '#696b91', deep: '#595584' };
export const WOOD = { main: '#b0835a', light: '#cfa478', dark: '#8a6245', deep: '#64452f' };
export const HEDGE = { main: '#218778', light: '#64cf8c', dark: '#236469', deep: '#183d59' };
export const METAL = { main: '#7f89a8', light: '#b1bad3', dark: '#5a6384', deep: '#3d4463' };
export const GLASS = { off: '#3a4270', offLight: '#56609a', offDark: '#2b3159', on: '#ffb548', onLight: '#fffda2', onDark: '#f06b33' };

export interface Paint {
  main: string;
  light: string;
  dark: string;
  deep: string;
}

export const ROOF: Record<'red' | 'teal' | 'plum' | 'mustard' | 'slate' | 'moss', Paint> = {
  red: { main: '#b84c50', light: '#d66d63', dark: '#983c49', deep: '#6f2b3c' },
  teal: { main: '#3f929a', light: '#62b5b3', dark: '#327781', deep: '#255a66' },
  plum: { main: '#80609f', light: '#9f80ba', dark: '#694c87', deep: '#4e3767' },
  mustard: { main: '#c6913f', light: '#e3b45f', dark: '#a57333', deep: '#7a5129' },
  slate: { main: '#66719c', light: '#8590b8', dark: '#525c85', deep: '#3d4567' },
  moss: { main: '#6f8f4e', light: '#90ad66', dark: '#587542', deep: '#405735' },
};

export const WALL: Record<'cream' | 'rose' | 'mint' | 'sky' | 'brick' | 'sand', Paint> = {
  cream: { main: '#e9dabe', light: '#f8eed8', dark: '#cdb99a', deep: '#a8937a' },
  rose: { main: '#dcaaa3', light: '#efc6bd', dark: '#bf8a88', deep: '#976a70' },
  mint: { main: '#adcfb8', light: '#cae4d0', dark: '#8cb19d', deep: '#6b8f82' },
  sky: { main: '#abc0db', light: '#c9d9ec', dark: '#8ba1c1', deep: '#6b80a3' },
  brick: { main: '#b66e5f', light: '#cf8b78', dark: '#96544d', deep: '#71403f' },
  sand: { main: '#dfc08e', light: '#f1d9ad', dark: '#c0a072', deep: '#96795a' },
};
