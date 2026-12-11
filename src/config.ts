// Shared constants, the optional art slots, and tuning.

export interface NRect { x: number; y: number; w: number; h: number }

export type LoaderKey = 'ch1' | 'ch4';

export interface LoaderArt {
  key: LoaderKey;
  file: string;
  chapter: string;
  caption: string;
  /** Normalized inner rect of a baked loading track, if the PNG has one (auto-detected otherwise). */
  track: NRect | null;
}

/**
 * Optional 16:9 PNGs in public/assets. When a file is missing the game draws its own
 * noir title card / loader, so new art can be dropped in later without code changes.
 */
export const LOADERS: Record<LoaderKey, LoaderArt> = {
  ch1: { key: 'ch1', file: 'load-ch1.png', chapter: 'CHAPTER 1', caption: 'THE BOULEVARD', track: null },
  ch4: { key: 'ch4', file: 'load-midnight-massacre.png', chapter: 'CHAPTER 4', caption: 'MIDNIGHT MASSACRE', track: null },
};

export const TITLE_FILE = 'sleigh-title.png';

export function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/${file}`;
}

/** Colorful noir: Wolf Among Us night tones, heavy ink, neon + Christmas spot colors. */
export const PALETTE = {
  ink: '#0d0818',
  night: '#1a0f33',
  night2: '#2a1650',
  violet: '#4b2a85',
  teal: '#1d5a72',
  tealLight: '#3aa0b8',
  snow: '#e8e4ff',
  snowShade: '#a9a0e0',
  red: '#ff2340',
  blood: '#d40024',
  bloodDark: '#7a0018',
  green: '#7dff4a',
  zombie: '#8fd65a',
  zombieShade: '#4f8f3a',
  gold: '#ffc83a',
  pink: '#ff2e9a',
  cyan: '#2ee6ff',
  skin: '#f2b48a',
  skinShade: '#c97a5a',
  white: '#fff8ec',
};

export const TUNING = {
  playerHp: 5,
  hurtInvuln: 0.9,
  shellsLoadedMax: 2,
  startSpare: 40,
  pellets: 7,
  /** Pellet scatter radius as a fraction of view height (light-gun spread). */
  spread: 0.045,
  shotCooldown: 0.22,
  reloadTime: 0.85,

  giftFlight: 0.75,
  giftBlast: 2.2, // world-unit radius of a missed gift's festive explosion

  zombieHp: 4,
  zombieSpeed: 1.25,
  attackRange: 1.7,
  attackWindup: 0.75,
  attackCooldown: 1.3,
  survivorGrace: 6, // seconds before an unsaved survivor gets bitten

  finaleSpare: 40,
  bossHp: 130,
  rudolphHp: 90,
  hordeCap: 7,
  laneX: [-3, 0, 3] as const,
};
