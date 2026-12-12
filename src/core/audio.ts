// WebAudio: generated SFX + an adaptive soundtrack. Music plays your Suno MP3s
// from public/assets/music/ when present (cruise/combat crossfaded on the beat),
// otherwise a procedural score with layers that swell when the dead show up.
import type { SfxName } from '../game/types';
import { assetUrl } from '../config';
/** 0.6 s of silence: looped on older iOS so the game's sound plays even with the silent switch on. */
const SILENT_MP3 = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAAGQAACuoAGhoaIyMjIy0tLS02NjY2QEBAQEpKSkpTU1NTXV1dXWZmZmZwcHBweXl5eYODg4ONjY2NlpaWlqCgoKCpqamps7Ozs729vb3GxsbG0NDQ0NnZ2dnj4+Pj7Ozs7Pb29vb/////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCUgAAAAAAAArqJwTg6QAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';

type Name = SfxName | 'ui' | 'uiMove' | 'start';
export type Theme = 'title' | 'ch1' | 'pool' | 'boss1' | 'gym' | 'boss2' | 'club' | 'boss3' | 'mall' | 'bossMall' | 'ch4' | 'boss4' | 'victory' | 'gameover'
  | 'songKing' | 'songChest' | 'songDeath' | 'song4999' | 'songSilent' | 'songSantaDown';

interface ThemeDef {
  bpm: number; root: number;
  chords: number[][];
  bass: 'disco' | 'pulse' | 'gallop' | 'walk';
  lead: number[];
  organ?: boolean; choir?: boolean; guitar?: boolean; swing?: boolean;
  files?: { cruise: string; combat?: string; loopStart?: number };
}

/** Recorded SFX (public/assets/sfx/). A random take plays, slightly re-pitched; the synth version is the fallback. */
const SAMPLES: Partial<Record<Name, { files: string[]; vol: number; pitch?: number; rate?: number }>> = {
  shot: { files: ['shot-1', 'shot-2', 'shot-3'], vol: 0.95 },
  // the elf's revolver: the shotgun takes, sped up into a sharper crack
  pistol: { files: ['shot-1', 'shot-2', 'shot-3'], vol: 0.65, rate: 1.55 },
  reload: { files: ['reload-1', 'reload-2'], vol: 0.8 },
  empty: { files: ['empty'], vol: 0.7 },
  hit: { files: ['hit-1', 'hit-2'], vol: 0.7 },
  splat: { files: ['splat-1', 'splat-2', 'splat-3'], vol: 0.85 },
  groan: { files: ['groan-1', 'groan-2', 'groan-3', 'groan-4'], vol: 0.55, pitch: 0.12 },
  bite: { files: ['bite'], vol: 0.85 },
  glass: { files: ['glass'], vol: 0.8 },
  crash: { files: ['crash'], vol: 0.9 },
  giftBoom: { files: ['gift'], vol: 0.9 },
  splash: { files: ['splash'], vol: 0.8 },
  roar: { files: ['roar'], vol: 1 },
  bell: { files: ['bell'], vol: 0.8, pitch: 0 },
  bossHit: { files: ['punch'], vol: 0.8 },
  scream: { files: ['scream'], vol: 0.6 },
};
export const SFX_FILES = [...new Set(Object.values(SAMPLES).flatMap((d) => d!.files))];

const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
const R = -99;

