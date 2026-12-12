// Chapter scripts: rail shots (camera path, holds, spawns, chimneys, survivors, barks) + boss arenas.
import type { Emerge } from './types';
import type { LoaderKey } from '../config';

export type SceneKind = 'blvd' | 'roof' | 'pool' | 'lot' | 'hill' | 'church' | 'gym' | 'deck' | 'club' | 'runway' | 'mall' | 'village';
export type ChapterId = 1 | 2 | 3 | 4 | 5;

export interface CamKey { t: number; x: number; z: number; yaw?: number; y?: number; roll?: number; /** horizon height (fraction of screen), to match a painted plate */ hz?: number }
/** look: 0 club kid, 1 drag queen, 2 leather daddy, 3 SantaCon Santa, 4 churchgoer, 5 gym bro,
 *  6 male churchgoer, 7 mall teen, 10 pumpkin spice mom, 11 Christmas sweater,
 *  12 Scientology guy, 13 Mormon on a bike, 14 influencer, 15 hair band singer,
 *  16 rapper, 17 Hollywood producer, 18 alt kid, 19 furry in a fox suit,
 *  20 valet, 21 mall gift wrapper, 22 rooftop lifeguard, 23 bouncer, 24 basketball player, 25/26 swimmers,
 *  27 partygoer, 28 butch biker, 29 day laborer, 30 store owner,
 *  31 red bomber, 32 cobalt vest, 33 lowrider,
 *  34 choir singer, 35 gym regular, 36 gym staffer,
 *  37 Bible thumper, 38 free-samples worker, 39 shopping-cart guy, 40 former star, 41 mall cop, 42 King of the Boulevard, 43 Boulevard Bombshell, 44 light-up reindeer mom,
 *  45 Gaga Guy, 46 ugly-sweater contest winner (8 and 9 are boss corpses) */
export interface SpawnDef { at: number; x: number; z: number; emerge: Emerge; group?: string; ex?: number; look?: number; /** walk speed multiplier (zombies from far doorways) */ spd?: number }
export interface HoldDef { at: number; until: 'clear' | 'chimneys'; group?: string; max?: number }
export interface ChimneyDef { id: string; x: number; y: number; z: number }
export interface SurvivorDef {
  id: string; at: number; x: number; z: number; name: string; look: number;
  thanks: string; reward: 'shells' | 'life';
  attacker: { x: number; z: number; look: number; emerge: Emerge; ex?: number };
}
export interface BarkDef { at: number; text: string }

/**
 * Painted backdrop: replaces the drawn set. The painting is matched to the camera standing at z = zRef
 * (eye height 1.6, the plate's vanishing point at vp, in plate pixels, on the horizon; the horizon height
 * comes from vp). When the camera moves up the plate zooms so the ground `match` units ahead stays lined up,
 * and sideways moves (boss lanes) slide it as if `match` units away. fg is a transparent foreground frame that
 * rushes past and fades as the camera advances.
 * Ground pixel -> world: x = 1.6*(px - vpx)/(py - vpy), z = zRef + 1.6*0.95*plateHeight/(py - vpy).
 */
/** 2.5D: the painting as a box of a place (see render/tip.ts). Distances in metres, painting camera at x 0. */
export interface TipDef {
  /** the painting with its hanging cut-outs lifted off and the gaps filled (default: the plate itself) */
  clean?: string;
  /** side walls (shopfronts): x of the left and right wall */
  walls: [number, number];
  /** distance of the backdrop (hills, sky, back wall) */
  far: number;
  /** indoor levels: ceiling height in metres */
  ceiling?: number;
  /** hanging cut-outs: file, its box in painting pixels, and how far down the street it hangs */
  cut?: { file: string; box: [number, number, number, number]; z: number }[];
  /** the foreground frame's distance (default zRef + 3.2) */
  fgZ?: number;
  /** share of the camera's walk the painting follows (default 1): a long walk into a shallow painting is
   *  shortened so it never stretches past what the painting shows */
  travel?: number;
}
export interface PlateDef { bg: string; fg?: string; vp: [number, number]; size: [number, number]; zRef: number; match: number; tip?: TipDef }
const PLATE: [number, number] = [1672, 941];

export interface ShotDef {
  id: string;
  kind: SceneKind;
  enter: 'cut' | 'whoosh' | 'climb' | 'splash';
  keys: CamKey[];
  holds: HoldDef[];
  spawns: SpawnDef[];
  chimneys: ChimneyDef[];
  survivors: SurvivorDef[];
  barks: BarkDef[];
  plate?: PlateDef;
  /** Weighted zombie cast (repeat a look to make it commoner). When set, each scripted spawn
   *  picks its look from here at random, so no two runs look alike; survivor attackers keep theirs. */
  cast?: number[];
}

export type BossKind = 'rudolph' | 'jesus' | 'chad' | 'gangrene' | 'mallsanta';

export interface ChapterDef {
  id: ChapterId;
  /** Chapter number on screen (the finale is the last chapter of the night). */
  num: number;
  title: string;
  sub: string;
  loader: LoaderKey;
  gifts: number;
  shots: ShotDef[];
  boss: BossKind;
  arena: 'lot' | 'church' | 'deck' | 'runway' | 'village';
  /** Painted boss arena (camera at z 0; lanes slide it sideways). */
  arenaPlate?: PlateDef;
  bossName: string;
  bossTag: string;
  bossIntro: string;
  bossOutro: string;
}

// ---------------------------------------------------------------- chapter 1

