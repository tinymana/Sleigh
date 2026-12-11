export interface Settings {
  volume: number; // 0..1
  music: number; // 0..1
  shake: number; // 0..1
  reducedGore: boolean;
}

const KEY = 'sleigh.settings.v1';
const BEST = 'sleigh.best.v1';

export interface BestTimes { ch1?: number; ch4?: number; fullClear?: number }

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const k = '__sleigh_probe';
    s.setItem(k, '1'); s.removeItem(k);
    return s;
  } catch { return null; }
}

export function loadSettings(): Settings {
  const d: Settings = { volume: 0.8, music: 0.6, shake: 0.8, reducedGore: false };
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
