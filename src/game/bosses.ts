// Brawler bosses: Chad, Lady Gangrene and Mall Santa share one fight loop (stalk, charge down a lane,
// throw a prop, a special move) and differ in tuning, poses, props and trash talk.
import type { ProjKind } from './types';

export type BrawlerKind = 'chad' | 'gangrene' | 'mallsanta';
export type BrawlerPose = 'walk' | 'walk_r' | 'lunge' | 'throw' | 'hurt' | 'split' | 'pose' | 'bell';

export interface BrawlerDef {
  /** sprite folder (also the boss kind) */
  sprite: BrawlerKind;
  /** debris look for the corpse and the ripped-off arm */
  look: number;
  stalkZ: number; hitZ: number; startZ: number;
  /** how far he or she struts side to side while stalking */
  sway: number;
  /** attack order; it loops */
  cycle: ('charge' | 'throw' | 'special')[];
  /** what gets thrown in phase 1 / phase 2, and from where ([dx, height] off the boss) */
  proj: [ProjKind, ProjKind];
  from: [[number, number], [number, number]];
  /** Chad only: enough pellets on the raised dumbbell drop it on his head */
  dropProp?: boolean;
  special?: {
    kind: 'slam' | 'bell';
    warnPose: BrawlerPose; pose: BrawlerPose;
    /** seconds of telegraph (phase 1, phase 2) */
    warn: [number, number];
    /** zombies summoned by the special */
    summon: number;
    /** stuck afterwards (takes extra damage) */
    recover: number;
  };
  /** shake / glitter colours when a weak point is hit */
  spray: [string, string];
  barColor: string; flash: string;
  who: string;
  taunts: { line: string; reply: string }[];
  lines: { missed: string; armOff: string; drop?: string };
  stampHalf: [string, string];
  stampDead: string;
}

export const BRAWLERS: Record<BrawlerKind, BrawlerDef> = {
  chad: {
    sprite: 'chad', look: 48, stalkZ: 10, hitZ: 5.4, startZ: 13.5, sway: 3.0,
    cycle: ['throw', 'charge'],
    proj: ['dumbbell', 'shaker'], from: [[-0.4, 3.3], [0.9, 1.9]], dropProp: true,
    spray: ['#ff2e9a', '#2ee6ff'], barColor: '#ff2e9a', flash: '255,46,154',
    who: 'CHAD',
    taunts: [
      { line: 'Merry CHEST-mas, bro!', reply: 'Nice pecs. Shame about the face.' },
      { line: 'Bro, your cardio is TRASH!', reply: 'I do the whole planet in one night, bro.' },
      { line: 'LIGHT WEIGHT, BABY!', reply: 'Heavy shells, baby.' },
      { line: 'This is MY gym, bro!', reply: 'Your membership just expired.' },
    ],
    lines: { missed: 'Missed me, meathead!', armOff: 'Bro. You dropped something.', drop: 'Spot me, bro? ...Nah.' },
    stampHalf: ['ARM DAY', 'HE ONLY NEEDS ONE'],
    stampDead: 'RIPPED',
  },
  gangrene: {
    sprite: 'gangrene', look: 49, stalkZ: 9.5, hitZ: 5.0, startZ: 15, sway: 2.4,
    cycle: ['throw', 'charge', 'special'],
    proj: ['wig', 'heel'], from: [[-0.8, 3.6], [1.0, 2.2]],
    special: { kind: 'slam', warnPose: 'pose', pose: 'split', warn: [1.3, 0.95], summon: 0, recover: 1.6 },
    spray: ['#ff2e9a', '#ffc83a'], barColor: '#ff2e9a', flash: '255,46,154',
    who: 'LADY GANGRENE',
    taunts: [
      { line: 'Red is NOT your color, Santa!', reply: 'Neither is gangrene, sweetheart.' },
      { line: 'This runway is MINE, honey!', reply: 'Then walk it. Straight into my shells.' },
      { line: 'Death drop, DEATH drop, DEATH DROP!', reply: 'Stick the landing, Your Majesty.' },
      { line: 'Is that a gun, or are you just happy to see me?', reply: 'Both. Mostly the gun.' },
    ],
    lines: { missed: 'Missed me, Miss Thing!', armOff: 'Girl. You dropped your arm.' },
    stampHalf: ['ONE-ARMED REALNESS', 'SHE IS STILL SERVING'],
    stampDead: 'SASHAYED',
  },
  mallsanta: {
    sprite: 'mallsanta', look: 50, stalkZ: 9, hitZ: 5.0, startZ: 10.5, sway: 2.6,
    cycle: ['throw', 'special', 'charge'],
    proj: ['present', 'present'], from: [[-0.8, 3.6], [1.0, 2.0]],
    special: { kind: 'bell', warnPose: 'bell', pose: 'bell', warn: [1.2, 0.9], summon: 2, recover: 0 },
    spray: ['#ffc83a', '#ff2340'], barColor: '#ff2340', flash: '255,35,64',
    who: 'MALL SANTA',
    taunts: [
      { line: 'Sit on my lap, little boy!', reply: 'Hard pass, buddy.' },
      { line: 'Ho ho HOLD STILL!', reply: 'Ho ho NO.' },
      { line: 'Forty-nine ninety-nine, CASH ONLY!', reply: 'I pay in buckshot.' },
      { line: "I'm the REAL Santa now!", reply: "Real Santa doesn't wear a name tag." },
    ],
    lines: { missed: 'Missed me, knockoff!', armOff: 'Shoulda unionized, pal.' },
    stampHalf: ['DEMOTED', 'NO LONGER EMPLOYEE OF THE MONTH'],
    stampDead: 'CLOCKED OUT',
  },
};

export const isBrawler = (k: string): k is BrawlerKind => k in BRAWLERS;

/** Painted prop for each thrown thing (world width). */
export const PROJ_ART: Record<Exclude<ProjKind, 'ornament'>, { file: string; w: number; spin: number; pop: string; light: string }> = {
  dumbbell: { file: 'sprites/chad/prop_dumbbell.webp', w: 1.5, spin: 5, pop: 'SMASHED!', light: '255,200,58' },
  shaker: { file: 'sprites/chad/prop_shaker.webp', w: 0.9, spin: 9, pop: 'SHAKEN!', light: '46,230,255' },
  wig: { file: 'sprites/gangrene/prop_spiked_wig.webp', w: 1.3, spin: 7, pop: 'WIG SNATCHED!', light: '255,46,154' },
  heel: { file: 'sprites/gangrene/prop_platform_heel.webp', w: 0.9, spin: 10, pop: 'HEEL BROKE!', light: '255,46,154' },
  present: { file: 'sprites/mallsanta/prop_present.webp', w: 1.0, spin: 6, pop: 'RETURN TO SENDER!', light: '255,200,58' },
};