// ---------------------------------------------------------------- casts
// Looks are listed at SpawnDef. Drag queens (1) are weighted up everywhere: they're the heart of the town.
// Bosses never join the regular rotation, and neither does any zombie that reads as one:
/** Looks that would pass for a boss (5, the gym bro, is Chad Thundercalves' double). Kept out of every cast. */
export const BOSS_LOOKALIKES = [5];
export const CAST_BLVD = [1, 1, 1, 1, 3, 3, 0, 2, 7, 10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 23, 24, 27, 28, 29, 30, 31, 32, 33, 35, 36, 37, 39, 40, 42, 42, 43, 43, 44, 44, 45, 45, 46, 46];
/** pool levels are pool zombies only: the lifeguard and the two swimmers */
export const CAST_POOL = [22, 22, 25, 25, 25, 26, 26, 26];
export const CAST_HILL = [4, 4, 4, 6, 6, 6, 34, 34, 34, 37, 37, 44, 46, 11, 11, 1, 1, 3, 10, 12, 13];
/** Extra zombies in the Rudolph fight: the parking lot draws from the whole town (no swimmers). */
/** Swole Night Fitness: gym rats, pool-deck Hollywood, and the queens who came for the steam room. */
export const CAST_GYM = [35, 35, 35, 36, 36, 36, 14, 14, 24, 24, 1, 1, 1, 17, 23, 27, 16, 12, 40, 43, 18, 22];
export const CAST_GYMPOOL = CAST_POOL;
/** Club Tinsel: the queens own the night; the party crowd and the door staff fill in. */
export const CAST_CLUB = [1, 1, 1, 1, 1, 0, 0, 2, 2, 3, 23, 23, 27, 27, 18, 15, 16, 17, 43, 45, 40, 14, 19];
/** The Mall: shoppers, staff, mall cops, and the Swole Night mall-location regulars. */
export const CAST_MALL = [7, 7, 21, 21, 38, 38, 39, 39, 41, 41, 10, 10, 11, 11, 46, 44, 1, 1, 30, 14, 13, 12, 35, 36, 29];
export const CAST_LOT = [1, 1, 1, 0, 2, 3, 3, 7, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 20, 21, 23, 24, 27, 28, 28, 29, 30, 31, 32, 33, 35, 36, 38, 39, 39, 40, 41, 42, 43, 44, 45, 46];

const crash: ShotDef = {
  id: 'c1-crash', kind: 'blvd', enter: 'cut', cast: CAST_BLVD,
  // Painted boulevard. Positions below are read off the painting (see plate): the manhole is at (-2, 13.3),
  // the Glitter Box and Santa's Lap Lounge doors at x = -13.6 / +13.2, z = 19.5.
  plate: {
    bg: 'blvd-plate.webp', fg: 'blvd-fg.webp', vp: [836, 562], size: PLATE, zRef: 1.2, match: 12,
    // 2.5D: shopfronts ~14 m either side, hills far off, the MERRY XXXMAS banner hanging 28 m down the street
    tip: { clean: 'blvd-clean.webp', walls: [-14, 14.5], far: 150, cut: [{ file: 'blvd-banner.webp', box: [494, 180, 1173, 293], z: 28 }] },
  },
  keys: [
    { t: 0, x: 0.4, z: 0, y: 0.5, roll: 0.25, yaw: 0.2, hz: 0.597 }, { t: 1.4, x: 0.2, z: 0.6, y: 1.6, roll: 0, yaw: 0.05, hz: 0.597 },
    { t: 2.2, x: 0, z: 1.2, hz: 0.597 }, { t: 4.0, x: 0, z: 4.5, hz: 0.597 }, { t: 6.6, x: 0, z: 24, hz: 0.597 },
  ],
  holds: [
    { at: 2.2, until: 'clear', group: 'a', max: 32 },
    { at: 4.0, until: 'clear', group: 'b', max: 32 },
  ],
  spawns: [
    { at: 1.6, x: -2.0, z: 13.3, emerge: 'rise', group: 'a', look: 1 },
    { at: 2.0, x: 2.0, z: 24, emerge: 'walk', group: 'a', look: 12 },
    { at: 2.4, x: -12.4, z: 19.5, emerge: 'door', ex: -1.2, group: 'a', look: 20, spd: 1.9 },
    { at: 2.9, x: -4.5, z: 22, emerge: 'walk', group: 'a', look: 32 },
    { at: 3.4, x: 1.2, z: 21, emerge: 'walk', group: 'a', look: 13 },
    { at: 3.9, x: 5.5, z: 26, emerge: 'walk', group: 'a', look: 16, spd: 1.6 },
    { at: 4.4, x: 12.0, z: 19.5, emerge: 'door', ex: 1.2, group: 'a', look: 17, spd: 1.9 },
    { at: 5.0, x: -2.0, z: 13.3, emerge: 'rise', group: 'a', look: 33 },
    { at: 5.6, x: -1.0, z: 28, emerge: 'walk', group: 'a', look: 31, spd: 2.2 },
    { at: 6.3, x: -12.4, z: 19.5, emerge: 'door', ex: -1.2, group: 'a', look: 11, spd: 1.9 },
    { at: 7.0, x: 3.5, z: 23, emerge: 'walk', group: 'a', look: 15 },
    { at: 7.8, x: 12.0, z: 19.5, emerge: 'door', ex: 1.2, group: 'a', look: 23, spd: 1.9 },
    { at: 9.5, x: -5.6, z: 19, emerge: 'walk', group: 'b', look: 27, spd: 1.2 },
    { at: 10.0, x: 3.0, z: 24, emerge: 'walk', group: 'b', look: 29 },
    { at: 10.5, x: 0.6, z: 16, emerge: 'rise', group: 'b', look: 21 },
    { at: 11.0, x: -2.5, z: 26, emerge: 'walk', group: 'b', look: 18, spd: 2.0 },
    { at: 11.6, x: 12.0, z: 19.5, emerge: 'door', ex: 1.2, group: 'b', look: 30, spd: 1.9 },
    { at: 12.2, x: 5.0, z: 21, emerge: 'walk', group: 'b', look: 1 },
    { at: 12.8, x: -2.0, z: 13.3, emerge: 'rise', group: 'b', look: 24 },
    { at: 13.4, x: -4.0, z: 27, emerge: 'walk', group: 'b', look: 28 },
    { at: 14.0, x: 1.5, z: 30, emerge: 'walk', group: 'b', look: 1, spd: 2.2 },
  ],
  chimneys: [],
  survivors: [
    {
      id: 'holly', at: 5.6, x: 4.4, z: 17, name: 'HOLLY WOOD', look: 1,
      thanks: 'Saved by a big red bear! Here, Daddy Christmas, take my shells!', reward: 'shells',
      attacker: { x: 10.5, z: 16, look: 2, emerge: 'walk' }, // lurches in from the right sidewalk
    },
  ],
  barks: [
    { at: 0.4, text: 'Crash-landed in West Hollywood. On Christmas Eve. {beep} me.' },
    { at: 2.6, text: 'Is that a zombie in a sequin dress? ...Respect.' },
  ],
};

