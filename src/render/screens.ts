// Full-screen comic cards: title, chapter splash/loader, game over.
import { PALETTE as C } from '../config';
import type { Img } from '../core/assets';
import type { NRect } from '../config';
import * as I from './ink';
import { comicBox, halftone } from './hud';

type G = CanvasRenderingContext2D;
const FONT = '"Bangers", Impact, "Arial Black", sans-serif';

/** Fit a 16:9 image inside the screen; returns drawn rect. */
export function contain(w: number, h: number, iw: number, ih: number) {
  const s = Math.min(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
}

function nightBackdrop(g: G, w: number, h: number, t: number) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0c0624'); gr.addColorStop(0.55, '#3a1460'); gr.addColorStop(1, '#14081e');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#cfc4ff';
  for (let i = 0; i < 90; i++) g.fillRect((i * 137.5) % w, ((i * 71) % 100) / 100 * h * 0.5, 2, 2);
  const mx = w * 0.74, my = h * 0.26, mr = h * 0.2;
  g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fillStyle = '#f4ecff'; g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
  g.beginPath(); g.arc(mx + mr * 0.3, my + mr * 0.1, mr * 0.9, -1.2, 1.6); g.fillStyle = '#d8c8f8'; g.fill();
  // hills + sign
  const hy = h * 0.66;
  g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 20) g.lineTo(x, hy - h * (0.05 + 0.04 * Math.sin(x * 0.006) + 0.025 * Math.sin(x * 0.019)));
  g.lineTo(w, h); g.closePath(); g.fillStyle = '#1e0e3a'; g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke();
  g.font = `${Math.round(h * 0.045)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
  const sx = w / h > 1.8 ? w * 0.3 : w * 0.62;
  g.lineWidth = 5; g.strokeStyle = C.ink; g.strokeText('HOLLYWEIRD', sx, hy - h * 0.085); g.fillStyle = '#f4ecff'; g.fillText('HOLLYWEIRD', sx, hy - h * 0.085);
  // skyline
  g.fillStyle = '#100828';
  for (let i = 0; i < 24; i++) { const bw = w / 24, bh = h * (0.08 + ((i * 37) % 10) / 70); g.fillRect(i * bw, h * 0.8 - bh, bw - 2, bh + h * 0.2); }
  for (let i = 0; i < 60; i++) { g.fillStyle = [C.pink, C.cyan, C.gold, '#ffd27a'][i % 4]; g.fillRect((i * 97) % w, h * 0.72 + ((i * 53) % 60) / 60 * h * 0.08, 4, 4); }
  // palms
  for (const [x, sc] of [[w * 0.06, 1], [w * 0.94, 0.9], [w * 0.2, 0.7]] as const) { g.save(); g.translate(x, h); I.palm(g, h * 0.11 * sc, 3 + x, t); g.restore(); }
  halftone(g, 0, h * 0.82, w, h * 0.18, 'rgba(255,46,154,0.15)', 10);
}

export function drawTitle(g: G, w: number, h: number, t: number, img?: Img) {
  if (img) {
    g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
    const r = contain(w, h, img.width, img.height);
    g.drawImage(img as CanvasImageSource, r.x, r.y, r.w, r.h);
    return;
  }
  nightBackdrop(g, w, h, t);
  // zombie horde silhouettes + Santa
  for (let i = 0; i < 7; i++) {
    g.save(); g.translate(w * (0.08 + i * 0.13), h * 0.98); g.globalAlpha = 0.9;
    I.person(g, h * 0.12, { look: i % 5, id: i, walk: t + i, attack: i % 3 === 0 });
    g.restore();
  }
  if (w / h <= 1.8) { g.save(); g.translate(w * 0.8, h * 1.06); I.person(g, h * 0.3, { look: 3, id: 2, walk: 0, alive: true }); g.restore(); }
  // logo (shifted right on wide phones so the menu never covers it)
  const fs = Math.min(h * 0.3, w * 0.2);
  const lx = w / h > 1.8 ? w * 0.6 : w * 0.36;
  g.save(); g.translate(lx, h * 0.33); g.rotate(-0.06);
  g.font = `${Math.round(fs)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = fs * 0.14; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.strokeText('SLEIGH', 0, 0);
  const lg = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45);
  lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.2, '#e8e4ff'); lg.addColorStop(0.21, C.red); lg.addColorStop(1, '#8a0018');
  g.fillStyle = lg; g.fillText('SLEIGH', 0, 0);
  // lights across the logo
  const lw = g.measureText('SLEIGH').width;
  g.strokeStyle = '#1f6a3a'; g.lineWidth = 4; g.beginPath();
  for (let i = 0; i <= 20; i++) { const x = -lw / 2 + (i / 20) * lw, y = fs * 0.05 + Math.sin(i * 0.9) * fs * 0.05; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  for (let i = 0; i <= 20; i += 2) { const x = -lw / 2 + (i / 20) * lw, y = fs * 0.05 + Math.sin(i * 0.9) * fs * 0.05; const on = Math.floor(t * 3 + i) % 4 !== 0; g.fillStyle = on ? [C.red, C.gold, C.green, C.cyan, C.pink][(i / 2) % 5] : '#333'; g.beginPath(); g.ellipse(x, y + 10, 7, 10, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); }
  g.restore();
  g.font = `${Math.round(fs * 0.24)}px ${FONT}`; g.textAlign = 'center';
  g.lineWidth = 6; g.strokeStyle = C.ink; g.strokeText('WEST HOLLYWEIRD', lx, h * 0.52); g.fillStyle = C.pink; g.fillText('WEST HOLLYWEIRD', lx, h * 0.52);
  g.font = `${Math.round(fs * 0.12)}px ${FONT}`;
  g.strokeText('ONE NIGHT. EVERY CHIMNEY. EVEN THE ONES WITH ZOMBIES.', lx, h * 0.59); g.fillStyle = C.gold; g.fillText('ONE NIGHT. EVERY CHIMNEY. EVEN THE ONES WITH ZOMBIES.', lx, h * 0.59);
}

