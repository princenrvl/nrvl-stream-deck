// The ten deck themes. Palettes, accents, wallpapers and card shapes are taken from EmberDeck's theme packs
// (https://github.com/morty8170/EmberDeck, src/ui/src/themePacks.ts; MIT, see licenses/EmberDeck-MIT.txt).
// EmberDeck remaps its stylesheet at build time; here each palette becomes a handful of OKLCH colour tokens.
import type { CSSProperties } from 'react';
import type { SceneId, Scheme } from './Scenes.tsx';

type Palette = { paper: number; peak?: number; ink: number; muted?: number; hue: number; chroma: number; wall: [string, string, string, string] };

export type Theme = {
  id: string;
  name: string;
  tagline: string;
  scheme: Scheme; // the theme's own default
  palettes: Record<Scheme, Palette>;
  accent: Record<Scheme, string>;
  scene: SceneId;
  radius: number; // card corner radius in px at full size
  glass: number; // 0..1, how opaque cards are (1 = solid, no glass)
  dim: number; // darkening (dark) or fading (light) of the wallpaper behind the cards
  font?: string; // UI font
  clockFont?: string;
  decor?: 'hud' | 'stitch' | 'snow' | 'glow' | 'paw' | 'outline';
};

const dark = (paper: number, ink: number, hue: number, chroma: number, wall: Palette['wall'], muted?: number): Palette => ({ paper, ink, hue, chroma, wall, muted });
const light = (paper: number, peak: number, ink: number, hue: number, chroma: number, wall: Palette['wall']): Palette => ({ paper, peak, ink, hue, chroma, wall });

export const THEMES: Theme[] = [
  {
    id: 'ember', name: 'Ember', tagline: 'Warm anthracite, amber and calm glass.', scheme: 'dark',
    palettes: { dark: dark(.168, .976, 40, .012, ['#e29a6a', '#5b3c35', '#2c2327', '#141014'], .82), light: light(.945, .99, .27, 55, .018, ['#fff7ef', '#efdccb', '#e2c9b3', '#f5ebe2']) },
    accent: { dark: '#ffb47a', light: '#c4672c' }, scene: 'dusk', radius: 22, glass: .78, dim: .25,
  },
  {
    id: 'cyber', name: 'Neon horizon', tagline: 'Neon grid, skyline and HUD corners.', scheme: 'dark',
    palettes: { dark: dark(.14, .965, 262, .04, ['#38e8ff', '#24305a', '#141a33', '#070a16']), light: light(.95, .992, .25, 245, .02, ['#e9fbff', '#c8dcef', '#a9c4e0', '#eef4fa']) },
    accent: { dark: '#22e4ff', light: '#0a86b0' }, scene: 'grid', radius: 10, glass: .78, dim: .18,
    font: '"Avenir Next Condensed", "DIN Condensed", system-ui, sans-serif', clockFont: '"Avenir Next Condensed", "DIN Condensed", system-ui, sans-serif', decor: 'hud',
  },
  {
    id: 'sakura', name: 'Cherry blossom', tagline: 'Pale pink blossoms and a distant mountain.', scheme: 'light',
    palettes: { light: light(.945, .993, .3, 0, .028, ['#fff4f7', '#f3d6df', '#e6b8c6', '#f8edf1']), dark: dark(.19, .96, 340, .035, ['#ff9fbf', '#4d2a3d', '#2c1924', '#170d13']) },
    accent: { light: '#c94a75', dark: '#ff9fbf' }, scene: 'sakura', radius: 24, glass: .84, dim: .03,
  },
  {
    id: 'ocean', name: 'Deep sea', tagline: 'Light rays, sea grass and jellyfish.', scheme: 'dark',
    palettes: { dark: dark(.18, .96, 212, .04, ['#5ff2df', '#174a5c', '#0d2c3c', '#061722']), light: light(.945, .99, .28, 200, .03, ['#effdfc', '#c9ece9', '#a3d8d6', '#e6f6f5']) },
    accent: { dark: '#3fe0c5', light: '#0e8a86' }, scene: 'ocean', radius: 28, glass: .76, dim: .12, decor: 'glow',
  },
  {
    id: 'space', name: 'Starry night', tagline: 'Nebulae, a ringed planet and stars.', scheme: 'dark',
    palettes: { dark: dark(.13, .965, 292, .045, ['#c3a6ff', '#33275e', '#1b1538', '#09071a']), light: light(.95, .992, .27, 290, .022, ['#f8f5ff', '#ddd5f3', '#c2b6e8', '#f1edfb']) },
    accent: { dark: '#b18cff', light: '#6b4fd1' }, scene: 'space', radius: 20, glass: .76, dim: .1,
  },
  {
    id: 'winter', name: 'Winter magic', tagline: 'Snowy forest, aurora and frosted cards.', scheme: 'dark',
    palettes: { dark: dark(.19, .97, 245, .045, ['#9fe3ff', '#29415f', '#172840', '#0b1424'], .9), light: light(.95, .995, .28, 240, .025, ['#f6fbff', '#d9e8f5', '#bcd3e8', '#eef5fb']) },
    accent: { dark: '#8fd8ff', light: '#2f7fb8' }, scene: 'winter', radius: 22, glass: .76, dim: .12, decor: 'snow',
  },
  {
    id: 'cozy', name: 'Fireside', tagline: 'Fairy lights, rain on the window, a warm glow.', scheme: 'dark',
    palettes: { dark: dark(.19, .955, 50, .03, ['#f0b37a', '#5a3a28', '#32221a', '#1a120d']), light: light(.92, .975, .28, 52, .035, ['#fff1df', '#e8cfb1', '#d3b08a', '#f1e3d0']) },
    accent: { dark: '#f2a65a', light: '#b5652e' }, scene: 'cabin', radius: 24, glass: .8, dim: .12, clockFont: 'ui-serif, "New York", Georgia, serif', decor: 'glow',
  },
  {
    id: 'cats', name: 'Cat café', tagline: 'Pastel lavender, cats on the sill, paw prints.', scheme: 'light',
    palettes: { light: light(.935, .99, .31, 310, .03, ['#fbf3ff', '#e5d5f0', '#cdb6e0', '#f3ebf8']), dark: dark(.2, .955, 305, .035, ['#c9a8ff', '#4a3360', '#2a1e38', '#160f1f']) },
    accent: { light: '#8c55c9', dark: '#c9a8ff' }, scene: 'catnap', radius: 30, glass: .84, dim: .04, clockFont: 'ui-rounded, system-ui, sans-serif', decor: 'paw',
  },
  {
    id: 'bear', name: 'Honey bear', tagline: 'Cream, beige and brown; a bear in the woods.', scheme: 'light',
    palettes: { light: light(.925, .985, .3, 62, .032, ['#fff6e6', '#ecd6b6', '#d9b98f', '#f4e8d6']), dark: dark(.2, .95, 58, .028, ['#d2a875', '#6b4a33', '#3d2a1e', '#21160f']) },
    accent: { light: '#9a5f32', dark: '#e7b072' }, scene: 'bearwood', radius: 26, glass: .82, dim: .05, clockFont: 'ui-rounded, system-ui, sans-serif', decor: 'stitch',
  },
  {
    id: 'flat', name: 'Flat', tagline: 'Near-black cards with a fine edge, one orange accent, no glass.', scheme: 'dark',
    palettes: { dark: dark(.115, .985, 45, .004, ['#3a3634', '#1c1a19', '#0e0d0d', '#050505']), light: light(.965, .995, .22, 45, .004, ['#ffffff', '#ebe9e7', '#d9d6d3', '#f5f4f3']) },
    accent: { dark: '#ff8a1f', light: '#bf5408' }, scene: 'black', radius: 16, glass: 1, dim: 0, decor: 'outline',
  },
];

