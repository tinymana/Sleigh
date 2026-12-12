// HUD + comic overlays: captions with bleeps, XIII-style pop-up panels,
// stamps, boss banners, first-person weapons, reticle and touch buttons.
import { Sim } from '../game/sim';
import { PALETTE as C, TUNING } from '../config';
import type { Input } from '../core/input';
import { fmtTime } from '../core/settings';
import * as I from './ink';
import type { Img } from '../core/assets';

/**
 * Painted first-person weapons, cropped from 1672x941 frames that sit in the screen's lower-right corner.
 * muzzle: barrel tip, grip: the pivot in the right hand (crop pixels). The flash's core is at its muzzle point.
 */
const FP = {
  shotgun: { file: 'fp-shotgun.webp', muzzle: [152, 18], grip: [599, 380] },
  cannon: { file: 'fp-cannon.webp', muzzle: [130, 72], grip: [601, 400] },
  flash: { file: 'fp-flash.webp', core: [601, 277] },
  // the elf's Naughty revolver (player 2), mirrored so it comes up from the lower-left corner
  revolver: { file: 'fp-revolver.webp', muzzle: [803, 62], grip: [420, 420] },
} as const;
/** Painted HUD icons (ink drawings stand in until they load). */
export const UI = { bullet: 'ui/bullet.webp', casing: 'ui/casing.webp', heart: 'ui/heart.webp', heartEmpty: 'ui/heart-empty.webp', shell: 'ui/shell.webp', shellSpent: 'ui/shell-spent.webp', gift: 'ui/gift.webp', pause: 'ui/pause.webp', reticle: 'ui/reticle.webp' };
export const FP_FILES = [FP.shotgun.file, FP.cannon.file, FP.flash.file, FP.revolver.file, ...Object.values(UI)];

type G = CanvasRenderingContext2D;
const FONT = '"Bangers", Impact, "Arial Black", sans-serif';
const BODY = '"Comic Neue", "Trebuchet MS", sans-serif';

interface Caption { text: string; who?: string; zombie?: boolean; t: number; dur: number }
interface Panel { text: string; color: string; t: number; x: number; y: number; rot: number }
interface Multi { n: number; heads: number; pts: number; x: number; y: number; t: number; rot: number }
interface Stamp { text: string; sub?: string; color: string; t: number }

export class Hud {
  captions: Caption[] = [];
  panels: Panel[] = [];
  multis: Multi[] = [];
  /** combo meter pop: grows on each new kill in the chain */
  private comboShown = 0; private comboPop = 0;
  stamps: Stamp[] = [];
  toasts: { text: string; t: number }[] = [];
  bossBanner: { name: string; tag: string; t: number } | null = null;
  flash: { color: string; a: number } | null = null;
  private rnd = 0;
  /** Loaded art by file name (set by the app). */
  art: (file: string) => Img | undefined = () => undefined;
  private held: 'shotgun' | 'gift' = 'shotgun';
  private swapAt = -9;

  bark(text: string, who?: string, zombie = false) {
    this.captions = this.captions.filter((c) => c.who !== who || who === undefined).slice(-1);
    this.captions.push({ text, who, zombie, t: 0, dur: 2.2 + text.length * 0.045 });
  }
  panel(text: string, color: string, w: number, h: number) {
    this.rnd = (this.rnd + 0.37) % 1;
    this.panels.push({ text, color, t: 0, x: w * (0.3 + this.rnd * 0.4), y: h * (0.22 + ((this.rnd * 7) % 1) * 0.2), rot: (this.rnd - 0.5) * 0.3 });
    if (this.panels.length > 3) this.panels.shift();
  }
  /** A multi-kill callout, drawn where the bodies fell. */
  multi(n: number, heads: number, pts: number, x: number, y: number) {
    this.rnd = (this.rnd + 0.37) % 1;
    this.multis = [{ n, heads, pts, x, y, t: 0, rot: (this.rnd - 0.5) * 0.22 }];
    this.panels = [];
  }
  stamp(text: string, color: string, sub?: string) { this.stamps = [{ text, sub, color, t: 0 }]; }
  toast(text: string) { this.toasts.push({ text, t: 0 }); if (this.toasts.length > 3) this.toasts.shift(); }
  reset() { this.captions = []; this.panels = []; this.multis = []; this.comboShown = 0; this.stamps = []; this.toasts = []; this.bossBanner = null; this.flash = null; }

