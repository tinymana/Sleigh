// Shared constants, the optional art slots, and tuning.

export interface NRect { x: number; y: number; w: number; h: number }

export type LoaderKey = 'ch1' | 'ch2' | 'ch3' | 'ch4';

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
  ch1: { key: 'ch1', file: 'load-ch1.png', chapter: 'CHAPTER 1', caption: 'THE BOULEVARD', track: { x: 0.0239, y: 0.9362, w: 0.3296, h: 0.0287 } },
  // Measured from the supplied art (inner area of the baked gold track).
  ch2: { key: 'ch2', file: 'load-ch2.png', chapter: 'CHAPTER 2', caption: 'CLUB TINSEL', track: { x: 0.0251, y: 0.9277, w: 0.3236, h: 0.0351 } },
  ch3: { key: 'ch3', file: 'load-ch3.png', chapter: 'CHAPTER 3', caption: 'THE MALL', track: { x: 0.0197, y: 0.9447, w: 0.3678, h: 0.0255 } },
  ch4: { key: 'ch4', file: 'load-midnight-massacre.png', chapter: 'CHAPTER 4', caption: 'MIDNIGHT MASSACRE', track: { x: 0.0305, y: 0.9097, w: 0.4139, h: 0.0457 } },
};

export const TITLE_FILE = 'sleigh-title.png';

/** Boss intro cards: the empty purple band (normalized) is where the name goes. */
export const BOSS_CARDS: Record<'rudolph' | 'jesus' | 'gangrene' | 'chad', { file: string; band: NRect }> = {
  rudolph: { file: 'boss-rudolph.png', band: { x: 0.03, y: 0.378, w: 0.47, h: 0.229 } },
  jesus: { file: 'boss-jesus.png', band: { x: 0.03, y: 0.42, w: 0.43, h: 0.175 } },
  gangrene: { file: 'boss-gangrene.png', band: { x: 0.03, y: 0.369, w: 0.47, h: 0.243 } },
  chad: { file: 'boss-chad.png', band: { x: 0.03, y: 0.366, w: 0.4, h: 0.229 } },
};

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
