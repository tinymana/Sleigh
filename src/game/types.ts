import type { SRect } from './proj';

export interface FrameInput {
  /** Pointer in view (CSS px) coordinates. */
  ax: number; ay: number;
  fire: boolean; // shotgun, pressed this frame
  gift: boolean; // gift cannon, pressed this frame
  reload: boolean;
  interact: boolean;
  left: boolean; // boss-arena side-steps (pressed this frame)
  right: boolean;
  /** Player 2, Santa's Little Helper (an elf with a revolver): fire/reload/gift this frame, at ax2/ay2. */
  fire2?: boolean; reload2?: boolean; gift2?: boolean; ax2?: number; ay2?: number;
}

export const NO_INPUT: FrameInput = { ax: 0, ay: 0, fire: false, gift: false, reload: false, interact: false, left: false, right: false };

export type SfxName =
  | 'shot' | 'pistol' | 'reload' | 'empty' | 'hit' | 'splat' | 'groan' | 'alert' | 'chime' | 'door' | 'glass'
  | 'switch' | 'bell' | 'bellCreak' | 'hands' | 'roar' | 'halo' | 'hurt' | 'death' | 'jingle'
  | 'deny' | 'climb' | 'pickup' | 'treeLit' | 'bossHit' | 'whoosh' | 'step' | 'bleep' | 'cannon'
  | 'giftBoom' | 'splash' | 'yass' | 'bite' | 'snort' | 'charge' | 'crash' | 'ornament' | 'scream';

export interface ChapterStats {
  kills: number; shots: number; hits: number; headshots: number;
  chimneys: number; chimneysTotal: number;
  saved: number; survivorsTotal: number;
  time: number;
  /** longest kill chain, most kills from one blast, and the points they earned */
  bestCombo: number; bestMulti: number; comboPts: number;
}

export type GameEvent =
  | { t: 'sfx'; name: SfxName; vol?: number; pan?: number }
  | { t: 'shake'; amt: number }
  | { t: 'stamp'; text: string; color: string; sub?: string }
  | { t: 'panel'; text: string; color: string } // comic pop-up (HEADSHOT!, SPLAT!)
  | { t: 'multi'; n: number; heads: number; x: number; y: number; pts: number } // several kills from one blast, at their screen spot
  | { t: 'bark'; text: string; who?: string; zombie?: boolean } // speech caption, {beep} = bleep; zombie = trash talk
  | { t: 'toast'; text: string }
  | { t: 'dead' }
  | { t: 'bossIntro'; name: string; tag: string }
  | { t: 'bossPhase'; phase: number }
  | { t: 'bossDefeated' }
  | { t: 'chapterClear'; stats: ChapterStats }
  | { t: 'finaleDone'; stats: ChapterStats }
  | { t: 'flash'; color: string; a: number }
  | { t: 'scene'; id: string };

export type Emerge = 'walk' | 'bush' | 'window' | 'fence' | 'rise' | 'door' | 'climb';

export type ZState = 'emerge' | 'walk' | 'attack' | 'dead' | 'pending' | 'collapse';

export interface Zombie {
  id: number;
  enc?: string; // finale encounter id
  group?: string;
  look: number;
  x: number; z: number; y: number;
  hx: number; hz: number;
  off: number;
  hp: number;
  state: ZState; t: number;
  emerge: Emerge; ex: number;
  speed: number;
  armsLost: number; // bit 1 = arm on the screen's left, bit 2 = screen right
  firstArm?: number; // which bit went first (picks the damaged sprite when both are gone)
  headless: boolean;
  attackT: number; cooldown: number;
  hitFlash: number; stagger: number;
  walkT: number;
  revivedRing: number;
  corpse: Debris | null;
  collapseT: number;
  prey?: string; // survivor id it's going for
  taunted?: boolean; // has had its chance to heckle Santa
}

export interface Survivor {
  id: string; name: string; look: number;
  x: number; z: number;
  state: 'danger' | 'saved' | 'bitten' | 'gone';
  t: number; attackerId: number;
  thanks: string; reward: 'shells' | 'life';
  shotT: number;
}

export interface Chimney { id: string; x: number; y: number; z: number; state: 'open' | 'hit' | 'missed'; t: number; pending: boolean }

export interface Gift { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; t: number; dur: number; chimney: string | null; spin: number; color: number }

export interface Projectile { id: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; lane: number; t: number; kind: ProjKind }
export type ProjKind = 'ornament' | 'dumbbell' | 'shaker' | 'wig' | 'heel' | 'present';

export interface Particle {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number; color: string; size: number;
  kind: 'blood' | 'snow' | 'spark' | 'glass' | 'confetti' | 'smoke' | 'halo' | 'ecto' | 'soot' | 'water';
}

export interface Debris {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  rot: number; vr: number;
  kind: 'arm' | 'leg' | 'head' | 'corpse' | 'wig' | 'gift' | 'bossHead' | 'bossArm' | 'antler' | 'nose';
  look: number; life: number;
  /** arm pieces: which screen side it came from; corpses: the dead zombie's injuries */
  side?: number; arms?: number; firstArm?: number; headless?: boolean;
}

export interface Decal { x: number; z: number; size: number; color: string; rot: number }
/** Blood (or snow) on the camera lens. Screen-space, normalized. */
export interface LensSplat { x: number; y: number; r: number; life: number; color: string; drips: number[] }

/** Something Santa can use with Interact / by tapping its tag (no shell spent). */
export interface Tag {
  id: 'churchTree';
  label: string;
  enabled: boolean;
  x: number; y: number; z: number;
  rect?: SRect | null;
}