export const ROOFTOPS: ShotDef = {
  id: 'c1-roof', kind: 'roof', enter: 'climb',
  keys: [{ t: 0, x: 0, z: 0 }, { t: 1.5, x: 0, z: 3 }, { t: 4.0, x: 0, z: 10 }, { t: 7.0, x: 0, z: 19 }],
  holds: [
    { at: 1.5, until: 'chimneys', max: 9 },
    { at: 4.0, until: 'clear', group: 'a', max: 32 },
  ],
  spawns: [
    { at: 2.4, x: -4.6, z: 9, emerge: 'climb', ex: -1, group: 'a', look: 0 },
    { at: 3.0, x: 4.6, z: 10, emerge: 'climb', ex: 1, group: 'a', look: 2 },
    { at: 3.6, x: -4.4, z: 12, emerge: 'climb', ex: -1, group: 'a', look: 1 },
    { at: 4.2, x: 4.4, z: 13, emerge: 'climb', ex: 1, group: 'a', look: 3 },
    { at: 4.8, x: -4.6, z: 15, emerge: 'climb', ex: -1, group: 'a', look: 0, spd: 1.5 },
    { at: 5.4, x: 4.6, z: 16, emerge: 'climb', ex: 1, group: 'a', look: 1 },
    { at: 6.0, x: 0, z: 20, emerge: 'walk', group: 'a', look: 2, spd: 1.8 },
    { at: 6.6, x: -4.4, z: 18, emerge: 'climb', ex: -1, group: 'a', look: 3 },
    { at: 7.2, x: 4.4, z: 19, emerge: 'climb', ex: 1, group: 'a', look: 0 },
    { at: 7.8, x: 1.5, z: 22, emerge: 'walk', group: 'a', look: 1 },
    { at: 8.4, x: -1.5, z: 23, emerge: 'walk', group: 'a', look: 2, spd: 2.0 },
  ],
  chimneys: [{ id: 'r1', x: -2.8, y: 1.6, z: 9.5 }, { id: 'r2', x: 3.2, y: 1.6, z: 13 }],
  survivors: [],
  barks: [
    { at: 0.6, text: 'Who the {beep} puts a chimney in L.A.? ...Gift cannon time.' },
    { at: 4.2, text: "They climb walls now? Oh that's just {beep} great." },
  ],
};

const pool: ShotDef = {
  id: 'c1-pool', kind: 'pool', enter: 'splash', cast: CAST_POOL,
  // Painted pool: water spans x -4.6..4.0 from z 6.6 out; the cabana chimney top is at (17.1, 10, 28.5).
  plate: { bg: 'pool-plate.webp', fg: 'pool-fg.webp', vp: [836, 505], size: PLATE, zRef: 2.5, match: 10, tip: { walls: [-12, 12], far: 45 } },
  keys: [{ t: 0, x: 0, z: 0 }, { t: 1.6, x: 0, z: 2.5 }, { t: 4.6, x: 0.6, z: 9, yaw: 0.08 }],
  holds: [{ at: 1.6, until: 'clear', group: 'a', max: 32 }],
  spawns: [
    { at: 0.8, x: -1.8, z: 8, emerge: 'rise', group: 'a', look: 0 },
    { at: 1.3, x: 1.4, z: 9.5, emerge: 'rise', group: 'a', look: 19 },
    { at: 1.8, x: 0, z: 11, emerge: 'rise', group: 'a', look: 22 },
    { at: 2.4, x: -4.6, z: 6, emerge: 'door', ex: -1.4, group: 'a', look: 7 },
    { at: 3.0, x: -2.6, z: 13, emerge: 'rise', group: 'a', look: 1 },
    { at: 3.5, x: 2.6, z: 12, emerge: 'rise', group: 'a', look: 10 },
    { at: 4.1, x: 6.5, z: 14, emerge: 'walk', group: 'a', look: 14 },
    { at: 4.7, x: -0.8, z: 15, emerge: 'rise', group: 'a', look: 25, spd: 1.3 },
    { at: 5.3, x: -7.5, z: 16, emerge: 'walk', group: 'a', look: 11 },
    { at: 5.9, x: 1.8, z: 16.5, emerge: 'rise', group: 'a', look: 1 },
    { at: 6.6, x: 7.0, z: 18, emerge: 'walk', group: 'a', look: 19, spd: 1.8 },
    { at: 7.2, x: -1.5, z: 18, emerge: 'rise', group: 'a', look: 26 },
  ],
  chimneys: [{ id: 'p1', x: 17.1, y: 9.6, z: 28.5 }],
  survivors: [
    {
      id: 'mary', at: 1.2, x: -6.5, z: 11, name: 'MARY CHRISTMESS', look: 1,
      thanks: 'You saved my lace front AND my life. Have a heart, honey!', reward: 'life',
      attacker: { x: -9.5, z: 14.5, look: 25, emerge: 'walk' }, // a swimmer: pool zombies only at the pool
    },
  ],
  barks: [{ at: 0.4, text: 'Pool party. Zombie edition. Nobody brought towels.' }],
};

export const CHAPTER1: ChapterDef = {
  id: 1, num: 1, title: 'THE BOULEVARD', sub: 'WEST HOLLYWEIRD, 11:02 PM', loader: 'ch1', gifts: 6,
  // The rooftops (`ROOFTOPS` above) come back once their painted plate arrives; only roof-fg.webp exists so far.
  shots: [crash, pool], boss: 'rudolph', arena: 'lot',
  arenaPlate: { bg: 'lot-plate.webp', fg: 'lot-fg.webp', vp: [838, 384], size: PLATE, zRef: 0, match: 10, tip: { walls: [-10, 10], far: 15 } },
  bossName: 'RUDOLPH', bossTag: 'THE RED-NOSED ROADKILL',
  bossIntro: 'Rudolph?! You were supposed to be the {beep} designated driver!',
  bossOutro: 'Nose-ectomy. Merry Christmas, buddy.',
};