const THEMES: Record<Theme, ThemeDef> = {
  // Soundtrack: Sleigh Main Title, Cruise/combat (ch1), Sleigh Queen (pool party), Red Nose Road Kill (Rudolph),
  // Midnight Mass (ch4), The Bday Boy (Jesus), Perfect Xmas (victory), Santa Down (game over).
  // Swole Night (ch2): The Gym + Chad's theme. Stored for later chapters: ch2-club-tinsel, boss-gangrene.
  // The Mall (ch4): Last Minute Shopping, cut to a seamless 1:51 loop.
  // Mall Santa: Forty-Nine Ninety-Nine (Boss Mix). Opening plays once, then 0:36 to the end loops.
  title: { bpm: 118, root: 50, chords: [[0, 3, 7], [-2, 2, 5], [-5, -2, 2], [-3, 1, 4]], bass: 'disco', lead: [4, R, 3, R, 2, R, 0, R, 2, 3, 4, R, 6, R, 4, R, 3, R, 2, R, 0, R, -1, R, 0, R, 2, R, 1, R, R, R], files: { cruise: 'song-christmas-eve.mp3' } },
  ch1: { bpm: 124, root: 45, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: 'disco', lead: [7, R, 9, 7, R, 4, R, R, 7, R, 9, 11, R, 9, R, R, 7, R, 9, 7, R, 4, R, 2, 4, R, 2, 0, R, R, R, R], files: { cruise: 'ch1-cruise.mp3', combat: 'ch1-combat.mp3' } },
  pool: { bpm: 124, root: 45, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: 'disco', lead: [7, R, 9, 7, R, 4, R, R, 7, R, 9, 11, R, 9, R, R, 7, R, 9, 7, R, 4, R, 2, 4, R, 2, 0, R, R, R, R], files: { cruise: 'pool.mp3' } },
  gym: { bpm: 128, root: 45, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: 'pulse', lead: [7, R, 9, 7, R, 4, R, R, 7, R, 9, 11, R, 9, R, R, 7, R, 9, 7, R, 4, R, 2, 4, R, 2, 0, R, R, R, R], files: { cruise: 'ch3-the-gym.mp3' } },
  boss2: { bpm: 140, root: 40, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], bass: 'gallop', guitar: true, lead: [7, 7, 6, 4, R, 4, 6, 7, 9, R, 7, R, 6, R, 4, R, 7, 7, 6, 4, R, 4, 6, 7, 11, R, 9, R, 7, R, R, R], files: { cruise: 'boss-chad.mp3' } },
  club: { bpm: 124, root: 45, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: 'disco', lead: [7, R, 9, 7, R, 4, R, R, 7, R, 9, 11, R, 9, R, R, 7, R, 9, 7, R, 4, R, 2, 4, R, 2, 0, R, R, R, R], files: { cruise: 'ch2-club-tinsel.mp3' } },
  boss3: { bpm: 140, root: 40, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], bass: 'gallop', guitar: true, lead: [7, 7, 6, 4, R, 4, 6, 7, 9, R, 7, R, 6, R, 4, R, 7, 7, 6, 4, R, 4, 6, 7, 11, R, 9, R, 7, R, R, R], files: { cruise: 'boss-gangrene.mp3' } },
  // No Mall level track yet (the Boulevard score stands in); Mall Santa fights to his villain song.
  mall: { bpm: 124, root: 45, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: 'disco', lead: [7, R, 9, 7, R, 4, R, R, 7, R, 9, 11, R, 9, R, R, 7, R, 9, 7, R, 4, R, 2, 4, R, 2, 0, R, R, R, R], files: { cruise: 'mall-last-minute.mp3' } },
  bossMall: { bpm: 140, root: 40, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], bass: 'gallop', guitar: true, lead: [7, 7, 6, 4, R, 4, 6, 7, 9, R, 7, R, 6, R, 4, R, 7, 7, 6, 4, R, 4, 6, 7, 11, R, 9, R, 7, R, R, R], files: { cruise: 'boss-mallsanta.mp3', loopStart: 36.0 } },
  boss1: { bpm: 140, root: 40, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], bass: 'gallop', guitar: true, lead: [7, 7, 6, 4, R, 4, 6, 7, 9, R, 7, R, 6, R, 4, R, 7, 7, 6, 4, R, 4, 6, 7, 11, R, 9, R, 7, R, R, R], files: { cruise: 'boss-rudolph.mp3' } },
  ch4: { bpm: 110, root: 48, chords: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2]], bass: 'pulse', organ: true, choir: true, lead: [7, R, R, R, 8, R, 7, R, 5, R, R, R, 3, R, 2, R, 0, R, R, R, 2, R, 3, R, 2, R, -1, R, 0, R, R, R], files: { cruise: 'ch4.mp3' } },
  boss4: { bpm: 150, root: 36, chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-5, -1, 2]], bass: 'gallop', organ: true, choir: true, guitar: true, lead: [7, 8, 7, R, 3, R, 7, 8, 10, R, 8, 7, R, 3, R, R, 7, 8, 7, R, 3, R, 1, R, 0, R, -1, R, 0, R, R, R], files: { cruise: 'boss-jesus.mp3' } },
  // The musical: sung numbers play where nobody is talking (title, chapter cards, game over, credits).
  songKing: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-king.mp3' } },
  songChest: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-chestmas.mp3' } },
  songDeath: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-death-drop.mp3' } },
  song4999: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-4999.mp3' } },
  songSilent: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-silent-night.mp3' } },
  songSantaDown: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'song-santa-down.mp3' } },
  victory: { bpm: 120, root: 53, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bass: 'disco', choir: true, lead: [4, R, 4, 5, 7, R, 9, R, 7, R, 5, R, 4, R, 2, R, 4, R, 4, 5, 7, R, 11, R, 9, R, 7, R, 7, R, R, R], files: { cruise: 'victory.mp3' } },
  gameover: { bpm: 72, root: 50, chords: [[0, 3, 7, 10], [5, 9, 12, 15], [0, 3, 7, 10], [-2, 2, 5, 8]], bass: 'walk', swing: true, lead: [4, R, R, 3, R, R, 2, R, 0, R, R, R, R, R, R, R, 2, R, R, 3, R, R, 4, R, 2, R, R, R, R, R, R, R], files: { cruise: 'song-santa-down.mp3' } },
};

