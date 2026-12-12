// Draws the Sim in colorful-noir ink: projected walls/ground polygons for the
// sets, depth-sorted inked billboards for everyone in them, additive neon glow.
import { Sim } from '../game/sim';
import { View, Cam, NEAR, toCam } from '../game/proj';
import { CHURCH, LOT } from '../game/chapters';
import { PALETTE as C, TUNING, zcharFor, isBossLook, bossChar, SURVIVOR_ART } from '../config';
import { BRAWLERS, PROJ_ART, isBrawler } from '../game/bosses';
import { Sprites, drawSprite, drawPart, drawCollapse, walkPose } from './sprites';
import type { Img } from '../core/assets';
import type { PlateDef } from '../game/chapters';
import { TipRenderer } from './tip';
import * as I from './ink';

type V3 = [number, number, number];
interface Item { rz: number; fn: () => void }

const NEON = [C.pink, C.cyan, C.gold, '#a86bff', '#7dff4a'];

interface Building { side: -1 | 1; z0: number; z1: number; h: number; wall: string; shop: string; sign?: string; signColor?: string }

const BLVD_BUILDINGS: Building[] = [
  { side: -1, z0: 4, z1: 12, h: 4.6, wall: '#3a2a5e', shop: C.pink, sign: 'GLITTER BOX', signColor: C.pink },
  { side: -1, z0: 12.5, z1: 21, h: 6.2, wall: '#2a3a5e', shop: C.gold, sign: 'MANGER BAR', signColor: C.gold },
  { side: -1, z0: 21.5, z1: 30, h: 4.2, wall: '#4a2a4a', shop: C.cyan, sign: 'WIG WAM', signColor: C.cyan },
  { side: -1, z0: 30.5, z1: 44, h: 7, wall: '#2e2550', shop: '#a86bff', sign: 'HOT BUNS BAKERY', signColor: '#ff8a1a' },
  { side: 1, z0: 3, z1: 11, h: 5.2, wall: '#2a2a58', shop: C.cyan, sign: 'JINGLE BALLS KARAOKE', signColor: C.cyan },
  { side: 1, z0: 11.5, z1: 19, h: 4, wall: '#45284e', shop: C.gold, sign: "SANTA'S LAP LOUNGE", signColor: C.red },
  { side: 1, z0: 19.5, z1: 31, h: 6.5, wall: '#24365a', shop: C.pink, sign: 'LOAFERS & LATTES', signColor: C.pink },
  { side: 1, z0: 31.5, z1: 44, h: 5, wall: '#3a2a5e', shop: C.gold, sign: 'TINSELTOWN TATTOO', signColor: '#7dff4a' },
];

export class View3D {
  g!: CanvasRenderingContext2D;
  v!: View;
  cam!: Cam;
  t = 0;
  private items: Item[] = [];
  private lights: { x: number; y: number; z: number; r: number; color: string; a: number }[] = [];
  private glows = new Map<string, HTMLCanvasElement>();
  private grain: HTMLCanvasElement;
  private halftone: HTMLCanvasElement;
  private specks: { x: number; z: number }[] = [];
  private flakes: { x: number; y: number; s: number; d: number }[] = [];
  reduced = false;
  /** Painted sprites (set by the app once its asset loader exists). Ink drawings are the fallback. */
  sprites: Sprites | null = null;
  /** Loaded art by file name (painted plates). */
  art: (file: string) => Img | undefined = () => undefined;