// ---------------------------------------------------------------- chapter 2: SWOLE NIGHT
// Chad's gym, Swole Night Fitness: the main floor, the rooftop lap pool, then the sun deck. All three are
// painted plates; positions below are read off the paintings with the PlateDef formula.

const gymFloor: ShotDef = {
  id: 'c2-gym', kind: 'gym', enter: 'cut', cast: CAST_GYM,
  // Main floor. Open floor x -3.5..3.5 out to the back wall at z ~18; lobby doors centre back,
  // the rack row on the left (x ~ -5.5), treadmills on the right (x ~ 4.5, z 8..15).
  plate: { bg: 'gym-plate.webp', vp: [836, 445], size: PLATE, zRef: 1, match: 10, tip: { walls: [-5.6, 6], far: 20, ceiling: 4.3 } },
  keys: [
    { t: 0, x: 0, z: 0, hz: 0.473 }, { t: 1.6, x: 0, z: 2, hz: 0.473 },
    { t: 4.2, x: -0.4, z: 6, yaw: -0.04, hz: 0.473 }, { t: 6.8, x: 0, z: 18, hz: 0.473 },
  ],
  holds: [
    { at: 1.6, until: 'clear', group: 'a', max: 32 },
    { at: 4.2, until: 'clear', group: 'b', max: 32 },
  ],
  spawns: [
    { at: 1.0, x: 0, z: 17.5, emerge: 'door', ex: 0.6, group: 'a' },
    { at: 1.5, x: 0.8, z: 14, emerge: 'walk', group: 'a' }, // kept clear of Barbie Bells on the left
    { at: 2.0, x: 3.0, z: 13, emerge: 'walk', group: 'a', spd: 1.2 },
    { at: 2.6, x: -0.6, z: 17.5, emerge: 'door', ex: -0.6, group: 'a', spd: 1.6 },
    { at: 3.2, x: -5.4, z: 9, emerge: 'walk', group: 'a' },
    { at: 3.8, x: 4.6, z: 15, emerge: 'walk', group: 'a', spd: 1.4 },
    { at: 4.4, x: 0.8, z: 17.5, emerge: 'door', ex: 0.6, group: 'a', spd: 1.8 },
    { at: 5.0, x: -2.0, z: 15, emerge: 'walk', group: 'a' },
    { at: 5.6, x: 2.2, z: 11, emerge: 'walk', group: 'a' },
    { at: 6.4, x: 0, z: 17.5, emerge: 'door', ex: -0.6, group: 'a', spd: 2.0 },
    { at: 8.0, x: -2.8, z: 17, emerge: 'walk', group: 'b', spd: 1.3 },
    { at: 8.5, x: 3.4, z: 16, emerge: 'walk', group: 'b' },
    { at: 9.0, x: 0.6, z: 18, emerge: 'door', ex: 0.6, group: 'b', spd: 1.8 },
    { at: 9.6, x: -5.6, z: 13, emerge: 'walk', group: 'b' },
    { at: 10.2, x: 4.8, z: 18, emerge: 'walk', group: 'b', spd: 1.5 },
    { at: 10.8, x: -1.0, z: 18, emerge: 'door', ex: -0.6, group: 'b', spd: 2.0 },
    { at: 11.4, x: 2.0, z: 19, emerge: 'walk', group: 'b' },
    { at: 12.0, x: -3.2, z: 20, emerge: 'walk', group: 'b', spd: 1.6 },
    { at: 12.6, x: 0.4, z: 18, emerge: 'door', ex: 0.6, group: 'b', spd: 2.2 },
  ],
  chimneys: [],
  survivors: [
    {
      id: 'barbie', at: 2.4, x: -2.2, z: 10, name: 'BARBIE BELLS', look: 1,
      thanks: 'You spotted me, Santa! Take a heart, you earned it!', reward: 'life',
      attacker: { x: -5.6, z: 13, look: 0, emerge: 'walk' }, // lurches out of the rack row
    },
  ],
  barks: [
    { at: 0.4, text: 'Swole Night Fitness. Open twenty-four seven. Even for the dead.' },
    { at: 4.6, text: 'Nobody re-racks their weights. Not even after the apocalypse.' },
  ],
};

const gymPool: ShotDef = {
  id: 'c2-pool', kind: 'pool', enter: 'climb', cast: CAST_GYMPOOL,
  // Rooftop lap pool: water x -2.2..2.2 from z ~3 to the far edge at z ~12.5; cabanas and loungers on the
  // left deck (x -3.5..-7), the Swole Shakes bar on the right (x 4..6, z 6..12).
  plate: { bg: 'gympool-plate.webp', vp: [836, 387], size: PLATE, zRef: 0, match: 10, tip: { walls: [-3.6, 4.8], far: 20 } },
  keys: [{ t: 0, x: 0, z: 0, hz: 0.411 }, { t: 1.4, x: 0, z: 0.8, hz: 0.411 }, { t: 4.4, x: 0.3, z: 1.6, yaw: 0.03, hz: 0.411 }],
  holds: [{ at: 1.4, until: 'clear', group: 'a', max: 34 }],
  spawns: [
    { at: 0.6, x: -1.0, z: 7, emerge: 'rise', group: 'a' },
    { at: 1.1, x: 1.2, z: 9, emerge: 'rise', group: 'a' },
    { at: 1.7, x: -5.2, z: 11, emerge: 'walk', group: 'a' },
    { at: 2.3, x: 0.2, z: 11.5, emerge: 'rise', group: 'a' },
    { at: 2.9, x: 4.4, z: 10, emerge: 'walk', group: 'a', spd: 1.3 },
    { at: 3.5, x: -1.4, z: 10, emerge: 'rise', group: 'a' },
    { at: 4.1, x: -4.6, z: 7, emerge: 'walk', group: 'a' },
    { at: 4.7, x: 1.6, z: 6, emerge: 'rise', group: 'a', spd: 1.2 },
    { at: 5.3, x: 4.0, z: 13, emerge: 'walk', group: 'a', spd: 1.5 },
    { at: 5.9, x: -0.4, z: 12, emerge: 'rise', group: 'a' },
    { at: 6.5, x: -6.0, z: 13, emerge: 'walk', group: 'a', spd: 1.6 },
    { at: 7.1, x: 1.0, z: 8, emerge: 'rise', group: 'a' },
    { at: 7.7, x: 3.8, z: 7, emerge: 'walk', group: 'a' },
    { at: 8.3, x: -1.6, z: 12, emerge: 'rise', group: 'a', spd: 1.4 },
  ],
  chimneys: [],
  survivors: [],
  barks: [
    { at: 0.4, text: 'A rooftop lap pool. In December. Only in Hollyweird.' },
    { at: 4.0, text: 'Pool rules: no running, no diving, no {beep} eating the lifeguard.' },
  ],
};

