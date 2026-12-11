// Full-screen comic cards: title, chapter splash/loader, game over.
import { PALETTE as C } from '../config';
import type { Img } from '../core/assets';
import type { NRect } from '../config';
import { comicBox, halftone } from './hud';

type G = CanvasRenderingContext2D;
const FONT = '"Bangers", Impact, "Arial Black", sans-serif';

/** Fit a 16:9 image inside the screen; returns drawn rect. */
export function contain(w: number, h: number, iw: number, ih: number) {
  const s = Math.min(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
}


export function drawTitle(g: G, w: number, h: number, t: number, img?: Img) {
  if (img) {
    g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
    const r = contain(w, h, img.width, img.height);
    g.drawImage(img as CanvasImageSource, r.x, r.y, r.w, r.h);
    return;
  }
  // the painted title is still downloading: plain ink (the menu sits on top), no stand-in drawing
  void t;
  g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
}

/** Chapter splash + loader. The fill follows real readiness (art, music, fonts). */
export function drawCard(g: G, w: number, h: number, t: number, o: { chapter: string; title: string; sub: string; progress: number; ready: boolean; boss: string; img?: Img; track?: NRect | null; note?: string }) {
  let track: { x: number; y: number; w: number; h: number };
  if (o.img) {
    g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
    const r = contain(w, h, o.img.width, o.img.height);
    g.drawImage(o.img as CanvasImageSource, r.x, r.y, r.w, r.h);
    track = o.track ? { x: r.x + o.track.x * r.w, y: r.y + o.track.y * r.h, w: o.track.w * r.w, h: o.track.h * r.h } : { x: r.x + r.w * 0.06, y: r.y + r.h * 0.9, w: r.w * 0.3, h: r.h * 0.025 };
    if (!o.track) comicBox(g, track.x - 4, track.y - 4, track.w + 8, track.h + 8, C.ink, 3);
  } else {
    // the painted loader is still downloading: plain ink and type only (no stand-in drawings)
    g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
    const px = w * 0.06, py = h * 0.16, pw = w * 0.56, ph = h * 0.5;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = `${Math.round(h * 0.05)}px ${FONT}`; g.fillStyle = C.gold; g.fillText(o.chapter, px + 24, py + h * 0.09);
    const fs = Math.min(h * 0.15, (pw - 48) / (o.title.length * 0.5));
    g.font = `${Math.round(fs)}px ${FONT}`; g.lineWidth = fs * 0.12; g.strokeStyle = C.ink;
    g.strokeText(o.title, px + 24, py + h * 0.09 + fs * 1.0); g.fillStyle = C.white; g.fillText(o.title, px + 24, py + h * 0.09 + fs * 1.0);
    g.font = `${Math.round(h * 0.04)}px ${FONT}`; g.fillStyle = C.cyan; g.fillText(o.sub, px + 24, py + ph - h * 0.1);
    if (o.note) { g.font = `${Math.round(h * 0.028)}px ${FONT}`; g.fillStyle = C.pink; g.fillText(o.note, px + 24, py + ph - h * 0.045); }
    track = { x: px, y: py + ph + h * 0.06, w: pw, h: h * 0.035 };
    g.font = `${Math.round(h * 0.035)}px ${FONT}`; g.fillStyle = C.white; g.fillText('LOADING', track.x, track.y - 8);
    comicBox(g, track.x, track.y, track.w, track.h, '#0d0818', 4);
  }
  g.fillStyle = C.red; g.fillRect(track.x + 2, track.y + 2, Math.max(0, (track.w - 4) * Math.min(1, o.progress)), track.h - 4);
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(track.x + 2, track.y + 2, Math.max(0, (track.w - 4) * Math.min(1, o.progress)), (track.h - 4) * 0.35);
  if (o.ready && Math.floor(t * 2.5) % 2 === 0) {
    g.font = `${Math.round(h * 0.055)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = C.ink; g.strokeText('CLICK OR TAP TO START', w / 2, h * 0.9);
    g.fillStyle = C.gold; g.fillText('CLICK OR TAP TO START', w / 2, h * 0.9);
  }
}

/** A full-screen painted card, cropped to fill (cover), fading in over the game. */
export function drawCover(g: G, w: number, h: number, img: Img, alpha = 1) {
  const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
  g.save(); g.globalAlpha = alpha;
  g.drawImage(img as CanvasImageSource, (w - iw) / 2, (h - ih) / 2, iw, ih);
  g.restore();
}

export function drawDown(g: G, w: number, h: number, t: number, checkpoint: boolean, img?: Img) {
  if (img) {
    // the painted SANTA DOWN card (title baked in); retry prompt along the bottom
    g.fillStyle = 'rgba(40,0,10,0.45)'; g.fillRect(0, 0, w, h);
    drawCover(g, w, h, img, Math.min(1, t * 2.5));
    const grad = g.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, 'rgba(13,8,24,0)'); grad.addColorStop(1, 'rgba(13,8,24,0.85)');
    g.fillStyle = grad; g.fillRect(0, h * 0.72, w, h * 0.28);
    if (t > 0.5 && Math.floor(t * 2.5) % 2 === 0) {
      g.font = `${Math.round(h * 0.05)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = C.ink;
      const msg = checkpoint ? 'TAP OR PRESS R: RETRY FROM THE BOSS' : 'TAP OR PRESS R TO RETRY';
      g.strokeText(msg, w / 2, h * 0.92); g.fillStyle = C.gold; g.fillText(msg, w / 2, h * 0.92);
    }
    return;
  }
  g.fillStyle = 'rgba(40,0,10,0.55)'; g.fillRect(0, 0, w, h);
  halftone(g, 0, 0, w, h, 'rgba(212,0,36,0.25)', 12);
  g.save(); g.translate(w / 2, h * 0.36); g.rotate(-0.08);
  const fs = Math.min(h * 0.2, w * 0.14);
  g.font = `${Math.round(fs)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = fs * 0.14; g.strokeStyle = C.ink; g.strokeText('SANTA DOWN', 0, 0);
  g.fillStyle = C.red; g.fillText('SANTA DOWN', 0, 0);
  g.restore();
  if (Math.floor(t * 2.5) % 2 === 0) {
    g.font = `${Math.round(h * 0.05)}px ${FONT}`; g.textAlign = 'center';
    g.lineWidth = 7; g.strokeStyle = C.ink;
    const msg = checkpoint ? 'TAP OR PRESS R: RETRY FROM THE BOSS' : 'TAP OR PRESS R TO RETRY';
    g.strokeText(msg, w / 2, h * 0.56); g.fillStyle = C.gold; g.fillText(msg, w / 2, h * 0.56);
  }
}

/** Freeze-frame boss intro on the supplied card art; name + tag set in the card's empty band. */
export function drawBossCard(g: G, w: number, h: number, t: number, img: Img, band: NRect, name: string, tag: string) {
  g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
  const r = contain(w, h, img.width, img.height);
  const zoom = 1 + Math.min(0.04, t * 0.02);
  g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(zoom, zoom);
  g.drawImage(img as CanvasImageSource, -r.w / 2, -r.h / 2, r.w, r.h);
  g.restore();
  if (t < 0.12) { g.fillStyle = `rgba(255,255,255,${0.8 - t * 6})`; g.fillRect(0, 0, w, h); }
  const bx = r.x + band.x * r.w, by = r.y + band.y * r.h, bw = band.w * r.w, bh = band.h * r.h;
  const k = Math.min(1, Math.max(0, (t - 0.15) / 0.22));
  const slide = (1 - k) * -bw * 0.6;
  g.save(); g.translate(slide, 0); g.globalAlpha = k;
  let fs = bh * 0.52;
  g.font = `${Math.round(fs)}px ${FONT}`;
  const tw = g.measureText(name).width;
  if (tw > bw * 0.94) { fs *= (bw * 0.94) / tw; g.font = `${Math.round(fs)}px ${FONT}`; }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.lineWidth = fs * 0.13; g.strokeStyle = C.ink; g.lineJoin = 'round';
  g.strokeText(name, bx, by + bh * 0.6); g.fillStyle = C.white; g.fillText(name, bx, by + bh * 0.6);
  const ts = Math.min(fs * 0.36, bh * 0.2);
  g.font = `${Math.round(ts)}px ${FONT}`;
  g.lineWidth = ts * 0.18; g.strokeText(tag, bx + 4, by + bh * 0.6 + ts * 1.3);
  g.fillStyle = C.gold; g.fillText(tag, bx + 4, by + bh * 0.6 + ts * 1.3);
  g.restore();
}