/** Chapter splash + loader. The fill follows real readiness (art, music, fonts). */
export function drawCard(g: G, w: number, h: number, t: number, o: { chapter: string; title: string; sub: string; progress: number; ready: boolean; boss: 'rudolph' | 'jesus'; img?: Img; track?: NRect | null; note?: string }) {
  let track: { x: number; y: number; w: number; h: number };
  if (o.img) {
    g.fillStyle = C.ink; g.fillRect(0, 0, w, h);
    const r = contain(w, h, o.img.width, o.img.height);
    g.drawImage(o.img as CanvasImageSource, r.x, r.y, r.w, r.h);
    track = o.track ? { x: r.x + o.track.x * r.w, y: r.y + o.track.y * r.h, w: o.track.w * r.w, h: o.track.h * r.h } : { x: r.x + r.w * 0.06, y: r.y + r.h * 0.9, w: r.w * 0.3, h: r.h * 0.025 };
    if (!o.track) comicBox(g, track.x - 4, track.y - 4, track.w + 8, track.h + 8, C.ink, 3);
  } else {
    nightBackdrop(g, w, h, t);
    g.fillStyle = 'rgba(13,8,24,0.55)'; g.fillRect(0, 0, w, h);
    // boss silhouette looming
    g.save(); g.translate(w * 0.72, h * 1.02); g.globalAlpha = 0.85;
    if (o.boss === 'rudolph') I.rudolph(g, h * 0.26, { walk: t, state: 'stalk', flash: false, t, phase: 1 });
    else I.jesus(g, h * 0.22, { walk: t, state: 'bellWindup', flash: false });
    g.restore();
    const px = w * 0.06, py = h * 0.16, pw = w * 0.56, ph = h * 0.5;
    comicBox(g, px, py, pw, ph, '#1a0f33', 6);
    halftone(g, px, py, pw, ph, 'rgba(255,46,154,0.14)', 9);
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

export function drawDown(g: G, w: number, h: number, t: number, checkpoint: boolean) {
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