export const CHAPTER2: ChapterDef = {
  id: 2, num: 2, title: 'SWOLE NIGHT', sub: 'SWOLE NIGHT FITNESS, 11:21 PM', loader: 'gym', gifts: 4,
  shots: [gymFloor, gymPool], boss: 'chad', arena: 'deck',
  // The sun deck: stage at z ~14, the smashed shake cart front-left around (-3, 5.6).
  arenaPlate: { bg: 'gym-arena.webp', vp: [836, 440], size: PLATE, zRef: 0, match: 10, tip: { walls: [-7, 7], far: 17 } },
  bossName: 'CHAD THUNDERCALVES', bossTag: 'NEVER SKIPPED A SHAKE',
  bossIntro: "Chad?! Bro, it's Christmas Eve. Who works out on Christmas Eve?",
  bossOutro: 'Should have skipped leg day. Oh wait. You did.',
};


// ---------------------------------------------------------------- chapter 3: CLUB TINSEL
// Painted plates; positions read off them with the PlateDef formula.

const clubFloor: ShotDef = {
  id: 'c3-floor', kind: 'club', enter: 'cut', cast: CAST_CLUB,
  // The light-up dance floor: open x -4..4 out to the stage steps at z ~13; booths on the left (x ~ -6),
  // the DJ rig and bar on the right (x ~ 5.5).
  plate: { bg: 'club-plate.webp', vp: [836, 474], size: PLATE, zRef: 1, match: 10, tip: { walls: [-5.5, 4.8], far: 16, ceiling: 6 } },
  keys: [
    { t: 0, x: 0, z: 0, hz: 0.504 }, { t: 1.4, x: 0, z: 1.5, hz: 0.504 },
    { t: 4.0, x: 0.4, z: 4.5, yaw: 0.04, hz: 0.504 }, { t: 6.6, x: 0, z: 14, hz: 0.504 },
  ],
  holds: [
    { at: 1.4, until: 'clear', group: 'a', max: 32 },
    { at: 4.0, until: 'clear', group: 'b', max: 32 },
  ],
  spawns: [
    { at: 0.8, x: 0, z: 13, emerge: 'walk', group: 'a' },
    { at: 1.3, x: -0.4, z: 11, emerge: 'rise', group: 'a' }, // kept clear of Ivana Gift on the left
    { at: 1.9, x: 2.8, z: 11, emerge: 'walk', group: 'a', spd: 1.2 },
    { at: 2.5, x: -6.0, z: 8, emerge: 'walk', group: 'a' },
    { at: 3.1, x: 5.6, z: 9, emerge: 'walk', group: 'a' },
    { at: 3.7, x: 1.0, z: 13.5, emerge: 'walk', group: 'a', spd: 1.6 },
    { at: 4.3, x: -1.6, z: 8, emerge: 'rise', group: 'a' },
    { at: 4.9, x: 3.6, z: 12, emerge: 'walk', group: 'a', spd: 1.4 },
    { at: 5.5, x: -4.0, z: 12, emerge: 'walk', group: 'a' },
    { at: 6.1, x: 0.4, z: 14, emerge: 'walk', group: 'a', spd: 1.8 },
    { at: 7.6, x: -3.0, z: 13, emerge: 'walk', group: 'b', spd: 1.3 },
    { at: 8.1, x: 3.2, z: 14, emerge: 'walk', group: 'b' },
    { at: 8.6, x: 0, z: 15, emerge: 'walk', group: 'b', spd: 1.8 },
    { at: 9.2, x: -6.2, z: 11, emerge: 'walk', group: 'b' },
    { at: 9.8, x: 5.8, z: 12, emerge: 'walk', group: 'b', spd: 1.5 },
    { at: 10.4, x: 1.6, z: 10, emerge: 'rise', group: 'b' },
    { at: 11.0, x: -1.4, z: 15, emerge: 'walk', group: 'b', spd: 2.0 },
    { at: 11.6, x: 2.6, z: 16, emerge: 'walk', group: 'b' },
    { at: 12.2, x: -2.4, z: 9, emerge: 'rise', group: 'b', spd: 1.4 },
  ],
  chimneys: [],
  survivors: [
    {
      id: 'ivana', at: 2.2, x: -2.4, z: 9, name: 'IVANA GIFT', look: 1,
      thanks: 'I wanna thank you properly, sugar, but take these shells first!', reward: 'shells',
      attacker: { x: -6.2, z: 11, look: 0, emerge: 'walk' }, // lurches out of the booths
    },
  ],
  barks: [
    { at: 0.4, text: 'Club Tinsel. Last time I was here I lost a sleigh bell and my dignity.' },
    { at: 4.4, text: "The dance floor's still lit. Somebody's still serving." },
  ],
};

