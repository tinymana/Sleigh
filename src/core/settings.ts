export interface Settings {
  volume: number; // 0..1
  music: number; // 0..1
  shake: number; // 0..1
  reducedGore: boolean;
  /** Menu art: the candy-apple red kit (default) or the midnight purple one. */
  skin?: 'purple' | 'red' | 'green';
}

const KEY = 'sleigh.settings.v1';
const BEST = 'sleigh.best.v1';

export interface BestTimes { ch1?: number; ch2?: number; club?: number; mall?: number; ch4?: number; fullClear?: number }

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const k = '__sleigh_probe';
    s.setItem(k, '1'); s.removeItem(k);
    return s;
  } catch { return null; }
}

export function loadSettings(): Settings {
  const d: Settings = { volume: 0.8, music: 0.6, shake: 0.8, reducedGore: false, skin: 'red' };
  const s = storage();
  if (!s) return d;
  try { return { ...d, ...JSON.parse(s.getItem(KEY) || '{}') }; } catch { return d; }
}

export function saveSettings(v: Settings) {
  storage()?.setItem(KEY, JSON.stringify(v));
}

export function loadBest(): BestTimes {
  const s = storage();
  if (!s) return {};
  try { return JSON.parse(s.getItem(BEST) || '{}'); } catch { return {}; }
}

/** Returns true if this time is a new record for that category. */
export function recordBest(kind: keyof BestTimes, seconds: number): boolean {
  const s = storage();
  if (!s) return false;
  const b = loadBest();
  if (b[kind] !== undefined && b[kind]! <= seconds) return false;
  b[kind] = seconds;
  s.setItem(BEST, JSON.stringify(b));
  return true;
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

// ---------------------------------------------------------------- arcade high scores (this device)
const SCORES = 'sleigh.scores.v1';
export type Board = 'ch1' | 'ch2' | 'club' | 'mall' | 'ch4' | 'run';
export interface ScoreRow { name: string; score: number; rank: string; date: number }
export const BOARD_SIZE = 10;

function allScores(): Partial<Record<Board, ScoreRow[]>> {
  const s = storage();
  if (!s) return {};
  try { return JSON.parse(s.getItem(SCORES) || '{}'); } catch { return {}; }
}

export function loadScores(b: Board): ScoreRow[] { return (allScores()[b] ?? []).slice(0, BOARD_SIZE); }

/** Would this score make the top ten? */
export function qualifies(b: Board, score: number): boolean {
  const rows = loadScores(b);
  return score > 0 && (rows.length < BOARD_SIZE || score > rows[rows.length - 1].score);
}

/** Adds a row and returns its place (0-based), or -1 if it didn't make the board or can't be saved. */
export function addScore(b: Board, row: ScoreRow): number {
  const s = storage();
  if (!s) return -1;
  const all = allScores();
  const rows = [...(all[b] ?? []), row].sort((x, y) => y.score - x.score || x.date - y.date).slice(0, BOARD_SIZE);
  all[b] = rows;
  s.setItem(SCORES, JSON.stringify(all));
  return rows.indexOf(row);
}

/** Three arcade initials: letters and digits only, upper case. */
export function cleanInitials(v: string): string {
  return (v.toUpperCase().replace(/[^A-Z0-9]/g, '') + '___').slice(0, 3).replace(/_+$/, '') || 'SAN';
}