  update(dt: number) {
    for (const c of this.captions) c.t += dt;
    this.captions = this.captions.filter((c) => c.t < c.dur);
    for (const p of this.panels) p.t += dt;
    this.panels = this.panels.filter((p) => p.t < 1.1);
    for (const m of this.multis) m.t += dt;
    this.multis = this.multis.filter((m) => m.t < 1.5);
    this.comboPop = Math.max(0, this.comboPop - dt * 4);
    for (const s of this.stamps) s.t += dt;
    this.stamps = this.stamps.filter((s) => s.t < 1.8);
    for (const t of this.toasts) t.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < 1.6);
    if (this.bossBanner) { this.bossBanner.t += dt; if (this.bossBanner.t > 3) this.bossBanner = null; }
    if (this.flash) { this.flash.a -= dt * 1.6; if (this.flash.a <= 0) this.flash = null; }
  }

  draw(g: G, sim: Sim, input: Input, w: number, h: number, t: number) {
    const s = Math.max(0.7, Math.min(1.6, h / 600));
    this.worldLabels(g, sim, s, t);
    this.weapons(g, sim, input, w, h, s, t);
    if (this.flash) { g.fillStyle = `rgba(${this.flash.color},${Math.max(0, this.flash.a)})`; g.fillRect(0, 0, w, h); }
    // transition wipes
    if (sim.transition) {
      const k = sim.transition.t / sim.transition.dur, a = 1 - Math.abs(k * 2 - 1);
      g.fillStyle = C.ink;
      const wipe = a * w * 0.62;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(wipe * 1.2, 0); g.lineTo(wipe * 0.8, h); g.lineTo(0, h); g.fill();
      g.beginPath(); g.moveTo(w, 0); g.lineTo(w - wipe * 0.8, 0); g.lineTo(w - wipe * 1.2, h); g.lineTo(w, h); g.fill();
    }
    this.stats(g, sim, w, h, s, t);
    if (sim.boss && sim.phase === 'boss') this.bossBar(g, sim, w, s);
    this.drawPanels(g, s);
    this.drawMultis(g, w, h, s, t);
    this.drawStamps(g, w, h, s);
    this.drawCaptions(g, sim, w, h, s);
    this.drawToasts(g, w, h, s);
    if (this.bossBanner) this.drawBanner(g, w, h, s);
    if (sim.phase === 'boss' && sim.running) this.lanes(g, sim, w, h, s);
    this.reticle(g, sim, input, s, t);
    this.buttons(g, input, s);
  }

  // ---------------------------------------------------------------- pieces
  private worldLabels(g: G, sim: Sim, s: number, t: number) {
    // survivor name tags
    for (const sv of sim.survivors) {
      if (sv.state !== 'danger') continue;
      const r = sim.survivorRect(sv);
      if (!r) continue;
      const left = Math.max(0, 1 - sv.t / TUNING.survivorGrace);
      const x = r.x + r.w / 2, y = r.y - 10 * s;
      tag(g, `${sv.name}`, x, y - 22 * s, 13 * s, C.cyan, C.ink);
      g.fillStyle = C.ink; g.fillRect(x - 32 * s, y - 14 * s, 64 * s, 8 * s);
      g.fillStyle = left > 0.35 ? C.cyan : C.red; g.fillRect(x - 30 * s, y - 12 * s, 60 * s * left, 4 * s);
    }
    // chimney hints
    for (const c of sim.chimneys) {
      if (c.state !== 'open') continue;
      const r = sim.chimneyRect(c);
      if (!r) continue;
      const bob = Math.sin(t * 6) * 4 * s;
      const x = r.x + r.w / 2, y = r.y - 18 * s + bob;
      g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 12 * s, y - 14 * s); g.lineTo(x + 12 * s, y - 14 * s); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
      tag(g, 'GIFT IT!', x, y - 22 * s, 12 * s, C.gold, C.ink);
    }
    // the final present tag
    for (const tg of sim.tags) {
      if (!tg.rect) continue;
      const r = tg.rect;
      const pulse = 1 + Math.sin(t * 5) * 0.04;
      g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(pulse, pulse);
      comicBox(g, -r.w / 2, -r.h / 2, r.w, r.h, tg.enabled ? C.gold : '#666', 4);
      g.fillStyle = C.ink; g.font = `${Math.round(r.h * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(tg.label, 0, 2);
      g.restore();
    }
  }

  /** Player 2's revolver in the lower-left corner: tracks the elf's sight a little, kicks, and dips to reload. */
  private elfWeapon(g: G, sim: Sim, input: Input, w: number, h: number) {
    const img = this.art(FP.revolver.file), flash = this.art(FP.flash.file);
    if (!img) return;
    const def = FP.revolver, e = sim.elf;
    const sc = Math.min(h * 0.4 / img.height, w * 0.4 / img.width);
    const over = 30 * sc;
    const tx = Math.max(-over * 0.5, Math.min(over * 0.8, (input.elf.x - w * 0.38) * 0.05));
    const ty = Math.max(0, Math.min(over * 0.6, (input.elf.y - h * 0.45) * 0.05));
    const gx = -over + def.grip[0] * sc + tx, gy = h + over - (img.height - def.grip[1]) * sc + ty;
    let back = e.recoil * 40 * sc, drop = 0, rot = -e.recoil * 0.12;
    if (e.reloadT > 0) { const k = 1 - e.reloadT / TUNING.elfReload; drop += Math.sin(k * Math.PI) * 140 * sc; rot += Math.sin(k * Math.PI) * 0.35; }
    g.save();
    g.translate(gx - back * 0.6, gy + drop + back * 0.4);
    g.rotate(rot);
    g.translate(-def.grip[0] * sc, -def.grip[1] * sc);
    g.drawImage(img as CanvasImageSource, 0, 0, img.width * sc, img.height * sc);
    if (flash && e.muzzle > 0) {
      const f = 0.35 + Math.random() * 0.1;
      g.translate(def.muzzle[0] * sc, def.muzzle[1] * sc);
      g.drawImage(flash as CanvasImageSource, -FP.flash.core[0] * sc * f, -FP.flash.core[1] * sc * f, flash.width * sc * f, flash.height * sc * f);
    }
    g.restore();
  }

  /** Santa's painted hands: the held weapon tracks the aim a little, kicks, dips to reload, and swaps. */
  private paintedWeapons(g: G, sim: Sim, input: Input, w: number, h: number, t: number): boolean {
    const gun = this.art(FP.shotgun.file), can = this.art(FP.cannon.file), flash = this.art(FP.flash.file);
    if (!gun || !can) return false;
    if (input.weapon !== this.held) { this.held = input.weapon; this.swapAt = t; }
    const gift = this.held === 'gift';
    const def = gift ? FP.cannon : FP.shotgun, img = gift ? can : gun;
    // keep the weapon under about half the screen wide and 45% tall, whatever the screen shape (phone, iPad, desktop)
    const sc = Math.min(h * 0.44 / img.height, w * 0.48 / img.width);
    // the art stops at the sleeves: park it past the bottom-right corner so those cut edges never show
    const over = 40 * sc;
    const swap = Math.min(1, (t - this.swapAt) / 0.28), rise = 1 - (1 - swap) * (1 - swap);
    // follow the aim by sliding (left and down only within the overscan), with just a hint of tilt
    const tx = Math.max(-over * 0.8, Math.min(over * 0.5, (input.x - w * 0.62) * 0.06));
    const ty = Math.max(0, Math.min(over * 0.6, (input.y - h * 0.45) * 0.05));
    const gx = w + over - (img.width - def.grip[0]) * sc + tx, gy = h + over - (img.height - def.grip[1]) * sc + ty;
    const base = Math.atan2(def.muzzle[1] - def.grip[1], def.muzzle[0] - def.grip[0]);
    const want = Math.atan2(input.y - gy, input.x - gx);
    let rot = (want - base) * 0.25;
    let back = 0, drop = (1 - rise) * h * 0.5;
    if (gift) back = sim.lob * 40 * sc;
    else {
      back = sim.recoil * 60 * sc; rot -= sim.recoil * 0.05;
      if (sim.reloadT > 0) { const k = 1 - sim.reloadT / TUNING.reloadTime; drop += Math.sin(k * Math.PI) * 120 * sc; back += Math.sin(k * Math.PI * 2) * 18 * sc; }
    }
    // any more tilt than this would swing a sleeve end into view
    rot = Math.max(-0.06, Math.min(0.06, rot));
    g.save();
    g.translate(gx + back, gy + drop + back * 0.5);
    g.rotate(rot);
    g.translate(-def.grip[0] * sc, -def.grip[1] * sc);
    g.drawImage(img as CanvasImageSource, 0, 0, img.width * sc, img.height * sc);
    if (!gift && flash && sim.muzzle > 0) {
      const f = 0.55 + Math.random() * 0.15;
      g.translate(def.muzzle[0] * sc, def.muzzle[1] * sc);
      g.drawImage(flash as CanvasImageSource, -FP.flash.core[0] * sc * f, -FP.flash.core[1] * sc * f, flash.width * sc * f, flash.height * sc * f);
    }
    g.restore();
    return true;
  }

  private weapons(g: G, sim: Sim, input: Input, w: number, h: number, s: number, t: number) {
    if (sim.elf.on) this.elfWeapon(g, sim, input, w, h);
    if (this.paintedWeapons(g, sim, input, w, h, t)) return;
    const gift = input.weapon === 'gift';
    const aimX = input.x, aimY = input.y;
    // shotgun (right hand)
    {
      const px = w - 150 * s, py = h + 40 * s;
      let a = Math.atan2(aimY - py, aimX - px);
      a = Math.max(-2.75, Math.min(-1.3, a));
      let back = sim.recoil * 26 * s;
      if (sim.reloadT > 0) { const k = 1 - sim.reloadT / TUNING.reloadTime; a += Math.sin(k * Math.PI) * 0.6; back += Math.sin(k * Math.PI * 2) * 10 * s; }
      const drop = gift ? 160 * s : 0;
      g.save(); g.translate(px, py + drop); g.rotate(a);
      const k = 100 * s;
      g.translate(-back, 0);
      // sawed-off double barrel, inked
      I.poly(g, k, [-1.7, -0.55, -0.35, -0.2, -0.3, 0.18, -1.75, -0.15], '#7a4422');
      I.poly(g, k, [-1.7, -0.55, -0.35, -0.2, -0.35, -0.05, -1.72, -0.35], '#5a2e14', false);
      I.poly(g, k, [-0.4, -0.26, 0.7, -0.26, 0.7, 0.2, -0.4, 0.2], '#30303e');
      I.poly(g, k, [0.6, -0.02, 3.2, -0.02, 3.2, 0.18, 0.6, 0.18], '#3a3a4c');
      I.poly(g, k, [0.6, -0.2, 3.15, -0.2, 3.15, -0.02, 0.6, -0.02], '#26262f');
      I.line(g, k, [0.7, 0.13, 3.1, 0.13], 'rgba(255,255,255,0.35)', 0.03);
      I.poly(g, k, [3.1, -0.22, 3.3, -0.22, 3.3, 0.2, 3.1, 0.2], '#1a1a22');
      I.poly(g, k, [1.3, -0.38, 2.35, -0.38, 2.35, -0.18, 1.3, -0.18], '#8a4a22');
      for (let i = 0; i < 6; i++) I.line(g, k, [1.4 + i * 0.16, -0.2, 1.4 + i * 0.16, -0.36], '#5a2a10', 0.03);
      // gloved hands (black leather) + Santa sleeve with fur cuff
      I.ell(g, k, 1.8, -0.42, 0.34, 0.2, '#1a1418');
      I.ell(g, k, 0.1, -0.34, 0.3, 0.22, '#1a1418');
      I.poly(g, k, [-0.45, -0.45, 0.55, -0.45, 0.75, -1.9, -0.75, -1.9], C.red);
      I.poly(g, k, [0.1, -0.45, 0.55, -0.45, 0.75, -1.9, 0.2, -1.9], '#b0101e', false);
      I.poly(g, k, [-0.5, -0.38, 0.6, -0.38, 0.62, -0.72, -0.52, -0.72], C.white);
      if (sim.muzzle > 0) {
        g.globalCompositeOperation = 'lighter';
        I.poly(g, k, [3.3, 0.1, 4.0, 0.6, 3.8, 0.1, 4.6, 0.0, 3.8, -0.15, 4.0, -0.65, 3.3, -0.2], '#ffc83a', false); I.ell(g, k, 3.6, 0, 0.25, 0.18, '#fff6c8', false);
        g.globalCompositeOperation = 'source-over';
      }
      g.restore();
    }
    // candy-cane gift cannon (left hand)
    {
      const px = 150 * s, py = h + 40 * s;
      let a = Math.atan2(aimY - py, aimX - px);
      a = Math.max(-1.85, Math.min(-0.4, a));
      const drop = gift ? 0 : 170 * s;
      const back = sim.lob * 24 * s;
      g.save(); g.translate(px, py + drop); g.rotate(a);
      const k = 90 * s;
      g.translate(-back, 0);
      I.poly(g, k, [0, 0.28, 2.4, 0.3, 2.4, -0.3, 0, -0.28], C.white);
      g.save(); g.beginPath(); g.rect(0, -0.3 * k, 2.4 * k, 0.6 * k); g.clip();
      for (let i = -2; i < 8; i++) I.poly(g, k, [i * 0.35, 0.35, i * 0.35 + 0.18, 0.35, i * 0.35 + 0.5, -0.35, i * 0.35 + 0.32, -0.35], C.red, false);
      g.restore();
      I.poly(g, k, [0, 0.28, 2.4, 0.3, 2.4, -0.3, 0, -0.28], null);
      I.ell(g, k, 2.4, 0, 0.12, 0.34, '#2a1a1a');
      if (gift) I.gift(g, k * 0.9, Math.floor(t) % 4, 0.2);
      I.poly(g, k, [0.4, -0.25, 0.9, -0.25, 0.9, -0.6, 0.4, -0.6], C.ink);
      I.poly(g, k, [-0.4, -0.35, 0.3, -0.35, 0.3, -1.4, -0.6, -1.4], C.red);
      I.poly(g, k, [0.15, -0.25, 0.5, -0.25, 0.5, -1.3, 0.15, -1.3], C.white);
      g.restore();
    }
  }

  private stats(g: G, sim: Sim, w: number, _h: number, s: number, t: number) {
    const x0 = 16 * s, y0 = 14 * s;
    const icon = (file: string, cx: number, cy: number, hgt: number) => {
      const im = this.art(file); if (!im) return false;
      const w = hgt * (im.width / im.height); g.drawImage(im as CanvasImageSource, cx - w / 2, cy - hgt / 2, w, hgt); return true;
    };
    // hearts
    for (let i = 0; i < Math.max(TUNING.playerHp, sim.hp); i++) {
      const cx = x0 + i * 30 * s + 12 * s, cy = y0 + 12 * s;
      if (!icon(i < sim.hp ? UI.heart : UI.heartEmpty, cx, cy, 24 * s)) heart(g, cx, cy, 12 * s, i < sim.hp ? C.red : '#3a2a4a');
    }
    // shells
    for (let i = 0; i < TUNING.shellsLoadedMax; i++) if (!icon(i < sim.loaded ? UI.shell : UI.shellSpent, x0 + i * 22 * s + 7 * s, y0 + 50 * s, 30 * s)) shell(g, x0 + i * 22 * s, y0 + 34 * s, s, i < sim.loaded);
    label(g, `x${sim.spare}`, x0 + 50 * s, y0 + 52 * s, 20 * s, C.white);
    if (sim.loaded === 0 && sim.running) { const on = Math.floor(t * 6) % 2 === 0; label(g, sim.spare > 0 ? 'RELOAD!' : 'NO SHELLS!', x0 + 100 * s, y0 + 52 * s, 22 * s, on ? C.red : C.gold); }
    // gifts
    if (!icon(UI.gift, x0 + 12 * s, y0 + 84 * s, 28 * s)) { g.save(); g.translate(x0 + 12 * s, y0 + 84 * s); I.gift(g, 40 * s, 0, 0); g.restore(); }
    label(g, `x${sim.gifts}${sim.present ? ' +1' : ''}`, x0 + 30 * s, y0 + 92 * s, 20 * s, C.gold);
    // Santa's Little Helper: six rounds, in the elf's colour
    if (sim.elf.on) {
      const ey = y0 + 118 * s;
      label(g, 'ELF', x0, ey + 6 * s, 16 * s, '#2fd4d0');
      // speedloader hot loads: those rounds glow orange
      for (let i = 0; i < Math.min(sim.elf.hot, sim.elf.loaded); i++) {
        const gx = x0 + 42 * s + i * 13 * s, gr = g.createRadialGradient(gx, ey, 0, gx, ey, 13 * s);
        gr.addColorStop(0, `rgba(255,140,30,${0.75 + Math.sin(t * 10 + i) * 0.2})`); gr.addColorStop(1, 'rgba(255,140,30,0)');
        g.fillStyle = gr; g.fillRect(gx - 13 * s, ey - 13 * s, 26 * s, 26 * s);
      }
      for (let i = 0; i < TUNING.elfCylinder; i++) if (!icon(i < sim.elf.loaded ? UI.bullet : UI.casing, x0 + 42 * s + i * 13 * s, ey, 22 * s)) {
        g.fillStyle = i < sim.elf.loaded ? C.gold : '#555'; g.fillRect(x0 + 36 * s + i * 13 * s, ey - 9 * s, 8 * s, 18 * s);
      }
      if (sim.elf.reloadT > 0) label(g, 'RELOADING', x0 + 124 * s, ey + 6 * s, 14 * s, '#2fd4d0');
      else if (sim.elf.hot > 0) label(g, 'HOT LOADS', x0 + 124 * s, ey + 6 * s, 14 * s, '#ff8c1e');
    }
    // chimneys + timer (right)
    const st = sim.stats;
    labelR(g, `${sim.chapter.title}`, w - 72, y0 + 16 * s, 16 * s, C.cyan);
    if (st.chimneysTotal) labelR(g, `CHIMNEYS ${st.chimneys}/${st.chimneysTotal}`, w - 72, y0 + 38 * s, 18 * s, C.gold);
    labelR(g, fmtTime(sim.time), w - 72, y0 + 60 * s, 18 * s, C.white);
    this.comboMeter(g, sim, w - 72, y0 + 92 * s, s, t);
  }

  /** COMBO xN under the timer once a chain gets going, with the time it has left draining underneath. */
  private comboMeter(g: G, sim: Sim, xr: number, y: number, s: number, t: number) {
    if (sim.combo !== this.comboShown) { if (sim.combo > this.comboShown) this.comboPop = 1; this.comboShown = sim.combo; }
    if (sim.combo < 3) return;
    const n = sim.combo, hot = n >= 10, k = 1 + this.comboPop * 0.35;
    const color = hot ? (Math.floor(t * 8) % 2 ? C.gold : C.red) : n >= 6 ? C.pink : C.gold;
    g.save(); g.translate(xr, y); g.scale(k, k);
    labelR(g, `COMBO x${n}`, 0, 0, 24 * s, color);
    const bw = 104 * s, left = Math.max(0, Math.min(1, sim.comboT / TUNING.comboWindow));
    g.fillStyle = C.ink; g.fillRect(-bw - 2 * s, 6 * s, bw + 4 * s, 9 * s);
    g.fillStyle = left < 0.3 ? C.red : color; g.fillRect(-bw, 8 * s, bw * left, 5 * s);
    g.restore();
  }

  private drawMultis(g: G, w: number, h: number, s: number, t: number) {
    const NAMES = ['', '', 'DOUBLE TAP!', 'TRIPLE SLEIGH!', 'QUAD SQUAD!', 'FIVE GOLDEN KILLS!'];
    for (const m of this.multis) {
      const name = NAMES[m.n] ?? 'SLEIGHAUGHTER!';
      const fill = m.n >= 5 ? C.red : m.n === 4 ? C.pink : m.n === 3 ? '#ff8c1e' : C.gold;
      const pop = m.t < 0.1 ? 0.4 + m.t * 9 : m.t < 0.2 ? 1.3 - (m.t - 0.1) * 3 : 1;
      const a = m.t > 1.15 ? 1 - (m.t - 1.15) / 0.35 : 1;
      const fs = Math.round((m.n >= 4 ? 52 : 44) * s);
      g.font = `${fs}px ${FONT}`;
      const tw = g.measureText(name).width;
      const R = tw / 2 + 34 * s, Ry = fs * 1.25;
      // keep the whole burst on screen, and rising a touch as it hangs there
      const x = Math.max(R + 8 * s, Math.min(w - R - 8 * s, m.x));
      // the burst floats just above the fallen heads (so it never sits under the sight), rising as it hangs
      const y = Math.max(Ry * 1.2 + 70 * s, Math.min(h - Ry - 90 * s, m.y - Ry * 1.25)) - m.t * 18 * s;
      g.save(); g.translate(x, y); g.rotate(m.rot); g.scale(pop, pop); g.globalAlpha = Math.max(0, a);
      // starburst: ink shadow, then the colour, spikes wobbling a little
      const spikes = 18;
      const burst = (ox: number, oy: number, grow: number) => {
        g.beginPath();
        for (let i = 0; i <= spikes * 2; i++) {
          const ang = (i / (spikes * 2)) * Math.PI * 2, out = i % 2 === 0 ? 1.18 + Math.sin(i * 2.3 + t * 9) * 0.05 : 0.88;
          const px = ox + Math.cos(ang) * R * out * grow, py = oy + Math.sin(ang) * Ry * out * grow;
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.closePath();
      };
      burst(6 * s, 7 * s, 1); g.fillStyle = C.ink; g.fill();
      burst(0, 0, 1); g.fillStyle = fill; g.fill(); g.lineWidth = 5 * s; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke();
      g.save(); burst(0, 0, 0.98); g.clip(); halftone(g, -R * 1.3, -Ry * 1.3, R * 2.6, Ry * 2.6, 'rgba(0,0,0,0.16)', 7 * s); g.restore();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8 * s; g.strokeStyle = C.ink; g.strokeText(name, 0, -4 * s);
      g.fillStyle = C.white; g.fillText(name, 0, -4 * s);
      const sub = `${m.n} IN ONE SHOT${m.heads >= 2 ? ` · ${m.heads} HEADS` : ''}  +${m.pts}`;
      g.font = `${Math.round(19 * s)}px ${FONT}`;
      g.lineWidth = 5 * s; g.strokeText(sub, 0, fs * 0.62); g.fillStyle = C.gold; g.fillText(sub, 0, fs * 0.62);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  private bossBar(g: G, sim: Sim, w: number, s: number) {
    const b = sim.boss!;
    const bw = Math.min(w * 0.5, 520 * s), x = (w - bw) / 2, y = 16 * s;
    comicBox(g, x - 6 * s, y - 4 * s, bw + 12 * s, 30 * s, C.ink, 3);
    g.fillStyle = '#3a0a1a'; g.fillRect(x, y + 2 * s, bw, 18 * s);
    g.fillStyle = b.kind === 'jesus' ? C.green : b.kind === 'chad' || b.kind === 'gangrene' ? C.pink : C.red; g.fillRect(x, y + 2 * s, bw * (b.hp / b.maxHp), 18 * s);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y + 2 * s, bw * (b.hp / b.maxHp), 5 * s);
    label(g, sim.chapter.bossName, x + 4 * s, y + 44 * s, 20 * s, C.white);
  }

  private lanes(g: G, sim: Sim, w: number, h: number, s: number) {
    const danger = new Set<number>();
    const b = sim.boss!;
    if (b.state === 'chargeWarn') danger.add(b.lane);
    if (b.state === 'specialWarn') for (const l of b.danger ?? []) danger.add(l);
    for (const p of sim.projectiles) danger.add(p.lane);
    for (const m of sim.marks) if (m.row === 0 && m.state !== 'down') danger.add(m.lane);
    const y = h - 26 * s;
    for (let l = 0; l < 3; l++) {
      const x = w / 2 + (l - 1) * 36 * s;
      g.fillStyle = danger.has(l) ? C.red : l === sim.lane ? C.gold : 'rgba(255,255,255,0.25)';
      g.strokeStyle = C.ink; g.lineWidth = 3;
      g.beginPath(); g.roundRect(x - 14 * s, y - 8 * s, 28 * s, 16 * s, 5 * s); g.fill(); g.stroke();
    }
    if (danger.has(sim.lane)) label(g, 'MOVE!  A / D', w / 2 - 50 * s, y - 18 * s, 18 * s, C.red);
  }

  private drawPanels(g: G, s: number) {
    for (const p of this.panels) {
      const k = Math.min(1, p.t / 0.12), out = p.t > 0.85 ? 1 - (p.t - 0.85) / 0.25 : 1;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(k * (1 + (1 - k) * 0.5), k);
      g.globalAlpha = Math.max(0, out);
      g.font = `${Math.round(40 * s)}px ${FONT}`;
      const tw = g.measureText(p.text).width + 34 * s, th = 58 * s;
      comicBox(g, -tw / 2, -th / 2, tw, th, p.color, 5);
      halftone(g, -tw / 2, -th / 2, tw, th, 'rgba(0,0,0,0.18)', 6 * s);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6 * s; g.strokeStyle = C.ink; g.strokeText(p.text, 0, 3 * s);
      g.fillStyle = C.white; g.fillText(p.text, 0, 3 * s);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  private drawStamps(g: G, w: number, h: number, s: number) {
    for (const st of this.stamps) {
      const k = st.t < 0.15 ? 1.6 - st.t * 4 : 1;
      const a = st.t > 1.4 ? 1 - (st.t - 1.4) / 0.4 : 1;
      g.save(); g.translate(w / 2, h * 0.36); g.rotate(-0.12); g.scale(k, k); g.globalAlpha = Math.max(0, a);
      g.font = `${Math.round(84 * s)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 12 * s; g.strokeStyle = C.ink; g.strokeText(st.text, 0, 0);
      g.fillStyle = st.color; g.fillText(st.text, 0, 0);
      if (st.sub) { g.font = `${Math.round(28 * s)}px ${FONT}`; g.lineWidth = 6 * s; g.strokeText(st.sub, 0, 56 * s); g.fillStyle = C.white; g.fillText(st.sub, 0, 56 * s); }
      g.restore();
    }
    g.globalAlpha = 1;
  }

  private drawCaptions(g: G, sim: Sim, w: number, _h: number, s: number) {
    // One slim subtitle strip at the top centre, between the hearts and the chapter info
    // (pushed below the boss bar in boss fights). Only the newest line shows.
    const c = this.captions[this.captions.length - 1];
    if (!c) return;
    const alive = !!c.who;
    const fs = Math.round(14 * s);
    const maxW = Math.min(w - 2 * 190 * s, 520 * s, w * 0.56);
    g.font = `bold ${fs}px ${BODY}`;
    const who = c.who ? c.who : 'SANTA';
    g.font = `${Math.round(13 * s)}px ${FONT}`;
    const tagW = g.measureText(who).width + 12 * s;
    g.font = `bold ${fs}px ${BODY}`;
    const lines = wrap(g, c.text, maxW - tagW - 22 * s).slice(0, 2);
    const bh = lines.length * fs * 1.2 + 14 * s;
    const bw = Math.min(maxW, tagW + 22 * s + Math.max(...lines.map((l) => g.measureText(l.replace(/\{beep\}/g, '#@$%!')).width + (l.split('{beep}').length - 1) * 8)));
    const x = (w - bw) / 2;
    const y = sim.boss && sim.phase === 'boss' ? 72 * s : 12 * s;
    const k = Math.min(1, c.t / 0.15);
    g.save(); g.globalAlpha = (c.t > c.dur - 0.3 ? Math.max(0, (c.dur - c.t) / 0.3) : 1) * 0.94;
    g.translate(0, (1 - k) * -14 * s);
    comicBox(g, x, y, bw, bh, c.zombie ? '#d8ffb0' : alive ? '#bff6ff' : '#fff2a8', 3);
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillStyle = c.zombie ? '#2f7a12' : alive ? C.pink : C.red; g.font = `${Math.round(13 * s)}px ${FONT}`;
    g.fillText(who, x + 9 * s, y + 8 * s);
    g.font = `bold ${fs}px ${BODY}`;
    lines.forEach((ln, i) => drawBleeped(g, ln, x + 9 * s + tagW, y + 7 * s + i * fs * 1.2, fs));
    g.restore();
  }

  private drawToasts(g: G, w: number, h: number, s: number) {
    this.toasts.forEach((t, i) => {
      g.globalAlpha = t.t > 1.2 ? 1 - (t.t - 1.2) / 0.4 : 1;
      label(g, t.text, w / 2 - g.measureText(t.text).width / 2, h * 0.58 - i * 30 * s - t.t * 20 * s, 24 * s, C.gold, true);
    });
    g.globalAlpha = 1;
  }

  private drawBanner(g: G, w: number, h: number, s: number) {
    const b = this.bossBanner!;
    const k = Math.min(1, b.t / 0.25), out = b.t > 2.6 ? (b.t - 2.6) / 0.4 : 0;
    const x = -w + (w * k) + w * out;
    g.save(); g.translate(x, 0);
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(0, h * 0.3); g.lineTo(w, h * 0.26); g.lineTo(w, h * 0.5); g.lineTo(0, h * 0.54); g.fill();
    g.fillStyle = C.red; g.beginPath(); g.moveTo(0, h * 0.31); g.lineTo(w, h * 0.27); g.lineTo(w, h * 0.285); g.lineTo(0, h * 0.325); g.fill();
    halftone(g, 0, h * 0.3, w, h * 0.24, 'rgba(255,35,64,0.25)', 8 * s);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.round(90 * s)}px ${FONT}`; g.lineWidth = 10 * s; g.strokeStyle = C.ink;
    g.fillStyle = C.white; g.strokeText(b.name, w / 2, h * 0.39); g.fillText(b.name, w / 2, h * 0.39);
    g.font = `${Math.round(30 * s)}px ${FONT}`; g.fillStyle = C.gold; g.fillText(b.tag, w / 2, h * 0.47);
    g.restore();
  }

  private reticle(g: G, sim: Sim, input: Input, s: number, t: number) {
    if (!sim.running) return;
    if (sim.elf.on && input.elf.on) {
      const ex = input.elf.x, ey = input.elf.y, er = TUNING.spread * sim.view.h * 0.45;
      g.lineWidth = 5 * s; g.strokeStyle = C.ink; g.beginPath(); g.arc(ex, ey, er, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2.5 * s; g.strokeStyle = '#2fd4d0'; g.stroke();
      for (const a of [0, 1, 2, 3]) {
        const ang = a * Math.PI / 2 - t * 0.8;
        g.lineWidth = 3 * s; g.strokeStyle = '#2fd4d0';
        g.beginPath(); g.moveTo(ex + Math.cos(ang) * (er + 3 * s), ey + Math.sin(ang) * (er + 3 * s)); g.lineTo(ex + Math.cos(ang) * (er + 11 * s), ey + Math.sin(ang) * (er + 11 * s)); g.stroke();
      }
      tag(g, 'ELF', ex, ey + er + 16 * s, 11 * s, '#2fd4d0', C.ink);
    }
    const show = input.hasPointer && !input.touchMode;
    const flashT = sim.view ? 0 : 0;
    void flashT;
    if (!show) return;
    const x = input.x, y = input.y;
    if (input.weapon === 'gift') {
      g.save(); g.translate(x, y); g.rotate(Math.sin(t * 4) * 0.1); I.gift(g, 50 * s, 0, 0); g.restore();
      tag(g, 'GIFT CANNON', x, y + 30 * s, 12 * s, C.gold, C.ink);
      return;
    }
    const r = TUNING.spread * sim.view.h;
    const ret = this.art(UI.reticle);
    if (ret) {
      // painted reticle: about 7.5% of the screen height, never bigger than 66 px (it was 13%: too big on laptops)
      const d = Math.min(Math.max(r * 1.7, 38), 66);
      g.save(); g.translate(x, y); g.rotate(t * 0.4);
      g.drawImage(ret as CanvasImageSource, -d / 2, -d / 2, d, d);
      g.restore();
      return;
    }
    g.lineWidth = 5 * s; g.strokeStyle = C.ink;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.5 * s; g.strokeStyle = C.red; g.stroke();
    for (const a of [0, 1, 2, 3]) {
      const ang = a * Math.PI / 2 + t * 0.6;
      const x1 = x + Math.cos(ang) * (r + 4 * s), y1 = y + Math.sin(ang) * (r + 4 * s);
      const x2 = x + Math.cos(ang) * (r + 14 * s), y2 = y + Math.sin(ang) * (r + 14 * s);
      g.lineWidth = 6 * s; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.lineWidth = 3 * s; g.strokeStyle = C.white; g.stroke();
    }
    g.fillStyle = C.red; g.beginPath(); g.arc(x, y, 2.5 * s, 0, Math.PI * 2); g.fill();
  }

  private buttons(g: G, input: Input, s: number) {
    for (const b of input.buttons) {
      if (!b.visible) continue;
      const pi = b.id === 'pause' ? this.art(UI.pause) : undefined;
      if (pi) { g.drawImage(pi as CanvasImageSource, b.x - b.r * 1.1, b.y - b.r * 1.1, b.r * 2.2, b.r * 2.2); continue; }
      const active = b.id === 'gift' && input.weapon === 'gift';
      g.globalAlpha = 0.85;
      g.fillStyle = active ? C.gold : b.id === 'interact' ? C.gold : 'rgba(26,15,51,0.75)';
      g.strokeStyle = C.ink; g.lineWidth = 4;
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.lineWidth = 2; g.strokeStyle = active ? C.ink : C.white; g.beginPath(); g.arc(b.x, b.y, b.r - 5, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
      if (b.id === 'gift') { g.save(); g.translate(b.x, b.y + b.r * 0.15); I.gift(g, b.r * 1.3, 0, 0); g.restore(); }
      const fs = b.id === 'interact' ? Math.round(13 * s) : b.id === 'pause' ? Math.round(18 * s) : Math.round(15 * s);
      g.font = `${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = active || b.id === 'interact' ? C.ink : C.white;
      const txt = b.id === 'gift' ? (active ? 'GIFT ON' : 'GIFT') : b.label;
      g.fillText(txt, b.x, b.id === 'gift' ? b.y + b.r * 0.62 : b.y);
    }
  }
}