const clubBar: ShotDef = {
  id: 'c3-bar', kind: 'club', enter: 'whoosh', cast: CAST_CLUB,
  // The VIP lounge: the bar runs down the left (x ~ -3.5), booths and the wig wall on the right (x 3..6),
  // the neon VIP hallway straight ahead (x 0, z ~17).
  plate: { bg: 'club-bar.webp', vp: [839, 466], size: PLATE, zRef: 0, match: 10, tip: { walls: [-3, 3.5], far: 15, ceiling: 5 } },
  keys: [{ t: 0, x: 0, z: 0, hz: 0.495 }, { t: 1.4, x: 0, z: 1.0, hz: 0.495 }, { t: 4.4, x: -0.3, z: 2.0, yaw: -0.03, hz: 0.495 }],
  holds: [{ at: 1.4, until: 'clear', group: 'a', max: 34 }],
  spawns: [
    { at: 0.6, x: 0, z: 17, emerge: 'door', ex: 0.6, group: 'a', spd: 1.6 },
    { at: 1.1, x: 3.4, z: 9, emerge: 'walk', group: 'a' },
    { at: 1.7, x: -2.6, z: 12, emerge: 'walk', group: 'a' },
    { at: 2.3, x: 0.4, z: 17, emerge: 'door', ex: -0.6, group: 'a', spd: 1.8 },
    { at: 2.9, x: 4.6, z: 12, emerge: 'walk', group: 'a', spd: 1.2 },
    { at: 3.5, x: -3.0, z: 8, emerge: 'walk', group: 'a' },
    { at: 4.1, x: 0, z: 17, emerge: 'door', ex: 0.6, group: 'a', spd: 2.0 },
    { at: 4.7, x: 2.8, z: 7, emerge: 'walk', group: 'a' },
    { at: 5.3, x: -1.8, z: 15, emerge: 'walk', group: 'a', spd: 1.5 },
    { at: 5.9, x: 5.2, z: 10, emerge: 'walk', group: 'a' },
    { at: 6.5, x: -0.4, z: 17, emerge: 'door', ex: -0.6, group: 'a', spd: 2.0 },
    { at: 7.1, x: 1.8, z: 14, emerge: 'walk', group: 'a' },
    { at: 7.7, x: -2.8, z: 10, emerge: 'walk', group: 'a', spd: 1.4 },
    { at: 8.3, x: 3.8, z: 15, emerge: 'walk', group: 'a', spd: 1.6 },
  ],
  chimneys: [],
  survivors: [],
  barks: [
    { at: 0.4, text: 'VIP lounge. Open bar. Dead bartender. Classic Tinsel.' },
    { at: 4.0, text: "That's a LOT of wigs. Somebody's getting snatched tonight." },
  ],
};

export const CHAPTER3: ChapterDef = {
  id: 3, num: 3, title: 'CLUB TINSEL', sub: 'CLUB TINSEL, 11:34 PM', loader: 'club', gifts: 4,
  shots: [clubFloor, clubBar], boss: 'gangrene', arena: 'runway',
  // The main stage: the runway runs from the stage (z ~17) straight at the camera, x -1.6..1.6.
  arenaPlate: { bg: 'club-arena.webp', vp: [836, 517], size: PLATE, zRef: 0, match: 10, tip: { walls: [-6.5, 6.5], far: 19, ceiling: 10 } },
  bossName: 'LADY GANGRENE', bossTag: 'QUEEN OF THE DEATH DROP',
  bossIntro: 'Lady Gangrene?! Honey, your show ended an hour ago.',
  bossOutro: 'Sashay away, sweetheart. Permanently.',
};

// ---------------------------------------------------------------- chapter 4: THE MALL

const concourse: ShotDef = {
  id: 'c4-concourse', kind: 'mall', enter: 'cut', cast: CAST_MALL,
  // Two-storey concourse: the fountain sits dead ahead (x -1.6..1.6, z ~9.5), the escalators behind it
  // (z ~13), shutters down both sides (x ~ -5.5 / 5.5, z 6..12). Swole Night's mall location is upstairs.
  plate: { bg: 'mall-plate.webp', vp: [838, 565], size: PLATE, zRef: 1, match: 10, tip: { walls: [-5.7, 5.7], far: 16, ceiling: 9 } },
  keys: [
    { t: 0, x: 0, z: 0, hz: 0.6 }, { t: 1.4, x: 0, z: 1.5, hz: 0.6 },
    { t: 4.0, x: 0.3, z: 3.5, yaw: 0.03, hz: 0.6 }, { t: 6.6, x: -2.5, z: 13, yaw: -0.1, hz: 0.6 },
  ],
  holds: [
    { at: 1.4, until: 'clear', group: 'a', max: 32 },
    { at: 4.0, until: 'clear', group: 'b', max: 32 },
  ],
  spawns: [
    { at: 0.8, x: -5.4, z: 7.5, emerge: 'door', ex: 1.2, group: 'a' },
    { at: 1.3, x: 2.6, z: 10, emerge: 'walk', group: 'a' },
    { at: 1.9, x: 5.4, z: 8, emerge: 'door', ex: -1.2, group: 'a', spd: 1.2 },
    { at: 2.5, x: 3.6, z: 12, emerge: 'walk', group: 'a' }, // kept clear of Wrappunzel on the left
    { at: 3.1, x: 1.0, z: 13.5, emerge: 'walk', group: 'a', spd: 1.5 },
    { at: 3.7, x: -5.6, z: 10, emerge: 'door', ex: 1.2, group: 'a' },
    { at: 4.3, x: 5.6, z: 11, emerge: 'door', ex: -1.2, group: 'a', spd: 1.4 },
    { at: 4.9, x: -1.2, z: 13.5, emerge: 'walk', group: 'a' },
    { at: 5.5, x: 3.0, z: 12, emerge: 'walk', group: 'a', spd: 1.6 },
    { at: 6.1, x: -3.4, z: 9, emerge: 'walk', group: 'a' },
    { at: 7.6, x: -5.4, z: 12, emerge: 'door', ex: 1.2, group: 'b', spd: 1.3 },
    { at: 8.1, x: 5.4, z: 12.5, emerge: 'door', ex: -1.2, group: 'b' },
    { at: 8.6, x: 0.8, z: 14, emerge: 'walk', group: 'b', spd: 1.8 },
    { at: 9.2, x: -2.6, z: 12, emerge: 'walk', group: 'b' },
    { at: 9.8, x: 3.2, z: 10, emerge: 'walk', group: 'b', spd: 1.5 },
    { at: 10.4, x: -0.8, z: 14.5, emerge: 'walk', group: 'b', spd: 2.0 },
    { at: 11.0, x: -5.6, z: 9, emerge: 'door', ex: 1.2, group: 'b' },
    { at: 11.6, x: 5.6, z: 9.5, emerge: 'door', ex: -1.2, group: 'b', spd: 1.6 },
    { at: 12.2, x: 2.2, z: 14, emerge: 'walk', group: 'b' },
  ],
  chimneys: [],
  survivors: [
    {
      id: 'wrappunzel', at: 2.2, x: -3.0, z: 7.5, name: 'WRAPPUNZEL', look: 1,
      thanks: "Wrapped, tagged and saved! Here's a heart, gift-wrapped!", reward: 'life',
      attacker: { x: -5.4, z: 10, look: 0, emerge: 'door', ex: 1.2 }, // bursts out of a shuttered shop
    },
  ],
  barks: [
    { at: 0.4, text: "The mall. Santa's sack is empty, so... shopping trip." },
    { at: 4.4, text: 'Swole Night has a mall location? Of course it does.' },
  ],
};