export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private voiceBus!: GainNode;
  private duck!: GainNode;
  private voiceSrc: AudioBufferSourceNode | null = null;
  private comp!: DynamicsCompressorNode;
  private noise!: AudioBuffer;
  private last = new Map<string, number>();
  private volume = 0.8;
  private musicVol = 0.6;

  private theme: Theme | null = null;
  private layers: { base: GainNode; combat: GainNode; boss: GainNode } | null = null;
  private seqTimer = 0;
  private step = 0;
  private nextT = 0;
  private intensity = 0;
  private tracks: { cruise: AudioBufferSourceNode; combat?: AudioBufferSourceNode; gC: GainNode; gK?: GainNode } | null = null;
  private bufCache = new Map<string, AudioBuffer | null>();
  private pendingStinger: string | null = null;

  setVolume(v: number) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v * v, this.ctx!.currentTime, 0.02); }
  setMusicVolume(v: number) { this.musicVol = v; if (this.musicBus) this.musicBus.gain.setTargetAtTime(v * v, this.ctx!.currentTime, 0.05); }

  private silentEl: HTMLAudioElement | null = null;
  /** true while the game itself has paused the audio (pause menu): taps then don't wake it */
  private held = false;
  private lastTry = 0;
  private restartTheme: Theme | null = null;

  /** The audio never came back (iOS after switching apps, especially Chrome): drop it and start fresh. */
  private rebuildAudio() {
    const theme = this.theme;
    try { this.stopMusic(0); } catch { /* ignore */ }
    try { this.voiceSrc?.stop(); } catch { /* ignore */ }
    const old = this.ctx;
    this.ctx = null; this.theme = null; this.tracks = null; this.layers = null; this.voiceSrc = null;
    try { void old?.close(); } catch { /* ignore */ }
    this.restartTheme = theme; // decoded sounds and music are kept: they work in the new audio too
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (this.held) return;
    // a tap finds the audio still off although an earlier tap (a moment ago) asked it to start: it's stuck
    const now = performance.now();
    if (this.ctx && this.ctx.state !== 'running' && this.lastTry && now - this.lastTry > 600) this.rebuildAudio();
    // iPhone/iPad: Web Audio obeys the ring/silent switch unless the page counts as a media player.
    // iOS 17+ lets us say so; older iOS needs a silent looping <audio> playing to switch the session over.
    try { const as = (navigator as any).audioSession; if (as && as.type !== 'playback') as.type = 'playback'; } catch { /* not supported */ }
    if (!this.silentEl && 'ontouchend' in document && !(navigator as any).audioSession) {
      const a = new Audio(SILENT_MP3); a.loop = true; a.setAttribute('playsinline', '');
      a.play().catch(() => {}); this.silentEl = a;
    }
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -12; this.comp.ratio.value = 4;
      this.master = this.ctx.createGain(); this.master.gain.value = this.volume * this.volume;
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = this.musicVol * this.musicVol;
      this.voiceBus = this.ctx.createGain(); this.voiceBus.gain.value = 1.15;
      this.duck = this.ctx.createGain();
      this.sfxBus.connect(this.master); this.musicBus.connect(this.duck).connect(this.master); this.voiceBus.connect(this.master);
      this.master.connect(this.comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') {
      this.lastTry = now;
      this.ctx.resume().then(() => { if (this.ctx?.state === 'running') this.lastTry = 0; }).catch(() => {}); // also 'interrupted' (a call, another app)
      // iOS: some versions only open the audio once a sound has actually started inside the tap
      try { const b = this.ctx.createBuffer(1, 1, 22050), src = this.ctx.createBufferSource(); src.buffer = b; src.connect(this.ctx.destination); src.start(0); } catch { /* ignore */ }
    }
    else this.lastTry = 0;
    this.preloadSfx();
    if (this.restartTheme) { const t = this.restartTheme; this.restartTheme = null; void this.startMusic(t); }
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running'; }
  suspend() { this.held = true; this.ctx?.suspend().catch(() => {}); }
  resume() { this.held = false; if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); if (this.silentEl?.paused) this.silentEl.play().catch(() => {}); }

  // ---------------------------------------------------------------- blocks
  private out(vol: number, pan: number): AudioNode {
    const ctx = this.ctx!;
    const g = ctx.createGain(); g.gain.value = vol;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(this.sfxBus); }
    else g.connect(this.sfxBus);
    return g;
  }

  private tone(dest: AudioNode, type: OscillatorType, f0: number, f1: number, t0: number, dur: number, vol: number, attack = 0.005, detune = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  private burst(dest: AudioNode, t0: number, dur: number, vol: number, filter: BiquadFilterType, f0: number, f1 = f0, q = 1) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const bq = ctx.createBiquadFilter(); bq.type = filter; bq.Q.value = q;
    bq.frequency.setValueAtTime(f0, t0);
    bq.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(bq).connect(g).connect(dest);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  }

  private voice(dest: AudioNode, t0: number, dur: number, f0: number, f1: number, vol: number, formant = 600) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f1, t0 + dur);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 6 + Math.random() * 4;
    const lg = ctx.createGain(); lg.gain.value = f0 * 0.05; lfo.connect(lg).connect(o.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = formant; bp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.06);
    g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(bp).connect(g).connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
  }

  private bell(dest: AudioNode, t0: number, f: number, dur: number, vol: number) {
    for (const [r, v] of [[0.5, 0.5], [1, 1], [1.19, 0.5], [1.5, 0.35], [2, 0.4], [2.74, 0.25]] as const) this.tone(dest, 'sine', f * r, f * r * 0.998, t0, dur * (1.2 - r * 0.12), vol * v, 0.003);
  }

  /** Multi-kill sting: a shake of sleigh bells and a bell run that climbs one note per extra body. */
  combo(n: number, pan = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const o = this.out(1, pan), t = this.ctx.currentTime + 0.01;
    const run = [1047, 1175, 1319, 1568, 1760, 2093, 2349];      // C major, up from C6
    const notes = Math.min(n, run.length);
    for (let i = 0; i < 4 + notes * 2; i++) this.burst(o, t + i * 0.045, 0.06, 0.3, 'highpass', 7000);
    for (let i = 0; i < notes; i++) this.bell(o, t + i * 0.075, run[i], 0.7, 0.1);
    if (n >= 3) this.tone(o, 'sine', 110, 40, t, 0.35, 0.5);   // a thump under the big ones
    if (n >= 3) this.pendingStinger = 'chime';
  }

  // ---------------------------------------------------------------- sfx
  play(name: Name, vol = 1, pan = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const gap = name === 'hit' ? 0.03 : name === 'groan' ? 0.4 : 0.02;
    if ((this.last.get(name) ?? -1) > now - gap) return;
    this.last.set(name, now);
    const o = this.out(vol, pan);
    const t = now + 0.005;
    const smp = SAMPLES[name];
    if (smp) {
      const pick = smp.files[Math.floor(Math.random() * smp.files.length)];
      const buf = this.bufCache.get(`sfx:${pick}`);
      if (buf) {
        const src = this.ctx.createBufferSource(); src.buffer = buf;
        const pr = smp.pitch ?? 0.06; src.playbackRate.value = (smp.rate ?? 1) * (1 + (Math.random() * 2 - 1) * pr);
        const g = this.ctx.createGain(); g.gain.value = smp.vol;
        src.connect(g).connect(o); src.start(t);
        return;
      }
    }
    switch (name) {
      case 'shot': this.burst(o, t, 0.4, 1.2, 'lowpass', 4200, 260, 0.7); this.tone(o, 'sine', 140, 38, t, 0.28, 1.0); this.burst(o, t, 0.06, 0.8, 'highpass', 3000); break;
      case 'pistol': this.burst(o, t, 0.18, 1.0, 'lowpass', 6000, 500, 0.7); this.tone(o, 'sine', 220, 60, t, 0.14, 0.7); this.burst(o, t, 0.04, 0.8, 'highpass', 4000); break;
      case 'reload': this.burst(o, t, 0.04, 0.5, 'bandpass', 2400, 2400, 4); this.burst(o, t + 0.12, 0.05, 0.6, 'bandpass', 1500, 1500, 4); this.burst(o, t + 0.22, 0.09, 0.6, 'bandpass', 900, 600, 2); break;
      case 'empty': this.burst(o, t, 0.03, 0.5, 'highpass', 3500); break;
      case 'hit': this.burst(o, t, 0.1, 0.7, 'bandpass', 900, 400, 2); this.tone(o, 'triangle', 320, 90, t, 0.1, 0.4); break;
      case 'splat': this.burst(o, t, 0.35, 0.9, 'lowpass', 1600, 120, 1); this.tone(o, 'sine', 420, 60, t, 0.25, 0.6); this.tone(o, 'square', 180, 900, t + 0.05, 0.12, 0.08); this.voice(o, t + 0.05, 0.5, 120, 60, 0.25); break;
      case 'groan': this.voice(o, t, 0.9 + Math.random() * 0.5, 95 + Math.random() * 40, 70 + Math.random() * 20, 0.35); break;
      case 'alert': this.voice(o, t, 0.45, 150, 280, 0.45); break;
      case 'chime': [1047, 1319, 1568, 2093].forEach((f, i) => this.bell(o, t + i * 0.07, f, 0.9, 0.18)); this.pendingStinger = 'chime'; break;
      case 'door': this.tone(o, 'sawtooth', 220, 140, t, 0.18, 0.08); this.burst(o, t + 0.12, 0.08, 0.5, 'lowpass', 600); break;
      case 'glass': this.burst(o, t, 0.5, 0.9, 'highpass', 2500, 6000); for (let i = 0; i < 9; i++) this.tone(o, 'sine', 2500 + Math.random() * 4000, 2000, t + Math.random() * 0.4, 0.15, 0.12); break;
      case 'switch': this.burst(o, t, 0.03, 0.6, 'highpass', 3000); this.tone(o, 'square', 220, 880, t + 0.04, 0.35, 0.1); break;
      case 'bell': this.bell(o, t, 196, 3.2, 0.5); this.tone(o, 'sine', 60, 40, t, 1.5, 0.5); break;
      case 'bellCreak': this.tone(o, 'sawtooth', 110, 80, t, 0.5, 0.06); this.tone(o, 'sawtooth', 95, 120, t + 0.6, 0.5, 0.06); break;
      case 'hands': this.burst(o, t, 0.5, 0.8, 'lowpass', 400, 80, 1); for (let i = 0; i < 5; i++) this.burst(o, t + Math.random() * 0.25, 0.04, 0.4, 'bandpass', 1800, 1800, 3); break;
      case 'roar': { const ws = this.ctx.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) c[i] = Math.tanh((i / 128 - 1) * 4); ws.curve = c; ws.connect(o); this.voice(ws, t, 1.3, 80, 45, 0.8); this.voice(ws, t, 1.3, 121, 70, 0.4); this.burst(o, t, 1.0, 0.4, 'lowpass', 500, 100); break; }
      case 'halo': this.burst(o, t, 0.7, 1, 'highpass', 2000, 7000); for (let i = 0; i < 12; i++) this.tone(o, 'sine', 3000 + Math.random() * 3000, 2500, t + Math.random() * 0.5, 0.2, 0.12); [523, 659, 784].forEach((f) => this.tone(o, 'triangle', f, f * 0.5, t + 0.2, 1.8, 0.12, 0.2)); this.tone(o, 'sine', 90, 30, t, 0.8, 0.9); break;
      case 'hurt': this.tone(o, 'triangle', 240, 110, t, 0.18, 0.5); this.burst(o, t, 0.1, 0.4, 'bandpass', 700, 300, 2); break;
      case 'death': [392, 370, 349, 311].forEach((f, i) => this.tone(o, 'sawtooth', f, f * (i === 3 ? 0.8 : 0.98), t + i * 0.28, i === 3 ? 0.9 : 0.26, 0.09, 0.02)); break;
      case 'jingle': for (let i = 0; i < 8; i++) this.burst(o, t + i * 0.09, 0.08, 0.35, 'highpass', 7000); [1568, 1760, 2093].forEach((f, i) => this.bell(o, t + i * 0.12, f, 0.6, 0.08)); break;
      case 'deny': this.tone(o, 'square', 180, 170, t, 0.1, 0.1); this.tone(o, 'square', 140, 130, t + 0.11, 0.14, 0.1); break;
      case 'climb': case 'whoosh': this.burst(o, t, 0.45, 0.5, 'bandpass', 300, 2600, 1.5); break;
      case 'step': this.burst(o, t, 0.08, 0.35, 'lowpass', 500); break;
      case 'pickup': this.tone(o, 'square', 660, 1320, t, 0.12, 0.12); this.tone(o, 'square', 990, 1980, t + 0.07, 0.1, 0.1); break;
      case 'treeLit': [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => this.bell(o, t + i * 0.1, f, 1.4, 0.13)); for (let i = 0; i < 14; i++) this.burst(o, t + i * 0.07, 0.06, 0.2, 'highpass', 7500); break;
      case 'bossHit': this.tone(o, 'sine', 160, 70, t, 0.12, 0.45); this.burst(o, t, 0.08, 0.4, 'bandpass', 700, 300, 2); break;
      case 'bleep': this.tone(o, 'sine', 1000, 1000, t + 0.05, 0.42, 0.22, 0.002); break;
      case 'cannon': this.burst(o, t, 0.25, 0.8, 'bandpass', 600, 1800, 1.2); this.tone(o, 'sine', 300, 90, t, 0.2, 0.6); this.tone(o, 'triangle', 880, 1760, t + 0.03, 0.15, 0.12); break;
      case 'giftBoom': this.burst(o, t, 0.6, 1, 'lowpass', 2500, 120, 0.8); this.tone(o, 'sine', 120, 35, t, 0.4, 0.9); for (let i = 0; i < 6; i++) this.tone(o, 'square', 600 + i * 220, 1200 + i * 300, t + 0.05 + i * 0.04, 0.12, 0.05); break;
      case 'splash': this.burst(o, t, 0.6, 0.7, 'bandpass', 1500, 400, 1); break;
      case 'yass': this.voice(o, t, 0.5, 330, 520, 0.4, 1100); this.tone(o, 'triangle', 660, 990, t + 0.3, 0.25, 0.15); this.pendingStinger = 'save'; break;
      case 'scream': this.voice(o, t, 0.7, 520, 380, 0.35, 1300); break;
      case 'bite': this.burst(o, t, 0.15, 0.8, 'lowpass', 900, 200, 2); this.tone(o, 'square', 120, 60, t, 0.12, 0.3); break;
      case 'snort': this.burst(o, t, 0.5, 0.9, 'bandpass', 400, 200, 2); this.voice(o, t + 0.1, 0.5, 90, 70, 0.4, 400); break;
      case 'charge': for (let i = 0; i < 10; i++) this.burst(o, t + i * 0.09, 0.07, 0.7, 'lowpass', 300); this.voice(o, t, 0.8, 100, 160, 0.5, 500); break;
      case 'crash': this.burst(o, t, 0.8, 1.2, 'lowpass', 3000, 100, 0.8); this.tone(o, 'sine', 80, 30, t, 0.6, 1); for (let i = 0; i < 8; i++) this.tone(o, 'sine', 1800 + Math.random() * 2000, 1500, t + Math.random() * 0.3, 0.25, 0.1); break;
      case 'ornament': this.tone(o, 'triangle', 600, 300, t, 0.6, 0.25); this.burst(o, t, 0.3, 0.3, 'highpass', 2000, 5000); break;
      case 'ui': this.tone(o, 'square', 880, 880, t, 0.06, 0.07); break;
      case 'uiMove': this.tone(o, 'square', 660, 660, t, 0.04, 0.05); break;
      case 'start': [523, 659, 784, 1047].forEach((f, i) => this.tone(o, 'square', f, f, t + i * 0.07, 0.1, 0.07)); break;
    }
  }

  // ---------------------------------------------------------------- voice
  private voiceCache = new Map<string, Promise<AudioBuffer | null>>();
  private loadVoice(file: string) {
    let p = this.voiceCache.get(file);
    if (!p) {
      p = (async () => {
        try {
          const res = await fetch(assetUrl(`voices/${file}`));
          const type = res.headers.get('content-type') || '';
          if (!res.ok || type.includes('text/html')) return null;
          return await this.ctx!.decodeAudioData(await res.arrayBuffer());
        } catch { return null; }
      })();
      this.voiceCache.set(file, p);
    }
    return p;
  }
  /** Warm the cache so lines play the instant they're triggered. */
  /** Decode the recorded SFX; until one is ready its synth version plays. */
  preloadSfx() {
    if (!this.ctx) return;
    for (const f of SFX_FILES) {
      const key = `sfx:${f}`;
      if (this.bufCache.has(key)) continue;
      this.bufCache.set(key, null);
      void (async () => {
        try {
          const res = await fetch(assetUrl(`sfx/${f}.mp3`));
          const type = res.headers.get('content-type') || '';
          if (res.ok && !type.includes('text/html')) this.bufCache.set(key, await this.ctx!.decodeAudioData(await res.arrayBuffer()));
        } catch { /* keep the synth fallback */ }
      })();
    }
  }

  preloadVoices(files: string[]) { if (this.ctx) for (const f of files) void this.loadVoice(f); }
  /** Speak a line: cuts off the previous one and ducks the music under it. */
  async speak(file: string) {
    if (!this.ctx) return;
    const buf = await this.loadVoice(file);
    if (!buf || !this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    try { this.voiceSrc?.stop(); } catch { /* already stopped */ }
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(this.voiceBus); s.start(t);
    this.voiceSrc = s;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(0.45, t, 0.05);
    this.duck.gain.setTargetAtTime(1, t + buf.duration, 0.25);
    s.onended = () => { if (this.voiceSrc === s) this.voiceSrc = null; };
  }

  // ---------------------------------------------------------------- music
  private async loadBuf(file: string): Promise<AudioBuffer | null> {
    if (this.bufCache.has(file)) return this.bufCache.get(file)!;
    let buf: AudioBuffer | null = null;
    try {
      const res = await fetch(assetUrl(`music/${file}`));
      const type = res.headers.get('content-type') || '';
      if (res.ok && !type.includes('text/html')) buf = await this.ctx!.decodeAudioData(await res.arrayBuffer());
    } catch { buf = null; }
    this.bufCache.set(file, buf);
    return buf;
  }

  /** Fetch + decode a theme's MP3s ahead of time (missing files resolve fine). */
  async preloadTheme(theme: Theme) {
    if (!this.ctx) return;
    const f = THEMES[theme].files;
    if (!f) return;
    await this.loadBuf(f.cruise);
    if (f.combat) await this.loadBuf(f.combat);
  }

  stopMusic(fade = 0.6) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    window.clearInterval(this.seqTimer); this.seqTimer = 0;
    if (this.layers) {
      const l = this.layers;
      for (const g of [l.base, l.combat, l.boss]) g.gain.setTargetAtTime(0, t, fade / 4);
      setTimeout(() => { l.base.disconnect(); l.combat.disconnect(); l.boss.disconnect(); }, fade * 1000 + 300);
      this.layers = null;
    }
    if (this.tracks) {
      const tr = this.tracks;
      tr.gC.gain.setTargetAtTime(0, t, fade / 4); tr.gK?.gain.setTargetAtTime(0, t, fade / 4);
      setTimeout(() => { try { tr.cruise.stop(); tr.combat?.stop(); } catch { /* already stopped */ } }, fade * 1000 + 300);
      this.tracks = null;
    }
    this.theme = null;
  }

  async startMusic(theme: Theme) {
    if (!this.ctx || this.theme === theme) return;
    this.stopMusic(0.8);
    this.theme = theme;
    const def = THEMES[theme];
    if (def.files) {
      const cruise = await this.loadBuf(def.files.cruise);
      const combat = def.files.combat ? await this.loadBuf(def.files.combat) : null;
      if (this.theme !== theme) return;
      if (cruise) {
        const ctx = this.ctx, t0 = ctx.currentTime + 0.05;
        const ls = def.files.loopStart ?? 0;
        const mk = (b: AudioBuffer, v: number) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; if (ls > 0 && ls < b.duration) { s.loopStart = ls; s.loopEnd = b.duration; } const g = ctx.createGain(); g.gain.value = v; s.connect(g).connect(this.musicBus); s.start(t0); return { s, g }; };
        const a = mk(cruise, combat ? 1 - this.intensity * 0.85 : 1);
        const b = combat ? mk(combat, this.intensity) : null;
        this.tracks = { cruise: a.s, gC: a.g, combat: b?.s, gK: b?.g };
        return;
      }
    }
    const ctx = this.ctx;
    const mk = () => { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.musicBus); return g; };
    this.layers = { base: mk(), combat: mk(), boss: mk() };
    this.layers.base.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
    this.applyIntensity(true);
    this.step = 0;
    this.nextT = ctx.currentTime + 0.08;
    this.seqTimer = window.setInterval(() => this.schedule(), 25);
  }

  /** 0 = cruising, 1 = full combat. Smoothly crossfades layers / stems. */
  setIntensity(v: number) {
    if (Math.abs(v - this.intensity) < 0.01) return;
    this.intensity = v;
    this.applyIntensity(false);
  }

  private applyIntensity(now: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, tc = now ? 0.01 : 0.9;
    const boss = this.theme === 'boss1' || this.theme === 'boss4';
    if (this.layers) {
      this.layers.combat.gain.setTargetAtTime(boss ? 1 : this.intensity, t, tc);
      this.layers.boss.gain.setTargetAtTime(boss ? 1 : 0, t, tc);
    }
    if (this.tracks?.gK) { this.tracks.gK.gain.setTargetAtTime(this.intensity, t, tc); this.tracks.gC.gain.setTargetAtTime(1 - this.intensity * 0.85, t, tc); }
  }

  /** Musical stinger quantized to the next eighth note. */
  stinger(kind: 'chime' | 'hit' | 'save') { this.pendingStinger = kind; }

  private schedule() {
    if (!this.ctx || !this.layers || !this.theme) return;
    const def = THEMES[this.theme];
    const spb = 60 / def.bpm / 4;
    while (this.nextT < this.ctx.currentTime + 0.15) {
      this.playStep(def, this.step, this.nextT, spb);
      this.nextT += spb * (def.swing ? (this.step % 2 === 0 ? 1.3 : 0.7) : 1);
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(def: ThemeDef, s: number, t: number, spb: number) {
    const L = this.layers!;
    const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const bar = Math.floor(s / 16), b16 = s % 16;
    const chord = def.chords[bar % def.chords.length];
    const scale = this.theme === 'victory' ? MAJ : MIN;
    const deg = (d: number) => { const o = Math.floor(d / 7); const i = ((d % 7) + 7) % 7; return scale[i] + o * 12; };
    if (def.bass !== 'walk') {
      if (b16 % 4 === 0) this.kick(L.combat, t, 0.8);
      if (b16 % 8 === 4) this.burst(L.combat, t, 0.16, 0.45, 'bandpass', 1600, 900, 0.8);
      if (b16 % 2 === 1) this.burst(L.base, t, 0.04, b16 % 4 === 2 ? 0.2 : 0.11, 'highpass', 8000);
      if (b16 % 4 === 0 && bar % 2 === 0) this.kick(L.base, t, 0.35);
      if (b16 % 2 === 0) this.burst(L.base, t, 0.05, 0.05, 'highpass', 9000);
    } else if (b16 % 4 === 0) this.burst(L.base, t, 0.12, 0.1, 'bandpass', 3000, 2000, 0.5);
    const root = def.root + chord[0];
    if (def.bass === 'disco' && b16 % 2 === 0) this.bassNote(L.base, midi(root + (b16 % 4 === 2 ? 12 : 0) - 12), t, spb * 1.8, 0.3);
    if (def.bass === 'pulse' && b16 % 2 === 0) this.bassNote(L.base, midi(root - 12), t, spb * 1.6, 0.28);
    if (def.bass === 'gallop' && b16 % 4 !== 1) this.bassNote(L.base, midi(root - 12), t, spb * 0.9, 0.3);
    if (def.bass === 'walk' && b16 % 4 === 0) this.bassNote(L.base, midi(root - 12 + [0, 3, 7, 10][(b16 / 4) % 4]), t, spb * 3.5, 0.25);
    if (b16 === 0) {
      for (const n of chord) {
        const f = midi(def.root + 12 + n);
        if (def.organ) { this.tone(L.base, 'sine', f, f, t, spb * 15, 0.05, 0.05); this.tone(L.base, 'square', f * 2, f * 2, t, spb * 15, 0.012, 0.05); }
        else { this.tone(L.base, 'sawtooth', f, f, t, spb * 15, 0.022, 0.25, -8); this.tone(L.base, 'sawtooth', f, f, t, spb * 15, 0.022, 0.25, 8); }
        if (def.choir) this.voice(L.combat, t, spb * 15, f, f, 0.05, 800);
      }
    }
    if ((b16 === 6 || b16 === 14) && !def.organ) for (const n of chord) this.tone(L.combat, 'square', midi(def.root + 12 + n), midi(def.root + 12 + n), t, spb * 0.8, 0.03);
    if (def.guitar && b16 % 2 === 0) { const f = midi(root - 12); this.tone(L.boss, 'sawtooth', f, f, t, spb * 0.9, 0.06); this.tone(L.boss, 'sawtooth', f * 1.5, f * 1.5, t, spb * 0.9, 0.04); }
    if (b16 % 2 === 1) { const n = chord[(b16 >> 1) % chord.length]; const f = midi(def.root + 24 + n); this.tone(L.combat, 'square', f, f, t, spb * 0.7, 0.022); }
    if (s % 2 === 0) {
      const d = def.lead[(s / 2) % def.lead.length];
      if (d !== R) { const f = midi(def.root + 12 + deg(d)); this.tone(L.base, def.organ ? 'triangle' : 'square', f, f, t, spb * 1.8, 0.04, 0.01); if (def.bass !== 'walk') this.tone(L.boss, 'sawtooth', f, f, t, spb * 1.8, 0.03); }
    }
    if (this.pendingStinger && s % 2 === 0) {
      const k = this.pendingStinger; this.pendingStinger = null;
      const base = def.root + 24 + chord[0];
      const notes = k === 'chime' ? [0, 4, 7, 12] : k === 'save' ? [7, 12, 16] : [12, 7];
      notes.forEach((n, i) => this.bell(L.base, t + i * spb, midi(base + n), 0.7, 0.06));
    }
  }

  private kick(dest: AudioNode, t: number, vol: number) { this.tone(dest, 'sine', 150, 42, t, 0.24, vol); }
  private bassNote(dest: AudioNode, f: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(220, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
}
