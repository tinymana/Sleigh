// Shared constants, the optional art slots, and tuning.

export interface NRect { x: number; y: number; w: number; h: number }

export type LoaderKey = 'ch1' | 'gym' | 'club' | 'mall' | 'ch4';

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
  ch1: { key: 'ch1', file: 'load-ch1.webp', chapter: 'CHAPTER 1', caption: 'THE BOULEVARD', track: { x: 0.0239, y: 0.9362, w: 0.3296, h: 0.0287 } },
  gym: { key: 'gym', file: 'load-gym.webp', chapter: 'CHAPTER 2', caption: 'SWOLE NIGHT', track: { x: 0.0407, y: 0.8937, w: 0.3762, h: 0.0425 } },
  // Measured from the supplied art (inner area of the baked gold track).
  // the Club and Mall cards had their chapter numbers repainted (3 and 4) when Swole Night became chapter 2
  club: { key: 'club', file: 'load-club.webp', chapter: 'CHAPTER 3', caption: 'CLUB TINSEL', track: { x: 0.0251, y: 0.9277, w: 0.3236, h: 0.0351 } },
  mall: { key: 'mall', file: 'load-mall.webp', chapter: 'CHAPTER 4', caption: 'THE MALL', track: { x: 0.0197, y: 0.9447, w: 0.3678, h: 0.0255 } },
  ch4: { key: 'ch4', file: 'load-midnight-massacre.webp', chapter: 'CHAPTER 5', caption: 'MIDNIGHT MASSACRE', track: { x: 0.0305, y: 0.9097, w: 0.4139, h: 0.0457 } },
};

export const TITLE_FILE = 'sleigh-title.webp';
/** Game over and chapter-clear cards. */
export const DOWN_FILE = 'card-down.webp';
export const CLEAR_FILE = 'card-sleighed.webp';

/** Boss intro cards: the empty purple band (normalized) is where the name goes. */
export const BOSS_CARDS: Record<'rudolph' | 'jesus' | 'gangrene' | 'chad' | 'mallsanta', { file: string; band: NRect }> = {
  rudolph: { file: 'boss-rudolph.webp', band: { x: 0.03, y: 0.378, w: 0.47, h: 0.229 } },
  jesus: { file: 'boss-jesus.webp', band: { x: 0.03, y: 0.42, w: 0.43, h: 0.175 } },
  gangrene: { file: 'boss-gangrene.webp', band: { x: 0.03, y: 0.369, w: 0.47, h: 0.243 } },
  chad: { file: 'boss-chad.webp', band: { x: 0.03, y: 0.366, w: 0.4, h: 0.229 } },
  mallsanta: { file: 'boss-mallsanta.webp', band: { x: 0.03, y: 0.68, w: 0.4, h: 0.22 } },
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
  startSpare: 70,
  pellets: 9,
  /** Pellet scatter radius as a fraction of view height (light-gun spread). */
  spread: 0.045,
  shotCooldown: 0.16,
  reloadTime: 0.6,
  /** Shotgun up close (light-gun feel): within closeRange metres the spread opens up and pellets hit harder,
   *  so a point-blank blast can drop a tight group of two or three. */
  closeRange: 6, closeSpread: 4.0, closeDamage: 1.2,

  giftFlight: 0.75,
  giftBlast: 2.2, // world-unit radius of a missed gift's festive explosion

  zombieHp: 4,
  zombieSpeed: 1.25,
  attackRange: 1.7,
  attackWindup: 0.75,
  attackCooldown: 1.3,
  survivorGrace: 6, // seconds before an unsaved survivor gets bitten

  finaleSpare: 60,
  /** Damage each pellet (or elf bullet) does to a boss. Bosses soak most of a blast, so a pellet counts for
   *  half: fights last long enough for their attacks to matter (the shotgun buff for zombies left them melting). */
  bossPellet: 0.5,
  bossHp: 200,
  rudolphHp: 140,
  /** Santa's Little Helper (player 2): a six-shot revolver, one heavy bullet per pull, spare ammo never runs out. */
  elfCylinder: 6, elfReload: 1.1, elfCooldown: 0.2, elfDamage: 3,
  /** chance a kill drops a speedloader in two-player (hot loads: next cylinder hits twice as hard) */
  speedloaderChance: 0.07,
  /** seconds a kill chain stays alive without another kill */
  comboWindow: 2.6,
  chadHp: 160,
  gangreneHp: 170,
  mallsantaHp: 180,
  hordeCap: 10,
  laneX: [-3, 0, 3] as const,
};