const foodCourt: ShotDef = {
  id: 'c4-food', kind: 'mall', enter: 'whoosh', cast: CAST_MALL,
  // Food court: counters along the back (z ~19), tables both sides (x ~ -5 / 5, z 6..13), open aisle down the middle.
  plate: { bg: 'mall-food.webp', vp: [836, 400], size: PLATE, zRef: 0, match: 10, tip: { walls: [-9, 9], far: 14, ceiling: 5.5 } },
  keys: [{ t: 0, x: 0, z: 0, hz: 0.425 }, { t: 1.4, x: 0, z: 1.0, hz: 0.425 }, { t: 4.4, x: 0.3, z: 2.0, yaw: 0.03, hz: 0.425 }],
  holds: [{ at: 1.4, until: 'clear', group: 'a', max: 34 }],
  spawns: [
    { at: 0.6, x: -1.0, z: 18, emerge: 'walk', group: 'a', spd: 1.6 },
    { at: 1.1, x: -5.0, z: 9, emerge: 'walk', group: 'a' },
    { at: 1.7, x: 4.8, z: 11, emerge: 'walk', group: 'a' },
    { at: 2.3, x: 1.4, z: 18, emerge: 'walk', group: 'a', spd: 1.8 },
    { at: 2.9, x: -3.6, z: 12, emerge: 'walk', group: 'a', spd: 1.2 },
    { at: 3.5, x: 5.4, z: 7, emerge: 'walk', group: 'a' },
    { at: 4.1, x: 0, z: 19, emerge: 'walk', group: 'a', spd: 2.0 },
    { at: 4.7, x: -5.4, z: 6, emerge: 'walk', group: 'a' },
    { at: 5.3, x: 3.4, z: 14, emerge: 'walk', group: 'a', spd: 1.5 },
    { at: 5.9, x: -2.0, z: 16, emerge: 'walk', group: 'a' },
    { at: 6.5, x: 4.6, z: 9, emerge: 'walk', group: 'a' },
    { at: 7.1, x: -0.6, z: 19, emerge: 'walk', group: 'a', spd: 2.0 },
    { at: 7.7, x: -4.6, z: 14, emerge: 'walk', group: 'a', spd: 1.4 },
    { at: 8.3, x: 2.0, z: 17, emerge: 'walk', group: 'a', spd: 1.6 },
  ],
  chimneys: [],
  survivors: [],
  barks: [
    { at: 0.4, text: 'Food court. Smells like pretzels and regret.' },
    { at: 4.0, text: "Nobody touch the Pizza Planet. It's been there since '98." },
  ],
};

export const CHAPTER4: ChapterDef = {
  id: 4, num: 4, title: 'THE MALL', sub: 'WEST HOLLYWEIRD GALLERIA, 11:47 PM', loader: 'mall', gifts: 4,
  shots: [concourse, foodCourt], boss: 'mallsanta', arena: 'village',
  // Santa's Village: the throne stage sits at z ~9; candy canes and the queue rope frame the floor.
  arenaPlate: { bg: 'mall-arena.webp', vp: [836, 400], size: PLATE, zRef: 0, match: 10, tip: { walls: [-5, 5], far: 9.5, ceiling: 9 } },
  bossName: 'MALL SANTA', bossTag: 'FORTY-NINE NINETY-NINE A PHOTO',
  bossIntro: 'A mall Santa?! Buddy, you are giving us ALL a bad name.',
  bossOutro: 'Nobody pays fifty bucks for a photo with a fake.',
};

// ---------------------------------------------------------------- roadmap
// The whole night: Boulevard > Swole Night > Club Tinsel > The Mall > Midnight Massacre.

// ---------------------------------------------------------------- chapter 4

const hill: ShotDef = {
  id: 'c4-hill', kind: 'hill', enter: 'cut', cast: CAST_HILL,
  // Painted graveyard hill. The ground climbs toward the church, so the rectory chimney is placed by its
  // screen position at `match` distance: (14.2, 7.5, 26).
  plate: { bg: 'hill-plate.webp', fg: 'hill-fg.webp', vp: [802, 438], size: PLATE, zRef: 4, match: 22, tip: { walls: [-3.5, 3.5], far: 40, travel: 0.35 } },
  keys: [{ t: 0, x: 0, z: 0 }, { t: 1.8, x: 0, z: 4 }, { t: 4.8, x: 0, z: 13 }, { t: 7.4, x: 0, z: 22 }],
  holds: [
    { at: 1.8, until: 'clear', group: 'a', max: 32 },
    { at: 4.8, until: 'clear', group: 'b', max: 32 },
  ],
  spawns: [
    { at: 0.9, x: -2.0, z: 11, emerge: 'rise', group: 'a', look: 4 },
    { at: 1.5, x: 3.2, z: 10, emerge: 'rise', group: 'a', look: 3 },
    { at: 2.0, x: 0.8, z: 12, emerge: 'rise', group: 'a', look: 6 },
    { at: 2.6, x: -2.4, z: 13.5, emerge: 'rise', group: 'a', look: 1 },
    { at: 3.2, x: 4.2, z: 14, emerge: 'rise', group: 'a', look: 11 },
    { at: 3.8, x: 0, z: 22, emerge: 'walk', group: 'a', look: 3, spd: 1.6 },
    { at: 4.4, x: -2.6, z: 13.5, emerge: 'rise', group: 'a', look: 6 },
    { at: 5.0, x: 2.4, z: 16, emerge: 'rise', group: 'a', look: 4 },
    { at: 5.2, x: -3, z: 18, emerge: 'rise', group: 'b', look: 1 },
    { at: 5.8, x: 3.4, z: 19, emerge: 'rise', group: 'b', look: 6 },
    { at: 6.4, x: -1.2, z: 21, emerge: 'rise', group: 'b', look: 3 },
    { at: 7.0, x: 2.0, z: 22, emerge: 'rise', group: 'b', look: 4 },
    { at: 7.6, x: 0, z: 30, emerge: 'walk', group: 'b', look: 11, spd: 2.0 },
    { at: 8.2, x: -3.6, z: 24, emerge: 'rise', group: 'b', look: 4 },
    { at: 8.8, x: 3.8, z: 25, emerge: 'rise', group: 'b', look: 1 },
    { at: 9.4, x: 0.5, z: 26, emerge: 'rise', group: 'b', look: 6 },
  ],
  chimneys: [{ id: 'h1', x: 14.2, y: 7.1, z: 26 }],
  survivors: [
    {
      id: 'anita', at: 4.9, x: -5, z: 16, name: 'ANITA NOG', look: 1,
      thanks: 'Choir practice is CANCELLED. Go get him, Santa!', reward: 'shells',
      attacker: { x: -6.2, z: 19, look: 4, emerge: 'rise' },
    },
  ],
  barks: [
    { at: 0.5, text: "Bells at midnight. That's never good news." },
    { at: 5.0, text: 'Rectory has a chimney. Finally, some {beep} tradition.' },
  ],
};

