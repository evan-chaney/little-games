/** The single limited palette (GDD section 12). All art draws from this. */
export const PAL = {
  black: '#08080c',
  void: '#0b0b12',
  stone0: '#1b1f2b', // darkest stone / mortar
  stone1: '#262c3b',
  stone2: '#323a4d',
  stone3: '#434d63', // light stone edge
  stone4: '#5a6680',
  torch0: '#7a2e12',
  torch1: '#d9581c', // warm orange
  torch2: '#f59a2b',
  torch3: '#ffd25e', // yellow
  iron0: '#2e3138',
  iron1: '#4c525e',
  iron2: '#7b8494', // iron grey
  iron3: '#b6bfcc', // steel highlight
  white: '#f2f0e6',
  gold0: '#8a5a14',
  gold1: '#d4a12a', // gold
  gold2: '#ffe27a',
  wood0: '#4a2a16',
  wood1: '#6e4123', // brown tunic / wood
  wood2: '#9a6235',
  skin: '#e0a77a',
  zombie0: '#2f5a2a',
  zombie1: '#5f9a3c', // zombie green
  zombie2: '#9cc764',
  cloth: '#4a5370', // tattered clothes
  spider0: '#0e0d12', // near-black spider
  spider1: '#25222d',
  red0: '#7a1020',
  red1: '#d8283c', // red accent (bomb, eyes)
  purple: '#b36bff',
  teal: '#3fd0c9',
  blue: '#6fb8ff',
} as const;

export type PaletteKey = keyof typeof PAL;

export function hex(color: string): number {
  return parseInt(color.slice(1), 16);
}