// ---------------------------------------------------------------- sprites
/** Painted sprite characters, one per zombie look (see chapters.ts SpawnDef.look). */
export type ZChar = 'clubkid' | 'queen' | 'leather' | 'santa' | 'church' | 'gym' | 'churchman' | 'teen' | 'pumpkin' | 'sweater' | 'scio' | 'mormon' | 'influencer' | 'rocker' | 'rapper' | 'producer' | 'alt' | 'furry'
  | 'valet' | 'wrapper' | 'lifeguard' | 'bouncer' | 'baller' | 'swimmer' | 'swimmer2'
  | 'partygoer' | 'biker' | 'laborer' | 'shopkeeper' | 'redjacket' | 'bluevest' | 'lowrider' | 'choir' | 'gymreg' | 'gymstaff'
  | 'bible' | 'samples' | 'cart' | 'star' | 'mallcop' | 'king' | 'bombshell' | 'reindeermom' | 'contest' | 'gaga';
export type SpriteChar = ZChar | 'jesus' | 'rudolph' | 'chad' | 'gangrene' | 'mallsanta' | SurvivorChar;
/** Survivors with painted art, by survivor id (others still use the ink drawing). */
export type SurvivorChar = 'holly' | 'mary' | 'anita' | 'barbie' | 'ivana' | 'wrappunzel';
export const SURVIVOR_ART: Record<string, SurvivorChar | undefined> = { holly: 'holly', mary: 'mary', anita: 'anita', barbie: 'barbie', ivana: 'ivana', wrappunzel: 'wrappunzel' };
// Looks 8 and 9 are taken by the Rudolph and Jesus corpses, so the newer cast continues at 10.
const ZCHARS: Record<number, ZChar> = {
  0: 'clubkid', 1: 'queen', 2: 'leather', 3: 'santa', 4: 'church', 5: 'gym',
  6: 'churchman', 7: 'teen', 10: 'pumpkin', 11: 'sweater', 12: 'scio', 13: 'mormon', 14: 'influencer', 15: 'rocker',
  16: 'rapper', 17: 'producer', 18: 'alt', 19: 'furry',
  20: 'valet', 21: 'wrapper', 22: 'lifeguard', 23: 'bouncer', 24: 'baller', 25: 'swimmer', 26: 'swimmer2',
  27: 'partygoer', 28: 'biker', 29: 'laborer', 30: 'shopkeeper',
  31: 'redjacket', 32: 'bluevest', 33: 'lowrider', 34: 'choir', 35: 'gymreg', 36: 'gymstaff',
  37: 'bible', 38: 'samples', 39: 'cart', 40: 'star', 41: 'mallcop', 42: 'king', 43: 'bombshell', 44: 'reindeermom', 45: 'gaga', 46: 'contest',
};
export const zcharFor = (look: number): ZChar => ZCHARS[look] ?? 'queen';
/** Debris looks used for the boss corpses (not regular zombies). */
export const isBossLook = (look: number) => look === 8 || look === 9 || (look >= CHAD_LOOK && look <= 50);
/** Debris look for Chad's corpse and ripped-off arm. */
export const CHAD_LOOK = 48;
/** Sprite folder for a boss debris look. */
export const bossChar = (look: number): SpriteChar | null => (look === 8 ? 'rudolph' : look === 9 ? 'jesus' : look === CHAD_LOOK ? 'chad' : look === 49 ? 'gangrene' : look === 50 ? 'mallsanta' : null);
/** Normalized box inside the sprite canvas: [x0, y0, x1, y1], y measured from the top. */
export type NBox = [number, number, number, number];
export interface SpriteMeta {
  /** World height of the whole canvas (feet at the bottom edge). */
  h: number;
  aspect: number;
  /** Hit boxes measured on the walk pose. armL / armR are the arms on the screen's left / right. */
  head: NBox; armL: NBox; armR: NBox; body: NBox;
  /** World heights of the gore pieces. */
  armPart: number; headPart: number;
  /** Which way the death pose falls (-1 left). */
  fall: number;
  /** Churchgoer: head and body boxes for the low grave-crawl pose. */
  crawl?: { head: NBox; body: NBox };
  /** Poses the art pack hasn't delivered yet (skipped when loading; the walk pose stands in). */
  missing?: string[];
  /** Rudolph: nose centre in the walk and lunge poses (the art faces right). */
  nose?: [number, number]; noseLunge?: [number, number];
  /** Extra files in the sprite folder to load (boss poses and props). */
  extra?: string[];
  /** Chad: weak-point boxes per pose (his protein shakers, or the dumbbell mid-throw). */
  weak?: Partial<Record<string, NBox[]>>;
}
export const SPRITES: Record<SpriteChar, SpriteMeta> = {
  queen: { h: 2.15, aspect: 2 / 3, head: [0.3, 0.02, 0.7, 0.29], armL: [0.08, 0.27, 0.34, 0.56], armR: [0.64, 0.36, 0.88, 0.58], body: [0.26, 0, 0.74, 1], armPart: 0.85, headPart: 0.62, fall: -1 },
  santa: { h: 1.95, aspect: 2 / 3, head: [0.38, 0, 0.62, 0.19], armL: [0.02, 0.25, 0.3, 0.52], armR: [0.7, 0.25, 0.97, 0.5], body: [0.15, 0, 0.85, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  leather: { h: 2.0, aspect: 2 / 3, head: [0.38, 0, 0.6, 0.19], armL: [0.03, 0.22, 0.33, 0.55], armR: [0.67, 0.22, 0.93, 0.62], body: [0.2, 0, 0.8, 1], armPart: 0.9, headPart: 0.45, fall: -1 },
  clubkid: { h: 2.05, aspect: 2 / 3, head: [0.44, 0, 0.66, 0.2], armL: [0.05, 0.18, 0.3, 0.45], armR: [0.68, 0.07, 0.92, 0.33], body: [0.3, 0, 0.75, 1], armPart: 0.8, headPart: 0.5, fall: 1 },
  church: { h: 2.15, aspect: 2 / 3, head: [0.28, 0, 0.68, 0.3], armL: [0.06, 0.32, 0.35, 0.55], armR: [0.66, 0.34, 0.92, 0.55], body: [0.15, 0.02, 0.85, 1], armPart: 0.85, headPart: 0.6, fall: -1,
    crawl: { head: [0.3, 0.22, 0.72, 0.55], body: [0.05, 0.22, 0.95, 1] } },
  // Second wave of the cast. Arm boxes measured from the walk vs arm-gone art.
  churchman: { h: 2.1, aspect: 2 / 3, head: [0.32, 0, 0.68, 0.18], armL: [0.05, 0.15, 0.34, 0.6], armR: [0.69, 0.15, 0.97, 0.62], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  teen: { h: 1.95, aspect: 2 / 3, head: [0.36, 0, 0.6, 0.18], armL: [0.04, 0.15, 0.36, 0.57], armR: [0.65, 0.22, 0.95, 0.64], body: [0.25, 0.02, 0.75, 1], armPart: 0.8, headPart: 0.45, fall: -1 },
  pumpkin: { h: 1.95, aspect: 2 / 3, head: [0.34, 0, 0.63, 0.18], armL: [0.03, 0.17, 0.35, 0.58], armR: [0.67, 0.2, 0.97, 0.47], body: [0.2, 0.02, 0.8, 1], armPart: 0.8, headPart: 0.5, fall: -1 },
  sweater: { h: 2.05, aspect: 2 / 3, head: [0.31, 0, 0.67, 0.18], armL: [0.05, 0.15, 0.34, 0.6], armR: [0.67, 0.22, 0.95, 0.6], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  scio: { h: 2.05, aspect: 2 / 3, head: [0.38, 0, 0.6, 0.18], armL: [0.1, 0.16, 0.37, 0.56], armR: [0.6, 0.25, 0.86, 0.46], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  mormon: { h: 2.0, aspect: 2 / 3, head: [0.35, 0, 0.6, 0.18], armL: [0.06, 0.21, 0.35, 0.58], armR: [0.65, 0.21, 0.94, 0.6], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  influencer: { h: 1.95, aspect: 2 / 3, head: [0.32, 0, 0.6, 0.18], armL: [0.06, 0.22, 0.35, 0.58], armR: [0.55, 0.06, 0.97, 0.46], body: [0.22, 0.02, 0.72, 1], armPart: 0.95, headPart: 0.55, fall: -1 },
  rocker: { h: 2.1, aspect: 2 / 3, head: [0.31, 0, 0.67, 0.18], armL: [0.08, 0.23, 0.36, 0.56], armR: [0.61, 0.25, 0.93, 0.59], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.6, fall: -1 },
  rapper: { h: 2.05, aspect: 2 / 3, head: [0.35, 0, 0.6, 0.18], armL: [0.06, 0.15, 0.38, 0.6], armR: [0.64, 0.24, 0.95, 0.62], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  producer: { h: 1.85, aspect: 2 / 3, head: [0.3, 0, 0.66, 0.2], armL: [0.02, 0.14, 0.35, 0.63], armR: [0.66, 0.16, 0.98, 0.63], body: [0.18, 0.02, 0.82, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  alt: { h: 2.05, aspect: 2 / 3, head: [0.35, 0, 0.6, 0.18], armL: [0.09, 0.19, 0.38, 0.58], armR: [0.56, 0.17, 0.92, 0.62], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  furry: { h: 2.1, aspect: 2 / 3, head: [0.26, 0, 0.64, 0.2], armL: [0.01, 0.22, 0.34, 0.63], armR: [0.61, 0.23, 0.93, 0.63], body: [0.22, 0.02, 0.78, 1], armPart: 0.9, headPart: 0.6, fall: -1 },
  valet: { h: 2.05, aspect: 2 / 3, head: [0.37, 0, 0.57, 0.18], armL: [0.11, 0.17, 0.35, 0.59], armR: [0.58, 0.17, 0.89, 0.6], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  wrapper: { h: 1.95, aspect: 2 / 3, head: [0.34, 0, 0.68, 0.18], armL: [0.05, 0.23, 0.33, 0.6], armR: [0.67, 0.25, 0.95, 0.59], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.55, fall: -1 },
  lifeguard: { h: 2.05, aspect: 2 / 3, head: [0.34, 0, 0.64, 0.18], armL: [0.06, 0.22, 0.34, 0.6], armR: [0.65, 0.21, 0.92, 0.59], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  bouncer: { h: 2.2, aspect: 2 / 3, head: [0.29, 0, 0.64, 0.18], armL: [0.04, 0.13, 0.3, 0.62], armR: [0.7, 0.19, 0.97, 0.66], body: [0.18, 0.02, 0.82, 1], armPart: 1.0, headPart: 0.55, fall: -1 },
  baller: { h: 2.15, aspect: 2 / 3, head: [0.26, 0, 0.55, 0.17], armL: [0.06, 0.19, 0.39, 0.55], armR: [0.58, 0.2, 0.94, 0.41], body: [0.22, 0.02, 0.72, 1], armPart: 0.85, headPart: 0.55, fall: -1 },
  swimmer: { h: 2.05, aspect: 2 / 3, head: [0.38, 0, 0.6, 0.18], armL: [0.04, 0.18, 0.34, 0.6], armR: [0.59, 0.18, 0.97, 0.6], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  swimmer2: { h: 1.95, aspect: 2 / 3, head: [0.36, 0, 0.59, 0.18], armL: [0.05, 0.2, 0.32, 0.57], armR: [0.6, 0.21, 0.96, 0.57], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  partygoer: { h: 2.05, aspect: 2 / 3, head: [0.36, 0, 0.6, 0.18], armL: [0.04, 0.15, 0.38, 0.58], armR: [0.7, 0.26, 0.97, 0.6], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  biker: { h: 2.05, aspect: 2 / 3, head: [0.33, 0, 0.6, 0.18], armL: [0.04, 0.15, 0.4, 0.59], armR: [0.68, 0.2, 0.95, 0.6], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  laborer: { h: 2.0, aspect: 2 / 3, head: [0.36, 0, 0.6, 0.18], armL: [0.04, 0.16, 0.33, 0.6], armR: [0.63, 0.16, 0.96, 0.62], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  shopkeeper: { h: 1.9, aspect: 2 / 3, head: [0.34, 0, 0.62, 0.18], armL: [0.06, 0.17, 0.37, 0.57], armR: [0.63, 0.2, 0.93, 0.69], body: [0.22, 0.02, 0.78, 1], armPart: 0.8, headPart: 0.5, fall: -1 },
  redjacket: { h: 2.05, aspect: 2 / 3, head: [0.33, 0, 0.63, 0.18], armL: [0.06, 0.16, 0.33, 0.59], armR: [0.61, 0.2, 0.94, 0.6], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  bluevest: { h: 2.05, aspect: 2 / 3, head: [0.3, 0, 0.61, 0.18], armL: [0.04, 0.15, 0.29, 0.59], armR: [0.66, 0.23, 0.96, 0.62], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  lowrider: { h: 2.05, aspect: 2 / 3, head: [0.37, 0, 0.6, 0.18], armL: [0.07, 0.23, 0.3, 0.6], armR: [0.66, 0.19, 0.93, 0.6], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  choir: { h: 2.05, aspect: 2 / 3, head: [0.38, 0, 0.58, 0.18], armL: [0.1, 0.23, 0.33, 0.58], armR: [0.66, 0.25, 0.92, 0.6], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  gymreg: { h: 1.95, aspect: 2 / 3, head: [0.32, 0, 0.59, 0.18], armL: [0.1, 0.21, 0.35, 0.59], armR: [0.61, 0.24, 0.9, 0.6], body: [0.25, 0.02, 0.75, 1], armPart: 0.8, headPart: 0.5, fall: -1 },
  gymstaff: { h: 2.05, aspect: 2 / 3, head: [0.35, 0, 0.59, 0.18], armL: [0.07, 0.2, 0.33, 0.58], armR: [0.64, 0.24, 0.93, 0.6], body: [0.25, 0.02, 0.75, 1], armPart: 0.85, headPart: 0.45, fall: -1 },
  // Partial pack: poses still to come are listed in `missing` (not loaded; the walk pose stands in).
  // An arm whose arm-gone pose is missing has an empty box, so it can't be shot off yet.
  bible: { h: 2.0, aspect: 2 / 3, head: [0.32, 0, 0.6, 0.18], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.45, fall: -1, missing: ['walk_l', 'walk_r'] },
  samples: { h: 1.95, aspect: 2 / 3, head: [0.36, 0, 0.6, 0.18], armL: [0, 0, 0, 0], armR: [0.63, 0.29, 0.93, 0.57], body: [0.22, 0.02, 0.78, 1], armPart: 0.8, headPart: 0.45, fall: -1, missing: ['walk_r'] },
  cart: { h: 2.0, aspect: 2 / 3, head: [0.3, 0, 0.59, 0.18], armL: [0.05, 0.25, 0.26, 0.57], armR: [0.56, 0.17, 0.77, 0.59], body: [0.15, 0.02, 0.65, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  star: { h: 2.0, aspect: 2 / 3, head: [0.33, 0, 0.6, 0.18], armL: [0.05, 0.16, 0.35, 0.52], armR: [0.64, 0.23, 0.95, 0.59], body: [0.22, 0.02, 0.78, 1], armPart: 0.85, headPart: 0.55, fall: -1, missing: ['death'] },
  mallcop: { h: 2.05, aspect: 2 / 3, head: [0.33, 0, 0.6, 0.18], armL: [0.07, 0.15, 0.38, 0.54], armR: [0.67, 0.27, 0.93, 0.62], body: [0.2, 0.02, 0.8, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  king: { h: 2.0, aspect: 2 / 3, head: [0.36, 0.04, 0.61, 0.22], armL: [0.12, 0.27, 0.31, 0.5], armR: [0.63, 0.3, 0.9, 0.56], body: [0.25, 0.04, 0.75, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  bombshell: { h: 2.0, aspect: 2 / 3, head: [0.34, 0.03, 0.61, 0.21], armL: [0.1, 0.18, 0.34, 0.45], armR: [0.58, 0.24, 0.86, 0.5], body: [0.28, 0.04, 0.72, 1], armPart: 0.8, headPart: 0.5, fall: -1 },
  reindeermom: { h: 1.95, aspect: 2 / 3, head: [0.3, 0, 0.65, 0.2], armL: [0.1, 0.28, 0.34, 0.52], armR: [0.6, 0.33, 0.92, 0.56], body: [0.25, 0.04, 0.75, 1], armPart: 0.8, headPart: 0.55, fall: -1 },
  contest: { h: 2.0, aspect: 2 / 3, head: [0.33, 0.02, 0.65, 0.21], armL: [0.08, 0.22, 0.32, 0.48], armR: [0.66, 0.16, 0.92, 0.42], body: [0.25, 0.04, 0.75, 1], armPart: 0.8, headPart: 0.5, fall: -1 },
  gaga: { h: 1.95, aspect: 2 / 3, head: [0.36, 0.03, 0.66, 0.22], armL: [0.05, 0.19, 0.29, 0.42], armR: [0.7, 0.08, 0.95, 0.44], body: [0.22, 0.04, 0.78, 1], armPart: 0.85, headPart: 0.5, fall: -1 },
  gym: { h: 2.0, aspect: 2 / 3, head: [0.37, 0, 0.63, 0.19], armL: [0.06, 0.21, 0.33, 0.59], armR: [0.66, 0.21, 0.95, 0.59], body: [0.28, 0, 0.72, 1], armPart: 0.85, headPart: 0.42, fall: -1 },
  // Halo centre sits at (0.53, 0.115) of the canvas, i.e. 4.45 world units up, where the sim's weak point is.
  // Drawn facing right and mirrored when he walks left. Nose measured on the art; the nose is the weak point.
  rudolph: { h: 4.4, aspect: 2 / 3, head: [0.55, 0.12, 0.98, 0.45], armL: [0.1, 0.55, 0.35, 1], armR: [0.6, 0.55, 0.85, 1], body: [0.06, 0.08, 0.98, 1], armPart: 1.6, headPart: 2.0, fall: 1, nose: [0.795, 0.305], noseLunge: [0.625, 0.39] },
  // Chad Thundercalves: shakers are the weak points (pink in his screen-left hand, cyan in the right).
  chad: {
    h: 4.1, aspect: 2 / 3, head: [0.38, 0.05, 0.62, 0.26], armL: [0.04, 0.22, 0.3, 0.66], armR: [0.7, 0.22, 0.96, 0.66], body: [0.14, 0.06, 0.86, 0.98],
    armPart: 1.5, headPart: 0.9, fall: -1, extra: ['throw', 'hurt', 'prop_dumbbell', 'prop_shaker'],
    weak: {
      walk: [[0.04, 0.45, 0.29, 0.66], [0.72, 0.45, 0.96, 0.66]],
      walk_r: [[0.72, 0.45, 0.96, 0.66]],
      lunge: [[0.0, 0.44, 0.24, 0.63], [0.76, 0.44, 1.0, 0.63]],
      throw: [[0.04, 0.02, 0.54, 0.21]],
    },
  },
  // Lady Gangrene: the wig and tiara are the weak point (she throws the wig, so it follows her bald head).
  gangrene: {
    h: 4.3, aspect: 2 / 3, head: [0.35, 0.04, 0.66, 0.24], armL: [0.1, 0.2, 0.35, 0.55], armR: [0.65, 0.2, 0.9, 0.55], body: [0.2, 0.04, 0.8, 0.98],
    armPart: 1.4, headPart: 1.0, fall: -1, extra: ['throw', 'hurt', 'split', 'pose', 'prop_spiked_wig', 'prop_platform_heel'],
    weak: {
      walk: [[0.35, 0.04, 0.66, 0.24]], walk_r: [[0.36, 0.04, 0.66, 0.24]], lunge: [[0.32, 0.04, 0.69, 0.24]], throw: [[0.1, 0.04, 0.56, 0.24]],
      hurt: [[0.37, 0.07, 0.72, 0.27]], split: [[0.19, 0.29, 0.67, 0.49]], pose: [[0.36, 0.04, 0.64, 0.24]],
    },
  },
  // Mall Santa: the glowing red belt buckle is the weak point.
  mallsanta: {
    h: 3.9, aspect: 2 / 3, head: [0.35, 0.05, 0.65, 0.28], armL: [0.04, 0.28, 0.32, 0.55], armR: [0.68, 0.28, 0.96, 0.55], body: [0.1, 0.05, 0.9, 0.98],
    armPart: 1.4, headPart: 1.0, fall: -1, extra: ['throw', 'hurt', 'bell', 'prop_present'],
    weak: {
      walk: [[0.4, 0.46, 0.6, 0.59]], walk_r: [[0.4, 0.46, 0.6, 0.59]], lunge: [[0.41, 0.47, 0.6, 0.59]], throw: [[0.4, 0.48, 0.58, 0.6]],
      bell: [[0.41, 0.51, 0.59, 0.62]], hurt: [[0.53, 0.48, 0.68, 0.58]],
    },
  },
  // Survivors: only the body box is used (shooting them costs a heart)
  holly: { h: 2.15, aspect: 2 / 3, head: [0.3, 0.02, 0.7, 0.3], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.2, 0.02, 0.8, 1], armPart: 0, headPart: 0, fall: -1 },
  mary: { h: 2.1, aspect: 2 / 3, head: [0.28, 0.02, 0.72, 0.24], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.12, 0.02, 0.84, 1], armPart: 0, headPart: 0, fall: -1 },
  barbie: { h: 2.42, aspect: 2 / 3, head: [0.33, 0.11, 0.63, 0.3], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.24, 0.02, 0.76, 1], armPart: 0, headPart: 0, fall: -1 },
  ivana: { h: 2.3, aspect: 2 / 3, head: [0.36, 0.1, 0.62, 0.24], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.25, 0.04, 0.75, 1], armPart: 0, headPart: 0, fall: -1 },
  wrappunzel: { h: 2.55, aspect: 2 / 3, head: [0.37, 0.16, 0.6, 0.32], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.24, 0.14, 0.76, 1], armPart: 0, headPart: 0, fall: -1 },
  anita: { h: 2.15, aspect: 2 / 3, head: [0.2, 0.02, 0.75, 0.3], armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], body: [0.1, 0.03, 0.82, 1], armPart: 0, headPart: 0, fall: -1 },
  jesus: { h: 5.03, aspect: 2 / 3, head: [0.42, 0.08, 0.62, 0.22], armL: [0.06, 0.3, 0.3, 0.6], armR: [0.7, 0.3, 0.97, 0.6], body: [0.25, 0.04, 0.78, 1], armPart: 1.5, headPart: 1.0, fall: -1 },
};
export const SPRITE_POSES = ['walk', 'walk_l', 'walk_r', 'lunge', 'death'] as const;
export const SPRITE_PARTS = ['arm_l', 'arm_r', 'head'] as const;
export const spriteFile = (ch: SpriteChar, name: string) => `sprites/${ch}/${name}.webp`;
export const SURVIVOR_POSES = ['scared', 'saved'] as const;
export const spriteFiles = (ch: SpriteChar) =>
  (ch in SURVIVOR_POSES_BY ? [...SURVIVOR_POSES] : [...SPRITE_POSES, ...SPRITE_PARTS, ...(SPRITES[ch].crawl ? ['crawl'] : []), ...(SPRITES[ch].extra ?? [])])
    .filter((n) => !SPRITES[ch].missing?.includes(n)).map((n) => spriteFile(ch, n));
const SURVIVOR_POSES_BY: Record<string, true> = { holly: true, mary: true, anita: true, barbie: true, ivana: true, wrappunzel: true };