export const CHAPTER5: ChapterDef = {
  id: 5, num: 5, title: 'MIDNIGHT MASSACRE', sub: 'ST. TINSELTOWN, 11:58 PM', loader: 'ch4', gifts: 2,
  shots: [hill], boss: 'jesus', arena: 'church',
  arenaPlate: { bg: 'church-plate.webp', vp: [836, 560], size: PLATE, zRef: 0, match: 10, tip: { walls: [-5.5, 5.5], far: 13 } },
  bossName: 'ZOMBIE JESUS', bossTag: 'THE BIRTHDAY BOY',
  bossIntro: "Oh, come ON. It's YOUR {beep} birthday!",
  bossOutro: 'Happy birthday. Sorry about the halo.',
};

export const CHAPTERS: Record<ChapterId, ChapterDef> = { 1: CHAPTER1, 2: CHAPTER2, 3: CHAPTER3, 4: CHAPTER4, 5: CHAPTER5 };
/** Play order: the whole night. */
export const CHAPTER_ORDER: ChapterId[] = [1, 2, 3, 4, 5];
export const nextChapter = (id: ChapterId): ChapterId | null => CHAPTER_ORDER[CHAPTER_ORDER.indexOf(id) + 1] ?? null;

// ---------------------------------------------------------------- arena geometry

export const LOT = {
  // the painted sleigh sits ~9 units out
  wreck: { x: 0, z: 9.2 },
};

export const CHURCH = {
  chapelZ: 30,
  doorZ: 27,
  // on the painted church: the clear snow right of the steps, and the empty bell arch in the tower
  tree: { x: 6.5, z: 13 },
  bell: { x: 7.2, y: 14.1, z: 27 },
  plots: [
    { x: -6, z: 8 }, { x: -9, z: 13 }, { x: -6, z: 18 }, { x: -9, z: 23 },
    { x: 6, z: 8 }, { x: 9, z: 13 }, { x: 6, z: 18 }, { x: 9, z: 23 },
    { x: -12, z: 9 }, { x: 12, z: 10 }, { x: -12, z: 19 }, { x: 12, z: 20 },
  ],
  spawns: [
    { enc: 'g1', x: -6, z: 8 }, { enc: 'g2', x: 6, z: 9 }, { enc: 'g3', x: -9, z: 13.5 },
    { enc: 'g4', x: 9, z: 13 }, { enc: 'g5', x: -6, z: 18 }, { enc: 'g6', x: 6, z: 18.5 },
  ],
  rows: [1.2, 4, 7, 10],
};

/** Santa's random one-liners. {beep} renders as a bleeped grawlix. */
export const BARKS = {
  reload: ['Hold your {beep} reindeer.', 'Two shells. Like my two ex-wives.', 'Reloading. Nobody touch my nog.'],
  streak: ['Ho. Ho. Headshot.', 'Naughty list. Permanently.', 'Sleigh, queen. Literally.', "That's a coal-in-the-stocking situation."],
  chimney: ['Special delivery, {beep}!', 'Right down the hole. Like a pro.', 'Nailed it. Tip your Santa.'],
  timmy: 'Sorry Timmy... no PS6 this year. {beep}!',
  gift: ["Sorry Kayleigh. That was your pony. {beep}.", "There goes little Jayden's drone. Merry {beep} Christmas.", 'Return to sender!', 'Some assembly required.', "It's the thought that counts."],
  hurt: ['My {beep} candy cane!', 'Ow! That was my good side!', 'Watch the beard, {beep}!'],
  shotSurvivor: ['Watch the wig, Saint {beep}!', 'Rude! I am ALIVE, sweetie!'],
  bitten: ['Nooo! My lace front!', "Ugh. I'm turning. And not in a fun way."],
  empty: ["I'm out. Like everybody else in this town."],
};


/** Every zombie look a chapter can put on screen (scripted spawns, casts, attackers, boss-fight extras). */
export function chapterLooks(ch: ChapterDef): number[] {
  const looks = new Set<number>(ch.boss === 'rudolph' ? CAST_LOT : bossCast(ch.boss));
  for (const s of ch.shots) {
    for (const l of s.cast ?? s.spawns.map((sp) => sp.look ?? 0)) looks.add(l);
    for (const sv of s.survivors) looks.add(sv.attacker.look);
  }
  return [...looks];
}

/** Extra zombies a boss fight calls in. */
export function bossCast(b: BossKind): number[] {
  return b === 'rudolph' ? CAST_LOT : b === 'chad' ? CAST_GYM : b === 'gangrene' ? CAST_CLUB : b === 'mallsanta' ? CAST_MALL : CAST_HILL;
}