  constructor() {
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 500; i++) this.specks.push({ x: (r() - 0.5) * 30, z: r() * 70 });
    for (let i = 0; i < 160; i++) this.flakes.push({ x: r(), y: r(), s: 0.3 + r() * 0.9, d: r() * 6 });
    this.grain = document.createElement('canvas'); this.grain.width = this.grain.height = 160;
    const gg = this.grain.getContext('2d')!;
    const id = gg.createImageData(160, 160);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.floor(r() * 255); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 22; }
    gg.putImageData(id, 0, 0);
    this.halftone = document.createElement('canvas'); this.halftone.width = this.halftone.height = 8;
    const hg = this.halftone.getContext('2d')!;
    hg.fillStyle = 'rgba(13,8,24,0.55)'; hg.beginPath(); hg.arc(4, 4, 1.6, 0, Math.PI * 2); hg.fill();
  }

  // ---------------------------------------------------------------- projection helpers
  private pc(x: number, y: number, z: number): V3 { const c = toCam(this.cam, x, z); return [c.rx, y, c.rz]; }
  private sx(c: V3) { return this.v.w / 2 + (c[0] * this.v.F) / c[2]; }
  private sy(c: V3) { return this.v.hy + ((this.cam.y - c[1]) * this.v.F) / c[2]; }

  poly(pts: V3[], fill: string | null, ink = true, alpha = 1) {
    const cs = pts.map((p) => this.pc(p[0], p[1], p[2]));
    const out: V3[] = [];
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i], b = cs[(i + 1) % cs.length];
      const ain = a[2] >= NEAR, bin = b[2] >= NEAR;
      if (ain) out.push(a);
      if (ain !== bin) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
    }
    if (out.length < 3) return;
    const g = this.g;
    g.beginPath();
    out.forEach((c, i) => { const x = this.sx(c), y = this.sy(c); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath();
    if (fill) { g.globalAlpha = alpha; g.fillStyle = fill; g.fill(); g.globalAlpha = 1; }
    if (ink) {
      const near = Math.min(...out.map((c) => c[2]));
      g.lineWidth = Math.max(1, Math.min(3.2, 14 / near)); g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke();
    }
  }

  ground(x0: number, z0: number, x1: number, z1: number, fill: string, ink = false, alpha = 1, y = 0) {
    this.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill, ink, alpha);
  }

  /** A rect on a vertical plane from (x0,z0) to (x1,z1): u in 0..1 along it, y0..y1 up. */
  wallRect(x0: number, z0: number, x1: number, z1: number, u0: number, u1: number, y0: number, y1: number, fill: string, ink = true) {
    const ax = x0 + (x1 - x0) * u0, az = z0 + (z1 - z0) * u0, bx = x0 + (x1 - x0) * u1, bz = z0 + (z1 - z0) * u1;
    this.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], fill, ink);
  }

  /** Queue an inked billboard painted by `fn(g, k)` with origin at its feet. */
  bb(x: number, z: number, y0: number, fn: (g: CanvasRenderingContext2D, k: number) => void, opts: { clipGround?: boolean; bias?: number } = {}) {
    const c = toCam(this.cam, x, z);
    if (c.rz < NEAR) return;
    this.items.push({
      rz: c.rz - (opts.bias ?? 0),
      fn: () => {
        const k = this.v.F / c.rz;
        const sx = this.v.w / 2 + c.rx * k, sy = this.v.hy + (this.cam.y - y0) * k;
        if (sx < -6 * k || sx > this.v.w + 6 * k) return;
        const g = this.g;
        g.save();
        if (opts.clipGround) { const gy = this.v.hy + this.cam.y * k; g.beginPath(); g.rect(0, 0, this.v.w, gy); g.clip(); }
        g.translate(sx, sy);
        fn(g, k);
        g.restore();
      },
    });
  }

  private glow(color: string): HTMLCanvasElement {
    let c = this.glows.get(color);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${color},0.85)`); gr.addColorStop(0.3, `rgba(${color},0.32)`); gr.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      this.glows.set(color, c);
    }
    return c;
  }
  light(x: number, y: number, z: number, r: number, color: string, a = 1) { this.lights.push({ x, y, z, r, color, a }); }
  private flushLights() {
    const g = this.g;
    g.globalCompositeOperation = 'lighter';
    for (const l of this.lights) {
      const c = toCam(this.cam, l.x, l.z);
      if (c.rz < NEAR) continue;
      const k = this.v.F / c.rz;
      const sx = this.v.w / 2 + c.rx * k, sy = this.v.hy + (this.cam.y - l.y) * k;
      const r = Math.max(3, l.r * k);
      g.globalAlpha = Math.min(1, l.a);
      g.drawImage(this.glow(l.color), sx - r, sy - r, r * 2, r * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    this.lights = [];
  }

  private stringLights(a: V3, b: V3, n: number, phase = 0, sag = 0) {
    const g = this.g;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag;
      const c = this.pc(a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t);
      if (c[2] < NEAR) continue;
      const on = (i + Math.floor(this.t * 3 + phase)) % 4 !== 0;
      const col = NEON[Math.abs(Math.floor(i + phase)) % NEON.length];
      const s = Math.min(6, Math.max(1.5, 0.09 * this.v.F / c[2]));
      g.fillStyle = on ? col : '#2a2a3a';
      g.beginPath(); g.arc(this.sx(c), this.sy(c), s, 0, Math.PI * 2); g.fill();
      if (on && i % 3 === 0) this.lights.push({ x: a[0] + (b[0] - a[0]) * t, y, z: a[2] + (b[2] - a[2]) * t, r: 0.45, color: hexRgb(col), a: 0.6 });
    }
  }

  // ---------------------------------------------------------------- sky
  private sky(hills = true) {
    const g = this.g, v = this.v;
    const gr = g.createLinearGradient(0, 0, 0, v.hy);
    gr.addColorStop(0, '#0c0624'); gr.addColorStop(0.6, '#2a1250'); gr.addColorStop(1, '#5a2270');
    g.fillStyle = gr; g.fillRect(0, 0, v.w, v.hy + 2);
    const off = -this.cam.yaw * v.F;
    // stars
    g.fillStyle = '#cfc4ff';
    for (let i = 0; i < 70; i++) { const x = (((i * 97.3) % 1) * 1 + i * 53) % v.w; const y = ((i * 31) % 100) / 100 * v.hy * 0.6; g.fillRect((x + off * 0.3 + v.w) % v.w, y, 1.5, 1.5); }
    // moon w/ ink
    const mx = v.w * 0.76 + off * 0.5, my = v.h * 0.13, mr = v.h * 0.075;
    g.globalCompositeOperation = 'lighter'; g.drawImage(this.glow('170,120,255'), mx - mr * 4, my - mr * 4, mr * 8, mr * 8); g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fillStyle = '#f4ecff'; g.fill(); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
    g.beginPath(); g.arc(mx + mr * 0.35, my + mr * 0.1, mr * 0.85, -1.2, 1.6); g.fillStyle = '#c8b8f0'; g.fill();
    // clouds: inked flat shapes
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 0.27 + 0.1) * v.w + off * 0.2 + this.t * 6 + v.w * 2) % (v.w * 1.3) - v.w * 0.15, cy = v.h * (0.12 + (i % 2) * 0.12);
      g.beginPath();
      for (let j = 0; j < 4; j++) g.ellipse(cx + j * v.h * 0.07, cy + Math.sin(j * 2) * v.h * 0.01, v.h * 0.07, v.h * 0.03, 0, 0, Math.PI * 2);
      g.fillStyle = '#3a1e6a'; g.fill();
    }
    if (hills) {
      // the hills + the sign
      const hy = v.hy;
      g.beginPath(); g.moveTo(-10, hy + 2);
      for (let x = -10; x <= v.w + 10; x += 20) g.lineTo(x, hy - v.h * (0.06 + 0.05 * Math.sin((x - off * 0.25) * 0.008) + 0.03 * Math.sin((x - off * 0.25) * 0.021)));
      g.lineTo(v.w + 10, hy + 2); g.closePath(); g.fillStyle = '#1e0e3a'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke();
      const sx = v.w * 0.32 + off * 0.25;
      g.font = `900 ${Math.round(v.h * 0.045)}px "Bangers", Impact, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.lineWidth = 3; g.strokeStyle = C.ink; g.strokeText('HOLLYWEIRD', sx, hy - v.h * 0.075);
      g.fillStyle = '#f4ecff'; g.fillText('HOLLYWEIRD', sx, hy - v.h * 0.075);
    }
    // base ground fill
    const gg = g.createLinearGradient(0, v.hy, 0, v.h);
    gg.addColorStop(0, '#2a1848'); gg.addColorStop(1, '#4a3a7a');
    g.fillStyle = gg; g.fillRect(0, v.hy, v.w, v.h - v.hy);
  }

  private snowSpecks(x0: number, x1: number, z0: number, z1: number) {
    const g = this.g;
    g.fillStyle = '#e8e4ff';
    for (const s of this.specks) {
      const x = x0 + ((s.x + 15) / 30) * (x1 - x0), z = z0 + (s.z / 70) * (z1 - z0);
      const c = this.pc(x, 0, z); if (c[2] < NEAR || c[2] > 35) continue;
      const r = Math.max(0.8, 0.04 * this.v.F / c[2]);
      g.fillRect(this.sx(c), this.sy(c), r, r * 0.5);
    }
  }

  // ---------------------------------------------------------------- main
  render(g: CanvasRenderingContext2D, sim: Sim, time: number) {
    this.g = g; this.v = sim.view; this.cam = sim.cam; this.t = time;
    this.reduced = sim.reducedGore;
    this.items = []; this.lights = [];
    g.save();
    if (this.cam.roll) { g.translate(this.v.w / 2, this.v.h / 2); g.rotate(this.cam.roll); g.translate(-this.v.w / 2, -this.v.h / 2); }
    switch (sim.scene) {
      case 'blvd': if (!this.plateBg(sim)) this.blvd(); break;
      case 'roof': if (!this.plateBg(sim)) this.roof(); break;
      case 'pool': if (!this.plateBg(sim)) this.pool(); break;
      case 'lot': if (this.plateBg(sim)) this.lotWarnings(sim); else this.lot(sim); break;
      case 'hill': if (!this.plateBg(sim)) this.hill(); break;
      case 'church': this.church(sim, this.plateBg(sim)); break;
      case 'gym': case 'club': case 'mall': this.plateBg(sim); break;
      case 'deck': case 'runway': case 'village': if (this.plateBg(sim)) this.lotWarnings(sim); break;
    }
    this.decals(sim);
    this.entities(sim);
    this.items.sort((a, b) => b.rz - a.rz);
    for (const it of this.items) it.fn();
    this.plateFg(sim);
    this.flushLights();
    this.snowfall();
    g.restore();
    this.post();
    this.lens(sim);
  }

  // ---------------------------------------------------------------- painted plates
  /**
   * Place a plate so its vanishing point sits on the horizon straight down the camera's view, at a scale
   * that covers the screen. zoom stands in for walking forward (see ShotDef.plate).
   */
  /** The painting for what's on screen: the shot's, or the boss arena's. */
  private plateFor(sim: Sim): PlateDef | undefined {
    return sim.scene === sim.chapter.arena ? sim.chapter.arenaPlate : sim.shot?.plate;
  }

  private drawPlate(p: PlateDef, img: Img, zoom: number, cover: boolean, alpha = 1, depth = p.match) {
    const g = this.g, v = this.v, cam = this.cam;
    const [pw, ph] = p.size, [vx0, vy0] = p.vp;
    const s = Math.max(v.h / ph, v.w / pw);
    const vx = v.w / 2 - v.F * Math.tan(cam.yaw) - cam.x * v.F / depth, vy = v.hy;
    let z = zoom;
    if (cover) {
      z = Math.max(z, vx / (vx0 * s), (v.w - vx) / ((pw - vx0) * s), vy / (vy0 * s), (v.h - vy) / ((ph - vy0) * s));
      if (cam.roll) z *= 1 + Math.abs(cam.roll) * 0.9;
    }
    g.save();
    g.globalAlpha = alpha;
    g.translate(vx, vy); g.scale(s * z, s * z);
    g.drawImage(img as CanvasImageSource, -vx0, -vy0);
    g.restore();
  }

  /** 2.5D painted levels (WebGL); null until first needed, stays off where WebGL isn't available */
  private tip: TipRenderer | null = null;
  /** Draw a plate in 2.5D if it has a TipDef and everything it needs is loaded. */
  private plateTip(p: PlateDef, mode: 'bg' | 'fg'): boolean {
    if (!p.tip) return false;
    const base = mode === 'bg' ? this.art(p.tip.clean ?? p.bg) : p.fg ? this.art(p.fg) : undefined;
    const c = p.tip.cut?.[0], cut = c ? this.art(c.file) : undefined;
    if (!base || (mode === 'bg' && c && !cut)) return false;
    this.tip ??= new TipRenderer();
    if (!this.tip.ok) return false;
    this.tip.draw(this.g, p, this.v, this.cam, mode, base, cut);
    return true;
  }

  private plateBg(sim: Sim): boolean {
    const p = this.plateFor(sim);
    if (p && this.plateTip(p, 'bg')) return true;
    const img = p && this.art(p.bg);
    if (!p || !img) return false;
    const dz = Math.max(0, this.cam.z - p.zRef);
    this.g.fillStyle = C.ink; this.g.fillRect(-this.v.w, -this.v.h, this.v.w * 3, this.v.h * 3);
    this.drawPlate(p, img, (p.match + dz) / p.match, true);
    return true;
  }

  /** The foreground frame is a few steps away: it rushes past and fades as Santa moves up the street. */
  private plateFg(sim: Sim) {
    const p = this.plateFor(sim);
    if (p?.tip && p.fg && this.tip?.ok && this.art(p.tip.clean ?? p.bg)) { this.plateTip(p, 'fg'); return; }
    const img = p?.fg && this.art(p.fg);
    if (!p || !img) return;
    const near = 4, dz = Math.max(0, this.cam.z - p.zRef);
    const zoom = near / Math.max(0.4, near - dz);
    const alpha = Math.max(0, Math.min(1, 1 - (zoom - 1) / 1.2));
    // a few steps away: slides further than the backdrop when Santa side-steps lanes
    if (alpha > 0) this.drawPlate(p, img, zoom, false, alpha, 8);
  }

  // ---------------------------------------------------------------- sets
  private building(b: Building) {
    const x = b.side * 9, back = b.side * 17;
    // near end cap (faces camera)
    this.poly([[back, 0, b.z0], [x, 0, b.z0], [x, b.h, b.z0], [back, b.h, b.z0]], shade(b.wall, -0.25));
    // street wall
    this.poly([[x, 0, b.z0], [x, 0, b.z1], [x, b.h, b.z1], [x, b.h, b.z0]], b.wall);
    // roof edge
    this.poly([[x, b.h, b.z0], [x, b.h, b.z1], [x + b.side * 0.4, b.h + 0.25, b.z1], [x + b.side * 0.4, b.h + 0.25, b.z0]], shade(b.wall, 0.2));
    const L = b.z1 - b.z0;
    // storefront glass + door
    for (let s = 0; s < L - 1; s += 3) {
      const u0 = (s + 0.4) / L, u1 = Math.min(1, (s + 2.6) / L);
      this.wallRect(x, b.z0, x, b.z1, u0, u1, 0.3, 2.3, b.shop);
      this.wallRect(x, b.z0, x, b.z1, u0 + 0.02, u0 + (u1 - u0) * 0.5, 0.3, 2.3, 'rgba(255,255,255,0.18)', false);
      this.light(x - b.side * 0.2, 1.3, b.z0 + s + 1.5, 1.6, hexRgb(b.shop), 0.45);
    }
    // awning
    this.poly([[x, 2.7, b.z0 + 0.2], [x, 2.7, b.z1 - 0.2], [x - b.side * 1.0, 2.35, b.z1 - 0.2], [x - b.side * 1.0, 2.35, b.z0 + 0.2]], shade(b.shop, -0.35));
    // upper windows
    for (let fl = 3.4; fl < b.h - 0.6; fl += 1.5) for (let s = 0.6; s < L - 0.8; s += 1.6) {
      const lit = ((Math.floor(fl * 7) + Math.floor(s * 3) + b.z0) % 3) !== 0;
      this.wallRect(x, b.z0, x, b.z1, s / L, (s + 0.9) / L, fl, fl + 0.9, lit ? '#ffd27a' : '#1a1030');
    }
    // eave lights
    this.stringLights([x - b.side * 0.05, b.h - 0.1, b.z0], [x - b.side * 0.05, b.h - 0.1, b.z1], Math.round(L * 2), b.z0, 0.15);
    // blade neon sign
    if (b.sign) {
      const zc = (b.z0 + b.z1) / 2, sx = b.side * 8.2;
      const col = b.signColor ?? C.pink;
      this.bb(sx, zc, 3.1, (g, k) => neonSign(g, k, b.sign!, col, this.t));
      this.light(sx, 3.6, zc, 2.6, hexRgb(col), 0.55);
    }
  }

  private blvd() {
    this.sky();
    const z0 = this.cam.z - 2;
    this.ground(-9, z0, 9, 70, '#5a4a82');
    this.ground(-6, z0, 6, 70, '#2a2044');
    for (let z = Math.floor(z0 / 4) * 4; z < 70; z += 4) { this.ground(-0.12, z, -0.02, z + 2, C.gold, false, 0.8); this.ground(0.02, z, 0.12, z + 2, C.gold, false, 0.8); }
    for (const s of [-1, 1]) this.ground(s * 6, z0, s * 6.2, 70, C.snow, false, 0.85);
    // rainbow crosswalk
    const rb = ['#ff2340', '#ff8a1a', '#ffd23a', '#3ddc84', '#2e8bff', '#8a4cff'];
    rb.forEach((c, i) => this.ground(-6 + i * 2, 15, -4 + i * 2, 17.4, c, true));
    this.snowSpecks(-9, 9, z0, z0 + 40);
    for (const b of [...BLVD_BUILDINGS].sort((a, c) => c.z0 - a.z0)) this.building(b);
    // far end: cross street + backdrop wall
    this.poly([[-20, 0, 46], [20, 0, 46], [20, 8, 46], [-20, 8, 46]], '#24183e');
    for (let i = 0; i < 10; i++) this.wallRect(-20, 46, 20, 46, i / 10 + 0.02, i / 10 + 0.06, 3 + (i % 3), 3.8 + (i % 3), i % 2 ? '#ffd27a' : C.cyan);
    this.bb(0, 45.5, 4.8, (g, k) => neonSign(g, k, 'MERRY XXXMAS', C.red, this.t, 1.4));
    this.light(0, 5.2, 45.5, 5, '255,35,64', 0.6);
    // props
    for (let z = 3; z < 44; z += 9) { this.bb(-7.4, z + 2, 0, (g, k) => I.palm(g, k, z, this.t)); this.bb(7.4, z + 6, 0, (g, k) => I.palm(g, k, z + 3, this.t)); }
    for (const [x, z] of [[-6.6, 9], [6.6, 18], [-6.6, 27], [6.6, 36]] as const) { this.bb(x, z, 0, (g, k) => I.lamp(g, k)); this.light(x + 0.7, 3.95, z, 3, '255,210,120', 0.8); }
    for (const [x, z, c] of [[5, 13, '#2e8bff'], [-5, 24, '#ff2e9a'], [5, 33, '#ffc83a']] as const) this.bb(x, z, 0, (g, k) => I.car(g, k, c));
    this.bb(4.8, 7.5, 0, (g, k) => I.sleighWreck(g, k, this.t));
    this.light(4.6, 1.5, 7.5, 2.5, '255,120,40', 0.7 + Math.sin(this.t * 14) * 0.2);
  }

  private roof() {
    this.sky();
    const g = this.g, v = this.v;
    g.fillStyle = '#160c2c'; g.fillRect(0, v.hy, v.w, v.h - v.hy);
    // city below: lit towers rising from beneath the roof line
    for (let i = 0; i < 14; i++) {
      const x = -36 + i * 5.5, h = 3 + ((i * 7) % 5), z = 34 + (i % 3) * 4;
      this.poly([[x, -8, z], [x + 4, -8, z], [x + 4, h - 6, z], [x, h - 6, z]], i % 2 ? '#24183e' : '#2e1e50');
      for (let w = 0; w < 4; w++) this.poly([[x + 0.5 + w * 0.9, h - 7.2, z - 0.01], [x + 1.0 + w * 0.9, h - 7.2, z - 0.01], [x + 1.0 + w * 0.9, h - 6.7, z - 0.01], [x + 0.5 + w * 0.9, h - 6.7, z - 0.01]], (i + w) % 3 ? '#ffd27a' : NEON[(i + w) % 5], false);
      if (i % 3 === 0) this.light(x + 2, h - 6, z, 4, hexRgb(NEON[i % 5]), 0.35);
    }
    // the roof
    this.ground(-5.5, this.cam.z - 2, 5.5, 26, '#3a2e52', true);
    for (let z = Math.floor(this.cam.z); z < 26; z += 2) this.ground(-5.5, z, 5.5, z + 0.06, '#2a2040');
    this.ground(-5.5, this.cam.z - 2, 5.5, 26, C.snow, false, 0.25);
    this.snowSpecks(-5.5, 5.5, this.cam.z - 2, 26);
    for (const s of [-1, 1]) {
      this.poly([[s * 5.5, 0, -2], [s * 5.5, 0, 26], [s * 5.5, 0.7, 26], [s * 5.5, 0.7, -2]], '#4a3a68');
      this.poly([[s * 5.5, 0.7, -2], [s * 5.5, 0.7, 26], [s * 5.8, 0.75, 26], [s * 5.8, 0.75, -2]], C.snow);
      this.stringLights([s * 5.45, 0.65, -1], [s * 5.45, 0.65, 25], 40, s > 0 ? 2 : 0, 0.05);
    }
    // AC units + water tower
    for (const [x, z] of [[-3.6, 6], [3.8, 17], [-3.2, 21]] as const) this.bb(x, z, 0, (g2, k) => { I.poly(g2, k, [-0.6, 0, 0.6, 0, 0.6, 0.9, -0.6, 0.9], '#7a7a9a'); I.ell(g2, k, 0, 0.45, 0.3, 0.3, '#4a4a6a'); I.ell(g2, k, 0, 0.92, 0.6, 0.08, C.snow, false); });
    this.bb(2.5, 24, 0, (g2, k) => { for (const x of [-0.8, 0.8]) I.line(g2, k, [x, 0, x * 0.8, 3], C.ink, 0.1); I.poly(g2, k, [-1.1, 3, 1.1, 3, 1.1, 5, -1.1, 5], '#6a4a30'); I.poly(g2, k, [-1.2, 5, 1.2, 5, 0, 6], '#3a2a1a'); I.ell(g2, k, 0, 5.1, 1.1, 0.12, C.snow, false); });
    this.bb(-1.8, 25, 0, (g2, k) => neonSign(g2, k, 'XMAS PARTY UPSTAIRS', C.pink, this.t, 0.9));
  }

  private pool() {
    this.sky();
    const z0 = this.cam.z - 2;
    this.ground(-8, z0, 8, 20, '#4a6a8a', true);
    for (let x = -8; x < 8; x += 1) this.ground(x, z0, x + 0.04, 20, '#3a5a7a');
    for (let z = 0; z < 20; z += 1) this.ground(-8, z, 8, z + 0.04, '#3a5a7a');
    this.ground(-3.4, 5.6, 3.4, 13.4, '#e8e4ff', true);
    this.ground(-3, 6, 3, 13, '#0a6a8a', true);
    for (let i = 0; i < 6; i++) { const z = 6.4 + ((this.t * 0.5 + i * 0.17) % 1) * 6.4; this.ground(-2.6 + (i % 3) * 1.8, z, -1.8 + (i % 3) * 1.8, z + 0.08, C.cyan, false, 0.7); }
    this.light(0, 0.1, 9.5, 5, '46,230,255', 0.45);
    // back wall of the courtyard
    this.poly([[-12, 0, 18], [12, 0, 18], [12, 4.5, 18], [-12, 4.5, 18]], '#3a2a5e');
    this.stringLights([-8, 4.2, 17.9], [8, 4.2, 17.9], 30, 1, 0.2);
    // pool house with its chimney
    this.poly([[3, 0, 10], [6.5, 0, 10], [6.5, 2.8, 10], [3, 2.8, 10]], '#c87a4a');
    this.poly([[3, 0, 10], [3, 0, 15], [3, 2.8, 15], [3, 2.8, 10]], '#a85a34');
    this.poly([[2.8, 2.8, 9.8], [6.7, 2.8, 9.8], [6.7, 3.1, 15], [2.8, 3.1, 15]], '#6a2a3a');
    this.wallRect(3, 10, 6.5, 10, 0.2, 0.55, 0, 2, C.gold);
    this.light(4.3, 1.2, 9.9, 1.8, '255,200,58', 0.5);
    // strings across the pool
    for (const z of [6, 10, 14]) this.stringLights([-7, 3.6, z], [7, 3.6, z], 24, z, 0.6);
    this.bb(-7, 15, 0, (g, k) => I.palm(g, k, 3, this.t)); this.bb(7.5, 5, 0, (g, k) => I.palm(g, k, 8, this.t));
    // floaties + loungers
    this.bb(-1.5, 11, 0, (g, k) => flamingo(g, k, this.t));
    this.bb(1.8, 8, 0, (g, k) => { I.ell(g, k, 0, 0.12, 0.5, 0.15, C.gold); I.ell(g, k, 0, 0.14, 0.25, 0.07, '#0a6a8a', false); });
    for (const z of [4, 7]) this.bb(-5.6, z, 0, (g, k) => { I.poly(g, k, [-0.8, 0.3, 0.8, 0.3, 0.8, 0.45, -0.8, 0.45], '#ffffff'); I.poly(g, k, [0.4, 0.45, 0.8, 0.45, 0.7, 1.0, 0.45, 0.95], '#ffffff'); for (const x of [-0.7, 0.7]) I.line(g, k, [x, 0, x, 0.3], C.ink, 0.05); });
  }

  private lot(sim: Sim) {
    this.sky();
    this.ground(-14, -2, 14, 30, '#2a2244', true);
    // lane lines (match the three dodge lanes)
    for (const x of [-4.5, -1.5, 1.5, 4.5]) this.ground(x - 0.06, -1, x + 0.06, 22, C.gold, false, 0.7);
    for (let z = 2; z < 22; z += 3) this.ground(-6, z, -4.5, z + 0.1, C.white, false, 0.5);
    this.snowSpecks(-14, 14, -2, 30);
    this.lotWarnings(sim);
    // backdrop: liquor store + chain fence
    this.lotSet();
  }

  /** Rudolph's telegraphs: the lane he'll charge down, and where ornaments will land. */
  private lotWarnings(sim: Sim) {
    const b = sim.boss;
    if (b && b.state === 'chargeWarn') {
      const x = TUNING.laneX[b.lane];
      const on = Math.floor(this.t * 12) % 2 === 0;
      this.ground(x - 1.4, 0.2, x + 1.4, b.z, on ? C.red : '#7a0018', true, 0.55);
    }
    // a brawler's special (death drop, bell): the lanes it will hit flash until it lands
    if (b && (b.state === 'specialWarn' || b.state === 'special') && b.danger?.length) {
      const on = b.state === 'special' || Math.floor(this.t * 12) % 2 === 0;
      for (const l of b.danger) { const x = TUNING.laneX[l]; this.ground(x - 1.4, 0.2, x + 1.4, b.z, on ? C.pink : '#5a0a3a', true, 0.5); }
    }
    for (const p of sim.projectiles) {
      const x = TUNING.laneX[p.lane];
      this.ground(x - 1.2, 0.3, x + 1.2, 2.4, C.gold, false, 0.25 + 0.2 * Math.sin(this.t * 20));
    }
  }

  private lotSet() {
    this.poly([[-16, 0, 27], [16, 0, 27], [16, 6, 27], [-16, 6, 27]], '#30224e');
    this.wallRect(-16, 27, 16, 27, 0.35, 0.65, 0.3, 2.6, C.gold);
    this.light(0, 1.5, 26.8, 5, '255,200,58', 0.5);
    this.bb(0, 26.6, 3.6, (g, k) => neonSign(g, k, 'LIQUOR & EGGNOG', C.cyan, this.t, 1.5));
    this.light(0, 4.1, 26.6, 5, '46,230,255', 0.5);
    this.poly([[-14, 0, 24], [14, 0, 24], [14, 2.4, 24], [-14, 2.4, 24]], null);
    const g = this.g;
    g.save(); g.globalAlpha = 0.5;
    for (let x = -14; x <= 14; x += 0.8) { this.poly([[x, 0, 24], [x + 0.05, 0, 24], [x + 0.85, 2.4, 24], [x + 0.8, 2.4, 24]], '#8a8aa8', false); this.poly([[x + 0.8, 0, 24], [x + 0.85, 0, 24], [x + 0.05, 2.4, 24], [x, 2.4, 24]], '#8a8aa8', false); }
    g.restore();
    this.bb(LOT.wreck.x, LOT.wreck.z + 1.5, 0, (g2, k) => I.sleighWreck(g2, k, this.t));
    this.light(LOT.wreck.x, 1.5, LOT.wreck.z + 1.5, 3, '255,120,40', 0.7 + Math.sin(this.t * 14) * 0.2);
    for (const [x, z] of [[-9, 8], [9, 12], [-9, 20]] as const) { this.bb(x, z, 0, (g2, k) => I.lamp(g2, k)); this.light(x + 0.7, 3.95, z, 3.4, '255,210,120', 0.8); }
    this.bb(-7, 16, 0, (g2, k) => I.car(g2, k, '#3a8a5a'));
    this.bb(7.5, 18, 0, (g2, k) => I.car(g2, k, '#8a3a5a'));
  }

  private hill() {
    this.sky(false);
    this.ground(-16, this.cam.z - 2, 16, 50, '#3a2e62');
    this.ground(-1.6, this.cam.z - 2, 1.6, 44, '#6a5a8a', true);
    this.snowSpecks(-16, 16, this.cam.z - 2, 50);
    // distant church
    this.poly([[-6, 0, 46], [6, 0, 46], [6, 5, 46], [-6, 5, 46]], '#4a4470');
    this.poly([[-6.5, 5, 46], [6.5, 5, 46], [0, 8, 46]], '#2a1a3a');
    this.poly([[-1.2, 5, 45.9], [1.2, 5, 45.9], [1.2, 10, 45.9], [-1.2, 10, 45.9]], '#4a4470');
    for (const x of [-3.6, 3.6]) this.poly([[x - 0.8, 1.5, 45.9], [x + 0.8, 1.5, 45.9], [x + 0.8, 4, 45.9], [x - 0.8, 4, 45.9]], NEON[(Math.floor(this.t * 2) + (x > 0 ? 1 : 0)) % 5]);
    this.light(0, 3, 45.8, 7, '255,200,120', 0.5);
    // rectory with chimney (gift target)
    this.poly([[4, 0, 18], [9, 0, 18], [9, 3.2, 18], [4, 3.2, 18]], '#5a4a6a');
    this.poly([[3.7, 3.2, 17.9], [9.3, 3.2, 17.9], [6.5, 4.6, 17.9]], '#2a1a3a');
    this.wallRect(4, 18, 9, 18, 0.15, 0.4, 0.8, 2.2, C.gold);
    this.light(5.4, 1.5, 17.8, 2, '255,200,58', 0.5);
    // graves + trees
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; this.bb(s * (3.5 + (i % 3) * 1.6), 6 + i * 2.6, 0, (g, k) => I.headstone(g, k, i)); }
    for (let i = 0; i < 5; i++) this.bb((i % 2 ? 1 : -1) * 10, 8 + i * 7, 0, (g, k) => I.bareTree(g, k, i + 3));
    for (const z of [5, 15, 25]) this.stringLights([-1.7, 0.4, z], [-1.7, 0.4, z + 8], 12, z, 0.05);
  }

  /** painted: the church plate is already down, so only the live parts (graves, pulse, bell, tree) are drawn. */
  private church(sim: Sim, painted = false) {
    const b = sim.boss!;
    const g = this.g;
    if (!painted) {
      this.sky(false);
      this.ground(-15, -2, 15, 32, '#3a2e62');
      this.ground(-1.6, -1, 1.6, 27, '#6a5a8a', true);
      this.snowSpecks(-15, 15, -1, 30);
      for (const x of TUNING.laneX) for (let z = 0.5; z < 3; z += 0.7) this.ground(x - 0.18, z, x + 0.18, z + 0.25, '#8a7ab8', false, 0.6);
      for (const p of CHURCH.plots) this.ground(p.x - 0.7, p.z + 0.2, p.x + 0.7, p.z + 1.6, C.snow, false, 0.55);
    }
    for (const m of sim.marks) {
      if (m.state === 'warn') {
        const k = m.t / 1.4, on = Math.floor(m.t * (6 + k * 10)) % 2 === 0;
        this.ground(m.x - m.w / 2, m.z - m.d / 2, m.x + m.w / 2, m.z + m.d / 2, on ? C.red : C.green, true, 0.3 + k * 0.4);
      } else if (m.state === 'up') this.ground(m.x - m.w / 2, m.z - m.d / 2, m.x + m.w / 2, m.z + m.d / 2, '#2a1020', false, 0.7);
    }
    if (b.pulseOn) {
      g.strokeStyle = 'rgba(125,255,74,0.9)'; g.lineWidth = 4;
      g.beginPath(); let started = false;
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2, c = this.pc(b.x + Math.cos(a) * b.pulseR, 0.02, b.z + Math.sin(a) * b.pulseR);
        if (c[2] < NEAR) { started = false; continue; }
        if (started) g.lineTo(this.sx(c), this.sy(c)); else { g.moveTo(this.sx(c), this.sy(c)); started = true; }
      }
      g.stroke();
    }
    const z = CHURCH.chapelZ;
    if (!painted) {
    // iron fences
    for (const s of [-1, 1]) for (let z = -1; z < 31; z += 0.8) this.poly([[s * 14, 0, z], [s * 14, 0, z + 0.08], [s * 14, 1.5, z + 0.08], [s * 14, 1.5, z]], C.ink, false);
    // chapel
    this.poly([[-8.8, 6.3, z - 0.1], [8.8, 6.3, z - 0.1], [0, 10.6, z - 0.1]], '#2a1a3a');
    this.poly([[-8, 0, z], [8, 0, z], [8, 6.5, z], [-8, 6.5, z]], '#5a4a7a');
    this.poly([[-8, 6.5, z], [8, 6.5, z], [0, 10, z]], '#4e4270');
    for (const xw of [-5.2, 5.2]) {
      this.poly([[xw - 1.2, 1.8, z - 0.02], [xw + 1.2, 1.8, z - 0.02], [xw + 1.2, 5, z - 0.02], [xw, 5.8, z - 0.02], [xw - 1.2, 5, z - 0.02]], C.ink);
      const cols = [C.gold, C.red, C.cyan, C.green, C.pink];
      for (let r = 0; r < 4; r++) for (let cI = 0; cI < 3; cI++) this.poly([[xw - 1.05 + cI * 0.7, 2 + r * 0.75, z - 0.03], [xw - 0.45 + cI * 0.7, 2 + r * 0.75, z - 0.03], [xw - 0.45 + cI * 0.7, 2.65 + r * 0.75, z - 0.03], [xw - 1.05 + cI * 0.7, 2.65 + r * 0.75, z - 0.03]], cols[(r + cI + Math.floor(this.t * 2)) % 5], false);
      this.light(xw, 3.6, z - 0.2, 2.8, '255,190,110', 0.55);
    }
    this.poly([[-1.8, 0, z - 0.02], [1.8, 0, z - 0.02], [1.8, 3.2, z - 0.02], [0, 4.2, z - 0.02], [-1.8, 3.2, z - 0.02]], '#5a2a1a');
    this.poly([[-0.05, 0, z - 0.03], [0.05, 0, z - 0.03], [0.05, 4, z - 0.03], [-0.05, 4, z - 0.03]], C.ink, false);
    // tower + bell
    this.poly([[-2, 6.5, z - 0.3], [2, 6.5, z - 0.3], [2, 13.5, z - 0.3], [-2, 13.5, z - 0.3]], '#544875');
    this.poly([[-1.3, 9, z - 0.31], [1.3, 9, z - 0.31], [1.3, 11.6, z - 0.31], [0, 12.4, z - 0.31], [-1.3, 11.6, z - 0.31]], '#0d0818');
    this.poly([[-2.3, 13.5, z - 0.3], [2.3, 13.5, z - 0.3], [0, 16, z - 0.3]], '#2a1a3a');
    this.poly([[-0.15, 16, z - 0.31], [0.15, 16, z - 0.31], [0.15, 17.4, z - 0.31], [-0.15, 17.4, z - 0.31]], C.gold);
    this.poly([[-0.6, 16.8, z - 0.31], [0.6, 16.8, z - 0.31], [0.6, 17.05, z - 0.31], [-0.6, 17.05, z - 0.31]], C.gold);
    }
    const bell = painted ? CHURCH.bell : { x: 0, y: 11.6, z: z - 0.4 };
    const bc = this.pc(bell.x, bell.y, bell.z);
    if (bc[2] > NEAR) {
      const k = this.v.F / bc[2];
      g.save(); g.translate(this.sx(bc), this.sy(bc)); g.rotate(b.bellSwing * 0.6);
      const art = this.art('sprites/bell.webp');
      if (art) {
        // painted bell swings from its yoke (the yoke sits 16% down the image)
        const s = 2.4 * k;
        g.drawImage(art as CanvasImageSource, -s / 2, -0.16 * s, s, s);
      } else {
        I.poly(g, k, [-0.15, 0, 0.15, 0, 0.15, -0.3, -0.15, -0.3], '#5a4a2a');
        I.poly(g, k, [-0.4, -0.3, 0.4, -0.3, 0.75, -1.4, -0.75, -1.4], '#d8a23a');
        I.ell(g, k, 0, -1.5, 0.12, 0.12, '#8a6a1a');
      }
      g.restore();
      if (b.state === 'bellWindup') this.light(bell.x, bell.y - 1.1, bell.z - 0.1, 3 + Math.abs(b.bellSwing) * 3, '125,255,74', 0.6 + Math.abs(b.bellSwing) * 0.4);
    }
    if (!painted) {
    this.stringLights([-8.8, 6.3, z - 0.2], [0, 10.6, z - 0.2], 18, 0);
    this.stringLights([0, 10.6, z - 0.2], [8.8, 6.3, z - 0.2], 18, 2);
    for (let i = 0; i < 4; i++) {
      const sz = 27 + i * 0.7, y = i * 0.25;
      this.poly([[-4.5, y, sz], [4.5, y, sz], [4.5, y + 0.25, sz], [-4.5, y + 0.25, sz]], '#6a5a8a');
      this.poly([[-4.5, y + 0.25, sz], [4.5, y + 0.25, sz], [4.5, y + 0.25, sz + 0.7], [-4.5, y + 0.25, sz + 0.7]], C.snow, false);
    }
    }
    const t = CHURCH.tree;
    const blaze = sim.treeLit ? 1 + Math.min(1, sim.treeLitT) : 0.5;
    const dark = this.art('sprites/tree/unlit.webp'), lit = this.art('sprites/tree/lit.webp');
    if (dark && lit) {
      // painted tree: dark until the final present lands, then it blazes on
      const on = sim.treeLit ? Math.min(1, sim.treeLitT * 1.5) : 0;
      this.bb(t.x, t.z, 0, (g2, k) => {
        const h = 4.6 * k, w = h * (dark.width / dark.height);
        if (on < 1) g2.drawImage(dark as CanvasImageSource, -w / 2, -h, w, h);
        if (on > 0) { g2.globalAlpha = on; g2.drawImage(lit as CanvasImageSource, -w / 2, -h, w, h); g2.globalAlpha = 1; }
      });
    } else this.bb(t.x, t.z, 0, (g2, k) => I.xmasTree(g2, k, this.t, sim.treeLit ? 1 : 0.4));
    // the painted tree carries its own lights: keep the added glow soft so they read
    const soft = dark && lit ? 0.3 : 1;
    for (let i = 0; i < 6; i++) this.light(t.x + Math.sin(i * 2.3) * 0.9, 1 + i * 0.55, t.z - 0.2, 1.2 * blaze, hexRgb(NEON[i % 5]), 0.35 * blaze * soft);
    this.light(t.x, 4.4, t.z - 0.2, 1.5 * blaze, '255,200,58', 0.7 * blaze * (dark && lit ? 0.6 : 1));
    if (sim.treeLit) this.light(t.x, 2, t.z - 0.3, (dark && lit ? 4 : 7) * Math.min(1, sim.treeLitT), '255,220,140', 0.55 * soft);
    if (!painted) {
    CHURCH.plots.forEach((p, i) => this.bb(p.x, p.z, 0, (g2, k) => I.headstone(g2, k, i)));
    for (const x of [-4.6, 4.6]) { this.bb(x, 25.5, 0, (g2, k) => I.lamp(g2, k)); this.light(x + 0.7, 3.95, 25.5, 3, '255,214,140', 0.8); }
    for (const [x, zz] of [[-11, 27], [11, 28], [-16, 12], [16, 16]] as const) this.bb(x, zz, 0, (g2, k) => I.bareTree(g2, k, Math.abs(x) + zz));
    }
    for (const m of sim.marks) {
      if (m.state === 'warn') continue;
      const rise = m.state === 'up' ? Math.min(1, m.t / 0.15) : Math.max(0, 1 - m.t / 0.4);
      const n = m.row >= 0 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const hx = m.x + (i - (n - 1) / 2) * 0.7, hz = m.z + ((i * 37) % 5) * 0.1 - 0.2;
        this.bb(hx, hz, -0.85 * (1 - rise), (g2, k) => I.hand(g2, k), { clipGround: true });
      }
    }
    if (b.state === 'bellWindup' || b.pulseOn) { g.fillStyle = `rgba(125,255,74,${0.05 + Math.abs(b.bellSwing) * 0.08})`; g.fillRect(0, 0, this.v.w, this.v.h); }
  }

  // ---------------------------------------------------------------- dynamic
  private decals(sim: Sim) {
    const g = this.g;
    for (const d of sim.decals) {
      const c = this.pc(d.x, 0, d.z);
      if (c[2] < NEAR || c[2] > 40) continue;
      const k = this.v.F / c[2];
      const w = Math.max(1, d.size * k), h = Math.max(1, w * Math.min(1, (this.cam.y / c[2]) * 1.2));
      g.fillStyle = d.color;
      g.beginPath(); g.ellipse(this.sx(c), this.sy(c), w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
    }
  }

  private entities(sim: Sim) {
    for (const z of sim.zombies) {
      if (z.state === 'dead' || z.state === 'pending') continue;
      const o = I.zombieOpts(z, this.reduced);
      const ch = zcharFor(z.look), sp = this.sprites?.ready(ch) ? this.sprites : null;
      this.bb(z.x, z.z, z.y, (g, k) => {
        if (o.attack) { g.globalCompositeOperation = 'lighter'; g.drawImage(this.glow('255,35,64'), -1.0 * k, -2.1 * k, 2 * k, 2 * k); g.globalCompositeOperation = 'source-over'; }
        if (sp) {
          // one painted pose per state: a shambling sway and bob sell the walk, a lunge sells the bite
          const arms = o.armsLost;
          const lunging = o.attack;
          const stag = Math.min(1, z.stagger / 0.3);
          const crawling = z.state === 'emerge' && z.emerge === 'rise' && !!sp.img(ch, 'crawl');
          const pose = crawling ? 'crawl' : lunging && !arms ? 'lunge' : walkPose(arms, z.firstArm);
          const sway = Math.sin(z.walkT * 3.5) * 0.05 + (z.id % 2 ? 1 : -1) * stag * 0.12;
          const bob = Math.abs(Math.sin(z.walkT * 3.5)) * 0.04 + stag * 0.05;
          const lunge = lunging ? 1.06 + Math.sin(this.t * 30) * 0.015 : 1;
          drawSprite(g, k, sp, ch, { pose, rot: sway, lift: bob, scale: lunge, flash: z.hitFlash > 0 ? 0.6 : 0 });
        } else I.person(g, k, o);
      }, { clipGround: z.y < 0 });
      if (o.attack) this.bb(z.x, z.z - 0.01, 2.15, (g, k) => exclaim(g, k, this.t));
    }
    for (const s of sim.survivors) {
      if (s.state === 'gone' || s.state === 'bitten') continue;
      const art = SURVIVOR_ART[s.id];
      const sp = art && this.sprites?.ready(art) ? this.sprites : null;
      this.bb(s.x, s.z, 0, (g, k) => {
        g.globalCompositeOperation = 'lighter'; g.drawImage(this.glow('46,230,255'), -0.9 * k, -2.2 * k, 1.8 * k, 2.4 * k); g.globalCompositeOperation = 'source-over';
        if (sp && art) {
          const safe = s.state === 'saved';
          // scared: trembling; saved: a little bounce of relief
          const rot = safe ? Math.sin(this.t * 4) * 0.03 : Math.sin(this.t * 38) * 0.012;
          const lift = safe ? Math.abs(Math.sin(this.t * 5)) * 0.06 : 0;
          drawSprite(g, k, sp, art, { pose: safe ? 'saved' : 'scared', rot, lift, flash: s.shotT > 0.9 ? 0.6 : 0 });
        } else I.person(g, k, I.survivorOpts(s, this.t));
      });
    }
    for (const c of sim.chimneys) {
      if (this.plateFor(sim)) {
        // the chimney is painted: a pulsing gold ring marks its mouth until a present lands
        if (c.state !== 'hit') this.bb(c.x, c.z - 0.05, c.y + 0.35, (g, k) => {
          const p = 1 + Math.sin(this.t * 6) * 0.15;
          g.lineWidth = Math.max(3, 0.12 * k); g.strokeStyle = C.ink;
          g.beginPath(); g.ellipse(0, 0, 0.75 * k * p, 0.3 * k * p, 0, 0, Math.PI * 2); g.stroke();
          g.lineWidth = Math.max(2, 0.07 * k); g.strokeStyle = C.gold; g.stroke();
        });
      } else this.bb(c.x, c.z, c.y - 1.2, (g, k) => I.chimney(g, k, c.state === 'hit', this.t));
      if (c.state === 'open') this.light(c.x, c.y + 0.2, c.z, 1.4, '255,200,58', 0.35 + Math.sin(this.t * 6) * 0.2);
      if (c.state === 'hit') this.light(c.x, c.y + 0.5, c.z, 2.2, '255,200,58', 0.6);
    }
    for (const gf of sim.giftsInFlight) {
      const p = sim.giftPos(gf);
      this.bb(p.x, p.z, p.y, (g, k) => I.gift(g, k, gf.color, gf.spin));
      this.light(p.x, p.y, p.z, 0.7, '255,200,58', 0.4);
    }
    for (const p of sim.projectiles) {
      if (p.kind === 'ornament') {
        this.bb(p.x, p.z, p.y, (g, k) => I.ornament(g, k, this.t));
        this.light(p.x, p.y, p.z, 1, '255,120,40', 0.6);
      } else {
        const a = PROJ_ART[p.kind], spin = p.t * a.spin;
        this.bb(p.x, p.z, p.y, (g, k) => { if (!I.bossProp(g, k, a.file, a.w, spin)) I.ornament(g, k, this.t); });
        this.light(p.x, p.y, p.z, 1, a.light, 0.45);
      }
    }
    for (const a of sim.ammoDrops) {
      if (a.kind === 'speedloader') {
        // a speedloader for the elf, spinning and glowing teal where the zombie fell
        const y = 0.45 + Math.sin(this.t * 4) * 0.06;
        this.bb(a.x, a.z, y, (g, k) => { if (!I.bossProp(g, k, 'sprites/props/speedloader.webp', 0.55, Math.sin(this.t * 2.5) * 0.35)) I.gift(g, k, 1, 0); });
        this.light(a.x, 0.6, a.z, 0.9, '47,212,208', 0.6);
        continue;
      }
      // a present full of shells, bobbing where the zombie fell
      this.bb(a.x, a.z, 0.3 + Math.sin(this.t * 4) * 0.05, (g, k) => I.gift(g, k * 1.2, 2, Math.sin(this.t * 3) * 0.15));
      this.light(a.x, 0.5, a.z, 0.8, '255,200,58', 0.5);
    }
    const b = sim.boss;
    if (b && b.state !== 'dead') {
      if (isBrawler(b.kind)) {
        const ch = b.kind, d = BRAWLERS[ch];
        const sp = this.sprites?.ready(ch) ? this.sprites : null;
        const pose = sim.bossPose(b);
        if (sp) this.bb(b.x, b.z, 0, (g, k) => {
          const stunned = b.state === 'stunned', charge = b.state === 'charge', slam = b.state === 'special';
          const stomp = Math.abs(Math.sin(b.walkT * 4.2)) * 0.05;
          const rot = stunned ? Math.sin(this.t * 9) * 0.05 : charge ? Math.sin(this.t * 22) * 0.015 : b.state === 'specialWarn' ? Math.sin(this.t * 16) * 0.02 : Math.sin(b.walkT * 4.2) * 0.02;
          drawSprite(g, k, sp, ch, { pose, rot, lift: stunned ? -0.05 : stomp, scale: charge || slam ? 1.04 : 1, flash: b.hitFlash > 0 ? 0.55 : 0 });
        });
        if (ch === 'chad') {
          // neon on the shakers he still holds
          this.light(b.x + 1.2, 1.6, b.z - 0.1, 1.2, '46,230,255', 0.35);
          if (b.phase < 2) this.light(b.x - 1.2, 1.6, b.z - 0.1, 1.2, '255,46,154', 0.35);
        } else if (ch === 'mallsanta') this.light(b.x, 1.7, b.z - 0.1, 1.0, '255,35,64', 0.45); // the buckle
        else this.light(b.x, 3.4, b.z - 0.1, 1.4, '255,46,154', 0.35); // the tiara
        void d;
      } else if (b.kind === 'rudolph') {
        const sp = this.sprites?.ready('rudolph') ? this.sprites : null;
        const charge = b.state === 'chargeWarn' || b.state === 'charge';
        this.bb(b.x, b.z, 0, (g, k) => {
          if (!sp) { I.rudolph(g, k * 1.5, { walk: b.walkT, state: b.state, flash: b.hitFlash > 0, t: this.t, phase: b.phase }); return; }
          const lunge = sim.rudolphLunging(b);
          const stunned = b.state === 'stunned';
          const gallop = Math.abs(Math.sin(b.walkT * 5)) * 0.06;
          const rot = stunned ? Math.sin(this.t * 9) * 0.05 : lunge ? Math.sin(this.t * 24) * 0.012 : Math.sin(b.walkT * 5) * 0.025;
          drawSprite(g, k, sp, 'rudolph', { pose: lunge ? 'lunge' : 'walk', flip: b.face < 0, rot, lift: stunned ? -0.1 : gallop, scale: b.state === 'charge' ? 1.04 : 1, flash: b.hitFlash > 0 ? 0.55 : 0 });
        });
        const n = sp ? sim.rudolphNose(b) : { x: b.x, y: charge ? 1.8 : 2.4 };
        // painted nose already glows: keep the light small so it doesn't wash out his face
        this.light(n.x, n.y, b.z - 0.1, sp ? (charge ? 1.6 : 1.0) : charge ? 3.5 : 2, '255,35,64', sp ? 0.45 : 0.9);
      } else {
        const slump = b.state === 'recover' || b.state === 'graveBurst';
        const sp = this.sprites?.ready('jesus') ? this.sprites : null;
        this.bb(b.x, b.z, 0, (g, k) => {
          if (!sp) { I.jesus(g, k * 1.3, { walk: b.walkT, state: b.state, flash: b.hitFlash > 0 }); return; }
          const reach = b.state === 'swipe' || b.state === 'graveWindup' || b.state === 'roar';
          const bob = Math.sin(b.walkT * 2.6) * 0.05;
          drawSprite(g, k, sp, 'jesus', { pose: reach ? 'lunge' : 'walk', rot: Math.sin(b.walkT * 1.3) * 0.03, lift: (slump ? -0.2 : 0) + bob, scale: reach ? 1.04 : 1, flash: b.hitFlash > 0 ? 0.55 : 0 });
        });
        this.bb(b.x, b.z - 0.02, slump ? 4.25 : 4.45, (g, k) => {
          const pulse = 1 + Math.sin(this.t * 6) * 0.08 + (b.state === 'bellWindup' ? 0.25 : 0);
          g.globalCompositeOperation = 'lighter'; g.drawImage(this.glow('125,255,74'), -1.1 * k * pulse, -0.8 * k * pulse, 2.2 * k * pulse, 1.6 * k * pulse); g.globalCompositeOperation = 'source-over';
          if (this.sprites?.ready('jesus')) return;
          g.lineWidth = Math.max(3, 0.14 * k); g.strokeStyle = C.ink; g.beginPath(); g.ellipse(0, 0, 0.55 * k * pulse, 0.2 * k * pulse, 0, 0, Math.PI * 2); g.stroke();
          g.lineWidth = Math.max(2, 0.09 * k); g.strokeStyle = '#b6ff6a'; g.stroke();
        });
        this.light(b.x, 4.4, b.z, 2.4, '125,255,74', 0.5);
      }
    }
    for (const d of sim.debris) {
      if (d.kind === 'corpse') {
        const id = Math.abs(Math.floor(d.x * 13 + d.z * 7));
        const ch = bossChar(d.look) ?? zcharFor(d.look);
        if (ch && this.sprites?.ready(ch)) {
          if (!isBossLook(d.look) && d.life > 1.7) continue;
          const sp = this.sprites;
          this.bb(d.x, d.z, d.y, (g, k) => { drawCollapse(g, k, sp, ch, d.life, { arms: d.arms ?? 0, firstArm: d.firstArm, headless: !!d.headless, id, stay: isBossLook(d.look), flip: d.look === 8 && (d.side ?? 1) < 0 }); }, { clipGround: d.y < 0 });
          continue;
        }
        this.bb(d.x, d.z, 0.05, (g, k) => { g.translate(0, -0.1 * k); I.corpse(g, k, d.look, this.reduced, id); });
        continue;
      }
      if (this.reduced && d.kind !== 'wig' && d.kind !== 'gift') continue;
      if ((d.kind === 'arm' || d.kind === 'head') && (!isBossLook(d.look) || d.look >= 48) && this.sprites?.ready(bossChar(d.look) ?? zcharFor(d.look))) {
        const sp = this.sprites, ch = bossChar(d.look) ?? zcharFor(d.look), kind = d.kind;
        this.bb(d.x, d.z, d.y, (g, k) => { drawPart(g, k, sp, ch, kind, d.side ?? 1, d.rot); });
        continue;
      }
      this.bb(d.x, d.z, d.y, (g, k) => I.debrisPiece(g, k, d.kind, d.look, d.rot, this.reduced));
    }
    for (const p of sim.particles) {
      const c = toCam(this.cam, p.x, p.z);
      if (c.rz < NEAR) continue;
      this.items.push({
        rz: c.rz - 0.05,
        fn: () => {
          const k = this.v.F / c.rz;
          const s = Math.max(1.5, Math.min(14, p.size * 0.04 * k));
          const x = this.v.w / 2 + c.rx * k, y = this.v.hy + (this.cam.y - p.y) * k;
          const g = this.g;
          g.fillStyle = p.color;
          if (p.kind === 'confetti') { g.save(); g.translate(x, y); g.rotate(p.life * 9 + p.x); g.fillRect(-s, -s * 0.4, s * 2, s * 0.8); g.restore(); }
          else if (p.kind === 'blood' || p.kind === 'ecto') { g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); }
          else g.fillRect(x, y, s, s);
        },
      });
      if (p.kind === 'halo' || p.kind === 'ecto') this.light(p.x, p.y, p.z, 0.3, '150,255,100', 0.5);
    }
  }

  private snowfall() {
    const g = this.g, v = this.v;
    g.fillStyle = 'rgba(240,236,255,0.85)';
    for (const f of this.flakes) {
      const y = ((f.y + this.t * 0.05 * f.s) % 1) * v.h;
      const x = ((f.x + Math.sin(this.t * 0.8 + f.d) * 0.01 - this.cam.yaw * 0.3 + this.cam.x * 0.02 * f.s) % 1 + 1) % 1 * v.w;
      const s = f.s * 2.4;
      g.fillRect(x, y, s, s);
    }
  }

  /** Comic-book finish: halftone vignette + grain. */
  private post() {
    const g = this.g, v = this.v;
    const vg = g.createRadialGradient(v.w / 2, v.h / 2, v.h * 0.35, v.w / 2, v.h / 2, v.h * 1.0);
    vg.addColorStop(0, 'rgba(13,8,24,0)'); vg.addColorStop(1, 'rgba(13,8,24,0.65)');
    g.fillStyle = vg; g.fillRect(0, 0, v.w, v.h);
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = g.createPattern(this.halftone, 'repeat')!;
    g.beginPath(); g.rect(0, 0, v.w, v.h); g.ellipse(v.w / 2, v.h / 2, v.w * 0.55, v.h * 0.62, 0, 0, Math.PI * 2, true); g.fill('evenodd');
    g.globalAlpha = 1;
    g.fillStyle = g.createPattern(this.grain, 'repeat')!;
    g.translate((this.t * 997) % 160, (this.t * 613) % 160);
    g.fillRect(-160, -160, v.w + 320, v.h + 320);
    g.restore();
  }

  private lens(sim: Sim) {
    const g = this.g, v = this.v;
    for (const l of sim.lens) {
      const a = Math.min(0.85, 1.6 - l.life / 2);
      if (a <= 0) continue;
      const x = l.x * v.w, y = l.y * v.h, r = (l.r / 100) * v.h;
      g.fillStyle = `${l.color}${a})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 3; i++) {
        const dx = (l.drips[i] - 0.5) * r * 1.6, len = Math.min(v.h * 0.3, l.life * (40 + l.drips[i] * 80));
        g.fillRect(x + dx, y, Math.max(2, r * 0.25), len);
        g.beginPath(); g.arc(x + dx + r * 0.12, y + len, r * 0.18, 0, Math.PI * 2); g.fill();
      }
      g.beginPath(); g.arc(x + r * 0.9, y - r * 0.6, r * 0.35, 0, Math.PI * 2); g.fill();
    }
  }
}

// ---------------------------------------------------------------- helpers

export function hexRgb(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; } else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function neonSign(g: CanvasRenderingContext2D, k: number, text: string, color: string, t: number, scale = 1) {
  const flick = Math.sin(t * 23 + text.length) > -0.92;
  const fs = 0.42 * k * scale;
  g.font = `900 ${fs}px "Bangers", Impact, sans-serif`;
  const w = g.measureText(text).width + fs * 0.8, h = fs * 1.5;
  g.fillStyle = '#120a22'; g.fillRect(-w / 2, -h, w, h);
  g.lineWidth = Math.max(2, 0.05 * k); g.strokeStyle = C.ink; g.strokeRect(-w / 2, -h, w, h);
  g.strokeStyle = flick ? color : '#3a2a4a'; g.lineWidth = Math.max(1, 0.03 * k); g.strokeRect(-w / 2 + 3, -h + 3, w - 6, h - 6);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (flick) { g.globalAlpha = 0.35; g.lineWidth = fs * 0.25; g.strokeStyle = color; g.strokeText(text, 0, -h / 2); g.globalAlpha = 1; }
  g.fillStyle = flick ? '#fff6fb' : '#5a4a6a'; g.fillText(text, 0, -h / 2);
}

function exclaim(g: CanvasRenderingContext2D, k: number, t: number) {
  const s = 1 + Math.sin(t * 30) * 0.08;
  g.save(); g.scale(s, s);
  I.poly(g, k, [-0.18, 0.75, 0.18, 0.75, 0.1, 0.18, -0.1, 0.18], '#ff2340');
  I.ell(g, k, 0, 0.05, 0.1, 0.1, '#ff2340');
  g.restore();
}

function flamingo(g: CanvasRenderingContext2D, k: number, t: number) {
  const bob = Math.sin(t * 2) * 0.05;
  I.ell(g, k, 0, 0.25 + bob, 0.55, 0.22, C.pink);
  I.line(g, k, [0.35, 0.35 + bob, 0.45, 0.9 + bob, 0.3, 1.1 + bob], C.ink, 0.13);
  I.line(g, k, [0.35, 0.35 + bob, 0.45, 0.9 + bob, 0.3, 1.1 + bob], C.pink, 0.08);
  I.ell(g, k, 0.28, 1.12 + bob, 0.1, 0.08, C.pink);
  I.poly(g, k, [0.18, 1.12 + bob, 0.05, 1.05 + bob, 0.18, 1.08 + bob], C.ink);
}