export const themeById = (id: string | null | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0]!;

const n = (x: number) => Math.round(x * 1000) / 1000;
const ok = (l: number, c: number, h: number, a = 1) => `oklch(${n(l)} ${n(c)} ${n(h)}${a < 1 ? ` / ${n(a)}` : ''})`;

/** The CSS custom properties that paint the whole app in this theme. */
export function themeVars(t: Theme, scheme: Scheme): CSSProperties {
  const p = t.palettes[scheme];
  const isLight = scheme === 'light';
  const surface = isLight ? (p.peak ?? .99) : p.paper + .07;
  // Glass opacity: EmberDeck's pane is about .29 + glass * .31 over the wallpaper; light themes need a little more.
  const pane = Math.min(1, t.glass >= 1 ? 1 : .2 + t.glass * (isLight ? .5 : .42));
  return {
    '--bg': ok(p.paper, p.chroma, p.hue),
    '--surface': ok(surface, p.chroma, p.hue),
    '--pane': ok(isLight ? surface : p.paper + .05, p.chroma * (isLight ? .8 : 1), p.hue, pane),
    '--key-bg': ok(isLight ? surface : p.paper + .1, p.chroma, p.hue, t.glass >= 1 ? 1 : Math.min(1, pane + .12)),
    '--text': ok(p.ink, p.chroma * .5, p.hue),
    '--muted': ok(p.muted ?? (isLight ? p.ink + .2 : p.ink - .2), p.chroma, p.hue),
    '--line': isLight ? 'oklch(0 0 0 / .1)' : 'oklch(1 0 0 / .14)',
    '--edge': isLight ? 'oklch(1 0 0 / .7)' : 'oklch(1 0 0 / .2)',
    '--accent': t.accent[scheme],
    '--accent-text': isLight ? '#ffffff' : '#140e0a',
    '--radius': `${t.radius}px`,
    '--wall-a': p.wall[0], '--wall-b': p.wall[1], '--wall-c': p.wall[2], '--wall-base': p.wall[3],
    '--wall-dim': String(t.dim),
    '--font': t.font ?? '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
    '--clock-font': t.clockFont ?? t.font ?? '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
    colorScheme: scheme,
  } as CSSProperties;
}
