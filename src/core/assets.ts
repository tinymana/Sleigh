// Image loading with real byte progress, missing-file detection and a runtime
// loading-track detector for loader art that ships without a measured rect.
import { assetUrl, LOADERS, LoaderKey, NRect } from '../config';

export type Img = HTMLImageElement | ImageBitmap;

interface Entry {
  status: 'idle' | 'loading' | 'ok' | 'missing';
  progress: number; // 0..1
  img?: Img;
  promise?: Promise<Img | null>;
}

export class Assets {
  private entries = new Map<string, Entry>();
  private detected = new Map<string, NRect | null>();

  get(file: string): Img | undefined { return this.entries.get(file)?.img; }
  status(file: string) { return this.entries.get(file)?.status ?? 'idle'; }
  progress(file: string) {
    const e = this.entries.get(file);
    if (!e) return 0;
    return e.status === 'ok' || e.status === 'missing' ? 1 : e.progress;
  }

  load(file: string): Promise<Img | null> {
    let e = this.entries.get(file);
    if (e?.promise) return e.promise;
    e = { status: 'loading', progress: 0 };
    this.entries.set(file, e);
    const entry = e;
    entry.promise = (async () => {
      try {
        const res = await fetch(assetUrl(file));
        const type = res.headers.get('content-type') || '';
        // Dev servers answer unknown paths with index.html: treat as missing.
        if (!res.ok || !type.startsWith('image/')) throw new Error('missing');
        const total = Number(res.headers.get('content-length')) || 0;
        let blob: Blob;
        if (res.body && total > 0) {
          const reader = res.body.getReader();
          const chunks: BlobPart[] = [];
          let got = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value as unknown as BlobPart);
            got += value.length;
            entry.progress = Math.min(0.97, got / total);
          }
          blob = new Blob(chunks, { type });
        } else {
          blob = await res.blob();
        }
        const img = await decode(blob);
        entry.img = img; entry.status = 'ok'; entry.progress = 1;
        return img;
      } catch {
        entry.status = 'missing'; entry.progress = 1;
        return null;
      }
    })();
    return entry.promise;
  }

  /** Normalized inner track rect for a loader image (measured, else detected). */
  trackFor(key: LoaderKey): NRect | null {
    const art = LOADERS[key];
    if (art.track) return art.track;
    if (this.detected.has(key)) return this.detected.get(key)!;
    const img = this.get(art.file);
    if (!img) return null;
    const r = detectTrack(img);
    this.detected.set(key, r);
    if (r) console.info(`[sleigh] detected loading track for ${art.file}:`, r, '— paste into config.ts LOADERS to pin it.');
    return r;
  }
}

async function decode(blob: Blob): Promise<Img> {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(blob); } catch { /* fall through */ }
  }
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = URL.createObjectURL(blob);
  });
}

/**
 * Finds the empty progress track baked into loader art: the widest thin,
 * bright, roughly horizontal outlined box in the bottom-left of the image.
 */
export function detectTrack(img: Img): NRect | null {
  try {
    const W = 418, H = 235; // quarter-ish resolution keeps it fast
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img as CanvasImageSource, 0, 0, W, H);
    const data = g.getImageData(0, 0, W, H).data;
    const bright = (x: number, y: number) => {
      const i = (y * W + x) * 4;
      const r = data[i], gg = data[i + 1], b = data[i + 2];
      const orange = r > 180 && gg > 100 && b < 90;
      const white = r > 200 && gg > 200 && b > 200;
      return orange || white;
    };
    let best: { x: number; y: number; w: number } | null = null;
    for (let y = Math.floor(H * 0.75); y < H - 1; y++) {
      let run = 0, start = 0;
      for (let x = 0; x < W * 0.6; x++) {
        if (bright(x, y)) { if (run === 0) start = x; run++; }
        else {
          if (run > W * 0.12 && (!best || run > best.w)) best = { x: start, y, w: run };
          run = 0;
        }
      }
    }
    if (!best) return null;
    // find the bottom edge of the box below the top edge
    let bottom = best.y + 2;
    for (let y = best.y + 2; y < Math.min(H, best.y + 20); y++) {
      let cnt = 0;
      for (let x = best.x; x < best.x + best.w; x++) if (bright(x, y)) cnt++;
      if (cnt > best.w * 0.8) { bottom = y; }
    }
    const inset = 1;
    return { x: (best.x + inset) / W, y: (best.y + inset + 0.5) / H, w: (best.w - inset * 2) / W, h: Math.max(1, bottom - best.y - inset * 2) / H };
  } catch {
    return null;
  }
}