// ---------------------------------------------------------------- drawing helpers

export function comicBox(g: G, x: number, y: number, w: number, h: number, fill: string, ink = 4) {
  g.fillStyle = C.ink; g.fillRect(x + ink * 1.5, y + ink * 1.5, w, h);
  g.fillStyle = fill; g.fillRect(x, y, w, h);
  g.lineWidth = ink; g.strokeStyle = C.ink; g.strokeRect(x, y, w, h);
}

export function halftone(g: G, x: number, y: number, w: number, h: number, color: string, step: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = color;
  for (let yy = y; yy < y + h; yy += step) for (let xx = x + ((yy / step) % 2) * step / 2; xx < x + w; xx += step) { g.beginPath(); g.arc(xx, yy, step * 0.28, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

function label(g: G, text: string, x: number, y: number, size: number, color: string, center = false) {
  g.font = `${Math.round(size)}px ${FONT}`; g.textAlign = center ? 'center' : 'left'; g.textBaseline = 'alphabetic';
  g.lineWidth = Math.max(3, size * 0.22); g.strokeStyle = C.ink; g.lineJoin = 'round';
  g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}
function labelR(g: G, text: string, x: number, y: number, size: number, color: string) {
  g.font = `${Math.round(size)}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.lineWidth = Math.max(3, size * 0.22); g.strokeStyle = C.ink; g.lineJoin = 'round';
  g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}
function tag(g: G, text: string, x: number, y: number, size: number, bg: string, fg: string) {
  g.font = `${Math.round(size)}px ${FONT}`;
  const tw = g.measureText(text).width + size;
  comicBox(g, x - tw / 2, y - size * 0.8, tw, size * 1.5, bg, 2.5);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
function heart(g: G, x: number, y: number, r: number, color: string) {
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  g.fillStyle = color; g.fill(); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x - r * 0.45, y - r * 0.35, r * 0.2, 0, Math.PI * 2); g.fill();
}
function shell(g: G, x: number, y: number, s: number, full: boolean) {
  g.lineWidth = 3; g.strokeStyle = C.ink;
  g.fillStyle = full ? C.red : '#3a2a4a'; g.fillRect(x, y, 14 * s, 26 * s); g.strokeRect(x, y, 14 * s, 26 * s);
  g.fillStyle = full ? C.gold : '#5a4a6a'; g.fillRect(x, y + 20 * s, 14 * s, 8 * s); g.strokeRect(x, y + 20 * s, 14 * s, 8 * s);
}

export function wrap(g: G, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (g.measureText(test.replace(/\{beep\}/g, '#@$%!')).width > maxW && cur) { out.push(cur); cur = w; } else cur = test;
  }
  if (cur) out.push(cur);
  return out;
}

/** Text with {beep} rendered as a black censor bar holding a red grawlix. */
export function drawBleeped(g: G, text: string, x: number, y: number, fs: number) {
  const parts = text.split('{beep}');
  g.textAlign = 'left'; g.textBaseline = 'top';
  let cx = x;
  parts.forEach((p, i) => {
    g.fillStyle = C.ink; g.fillText(p, cx, y);
    cx += g.measureText(p).width;
    if (i < parts.length - 1) {
      const gw = g.measureText('#@$%!').width + 8;
      g.fillStyle = C.ink; g.fillRect(cx, y - 2, gw, fs + 4);
      g.fillStyle = C.red; g.fillText('#@$%!', cx + 4, y);
      cx += gw;
    }
  });
}
