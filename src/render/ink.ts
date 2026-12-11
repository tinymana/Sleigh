// Inked character + prop painters. Colorful noir: flat fills, hard two-tone
// shadows, heavy black outlines. All coordinates are local world units with the
// origin at the feet and +y up; `k` is screen px per world unit.
import { PALETTE as C } from '../config';
import type { Zombie, Survivor } from '../game/types';

export type G = CanvasRenderingContext2D;

export function lw(k: number) { return Math.max(1.3, Math.min(5, k * 0.045)); }

export function poly(g: G, k: number, pts: number[], fill: string | null, stroke = true, width?: number) {
  g.beginPath();
  g.moveTo(pts[0] * k, -pts[1] * k);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * k, -pts[i + 1] * k);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = width ?? lw(k); g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke(); }
}

export function ell(g: G, k: number, cx: number, cy: number, rx: number, ry: number, fill: string | null, stroke = true, rot = 0) {
  g.beginPath();
  g.ellipse(cx * k, -cy * k, Math.max(0.1, rx * k), Math.max(0.1, ry * k), rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw(k); g.strokeStyle = C.ink; g.stroke(); }
}

export function line(g: G, k: number, pts: number[], color: string, width: number) {
  g.beginPath();
  g.moveTo(pts[0] * k, -pts[1] * k);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * k, -pts[i + 1] * k);
  g.lineWidth = Math.max(1, width * k); g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}

const WIGS = ['#ff3ea5', '#ffe14a', '#8a4cff', '#2ee6ff'];
const GOWNS = ['#d6158a', '#2a9d8f', '#ffb000', '#6a2cff'];
const SKINS_ALIVE = ['#f2b48a', '#c98a5e', '#8d5a3b', '#f6d0b0'];

interface Rig {
  skin: string; skinShade: string; eye: string; alive: boolean;
  walk: number; attack: boolean; scared: boolean; wave: boolean;
  armsLost: number; headless: boolean; flash: boolean; look: number; id: number;
}

function legs(g: G, k: number, r: Rig, pants: string, shoe: string) {
  const s = Math.sin(r.walk * 7) * 0.06;
  poly(g, k, [-0.24, 0.85, -0.03, 0.85, -0.05 + s, 0.06, -0.24 + s, 0.06], pants);
  poly(g, k, [0.03, 0.85, 0.24, 0.85, 0.24 - s, 0.06, 0.05 - s, 0.06], pants);
  poly(g, k, [0.03, 0.85, 0.12, 0.85, 0.1 - s, 0.06, 0.05 - s, 0.06], 'rgba(0,0,0,0.25)', false);
  poly(g, k, [-0.28 + s, 0.08, -0.03 + s, 0.08, -0.02 + s, 0, -0.3 + s, 0], shoe);
  poly(g, k, [0.03 - s, 0.08, 0.28 - s, 0.08, 0.3 - s, 0, 0.02 - s, 0], shoe);
}

function arm(g: G, k: number, r: Rig, side: -1 | 1, sleeve: string) {
  const sx = 0.25 * side, sy = 1.36;
  let hx: number, hy: number;
  if (r.attack) { hx = 0.52 * side; hy = 1.75; }
  else if (r.scared) { hx = 0.42 * side; hy = 1.85; }
  else if (r.wave) { hx = (side > 0 ? 0.55 : 0.3) * side; hy = side > 0 ? 1.95 + Math.sin(r.walk * 10) * 0.08 : 1.1; }
  else { hx = 0.46 * side; hy = 1.28 + Math.sin(r.walk * 7 + side) * 0.04; }
  const lost = side < 0 ? r.armsLost & 1 : r.armsLost & 2;
  if (lost) {
    poly(g, k, [sx - 0.06, sy + 0.05, sx + 0.08 * side, sy + 0.03, sx + 0.1 * side, sy - 0.12, sx - 0.04, sy - 0.1], sleeve);
    ell(g, k, sx + 0.04 * side, sy - 0.12, 0.07, 0.04, C.blood);
    return;
  }
  const ex = (sx + hx) / 2 + 0.05 * side, ey = (sy + hy) / 2 - 0.05;
  const w = 0.075;
  poly(g, k, [sx - w, sy + w, sx + w, sy - w, ex + w, ey - w, ex - w, ey + w], sleeve);
  poly(g, k, [ex - w * 0.9, ey + w * 0.9, ex + w * 0.9, ey - w * 0.9, hx + w * 0.8, hy - w * 0.8, hx - w * 0.8, hy + w * 0.8], r.alive ? sleeve : r.skin);
  ell(g, k, hx, hy, 0.085, 0.085, r.skin);
  if (!r.alive) for (const f of [-1, 0, 1]) line(g, k, [hx + f * 0.05, hy + 0.06, hx + f * 0.07, hy + 0.14], C.ink, 0.025);
}

function head(g: G, k: number, r: Rig, hair: (front: boolean) => void) {
  if (r.headless) {
    poly(g, k, [-0.08, 1.4, 0.08, 1.4, 0.07, 1.5, -0.07, 1.5], r.skin);
    ell(g, k, 0, 1.5, 0.08, 0.035, C.blood);
    ell(g, k, 0.01, 1.5, 0.025, 0.02, C.white, false);
    for (let i = 0; i < 4; i++) ell(g, k, (i - 1.5) * 0.04, 1.56 + ((r.walk * 9 + i * 0.7) % 1) * 0.25, 0.03, 0.03, C.red, false);
    return;
  }
  hair(false);
  poly(g, k, [-0.06, 1.38, 0.06, 1.38, 0.06, 1.46, -0.06, 1.46], r.skinShade);
  ell(g, k, 0, 1.63, 0.18, 0.21, r.skin);
  // hard shadow crescent
  g.save(); g.beginPath(); g.ellipse(0, -1.63 * k, 0.18 * k, 0.21 * k, 0, 0, Math.PI * 2); g.clip();
  ell(g, k, 0.12, 1.58, 0.13, 0.22, r.skinShade, false);
  g.restore();
  g.lineWidth = lw(k); g.strokeStyle = C.ink; g.beginPath(); g.ellipse(0, -1.63 * k, 0.18 * k, 0.21 * k, 0, 0, Math.PI * 2); g.stroke();
  // eyes
  for (const s of [-1, 1]) {
    ell(g, k, s * 0.07, 1.67, 0.045, r.alive ? 0.04 : 0.05, r.alive ? C.white : r.eye);
    ell(g, k, s * 0.07 + (r.alive ? 0 : 0.01), 1.665, 0.015, 0.02, r.alive ? C.ink : '#2a0a0a', false);
    line(g, k, [s * 0.12, 1.73 + (r.alive && r.scared ? 0.02 : 0), s * 0.03, 1.72 - (r.alive ? 0 : 0.03)], C.ink, 0.025);
  }
  // mouth
  if (r.alive) {
    if (r.scared) ell(g, k, 0, 1.52, 0.05, 0.05, '#3a0610');
    else poly(g, k, [-0.07, 1.54, 0.07, 1.54, 0.04, 1.5, -0.04, 1.5], '#3a0610');
    if (r.look === 1) { line(g, k, [-0.06, 1.545, 0.06, 1.545], C.red, 0.03); for (const s of [-1, 1]) line(g, k, [s * 0.1, 1.7, s * 0.13, 1.73], C.ink, 0.015); }
  } else {
    ell(g, k, 0, 1.51, 0.07, r.attack ? 0.08 : 0.055, '#3a0610');
    poly(g, k, [-0.05, 1.55, -0.03, 1.52, -0.01, 1.55], C.white, false);
    poly(g, k, [0.02, 1.55, 0.035, 1.52, 0.05, 1.55], C.white, false);
    ell(g, k, -0.1, 1.76, 0.03, 0.02, r.skinShade, false);
    line(g, k, [0.13, 1.58, 0.1, 1.5], C.bloodDark, 0.02);
  }
  hair(true);
}

/** Paint a zombie or a living survivor in local coords. */
export function person(g: G, k: number, o: { look: number; id: number; walk: number; attack?: boolean; scared?: boolean; wave?: boolean; armsLost?: number; headless?: boolean; flash?: boolean; alive?: boolean }) {
  const alive = !!o.alive;
  const r: Rig = {
    skin: alive ? SKINS_ALIVE[o.id % 4] : C.zombie, skinShade: alive ? '#a8684a' : C.zombieShade, eye: '#eaff4a', alive,
    walk: o.walk, attack: !!o.attack, scared: !!o.scared, wave: !!o.wave, armsLost: o.armsLost ?? 0, headless: !!o.headless,
    flash: !!o.flash, look: o.look, id: o.id,
  };
  // ground shadow
  ell(g, k, 0, 0, 0.45, 0.08, 'rgba(10,0,30,0.45)', false);
  const sway = alive ? 0 : Math.sin(o.walk * 3.5) * 0.04;
  g.save(); g.rotate(sway);
  const look = o.look;
  let sleeve = '#cccccc';
  let hair: (front: boolean) => void = () => {};
  if (look === 1) {
    // drag queen: gown to the floor, huge wig
    const wig = alive ? '#ffd23a' : WIGS[o.id % 4];
    const gown = alive ? '#ffb000' : GOWNS[o.id % 4];
    poly(g, k, [-0.18, 0.08, -0.05, 0.08, -0.06, 0, -0.2, 0], C.ink);
    poly(g, k, [0.05, 0.08, 0.18, 0.08, 0.2, 0, 0.06, 0], C.ink);
    poly(g, k, [-0.28, 1.4, 0.28, 1.4, 0.22, 0.95, 0.4, 0.12, -0.4, 0.12, -0.22, 0.95], gown);
    poly(g, k, [0.06, 1.4, 0.28, 1.4, 0.22, 0.95, 0.4, 0.12, 0.12, 0.12], 'rgba(0,0,0,0.25)', false);
    for (let i = 0; i < 14; i++) ell(g, k, ((i * 37) % 60) / 100 - 0.3, 0.2 + ((i * 53) % 110) / 100, 0.012, 0.012, i % 2 ? C.white : C.gold, false);
    sleeve = gown;
    hair = (front) => {
      if (!front) { ell(g, k, 0, 1.75, 0.34, 0.42, wig); ell(g, k, 0.15, 1.7, 0.16, 0.34, 'rgba(0,0,0,0.18)', false); }
      else { poly(g, k, [-0.2, 1.8, -0.05, 1.95, 0.2, 1.84, 0.2, 1.74, 0.05, 1.8, -0.18, 1.72], wig); }
    };
  } else {
    let pants = '#2a2a3a', shoe = C.ink, top = '#ffffff';
    if (look === 0) { pants = '#1fb6d6'; top = '#f4f0ff'; shoe = '#ff3ea5'; sleeve = alive ? '#f2b48a' : C.zombie; }
    if (look === 2) { pants = '#1a1a22'; top = '#1a1a22'; sleeve = r.skin; }
    if (look === 3) { pants = C.red; top = C.red; sleeve = C.red; }
    if (look === 4) { pants = '#3a1a5a'; top = '#5a2a8a'; sleeve = '#5a2a8a'; }
    if (look === 4) poly(g, k, [-0.3, 1.42, 0.3, 1.42, 0.34, 0.1, -0.34, 0.1], top);
    else legs(g, k, r, pants, shoe);
    if (look !== 4) {
      poly(g, k, [-0.27, 1.42, 0.27, 1.42, 0.23, 0.82, -0.23, 0.82], look === 0 || look === 2 ? r.skin : top);
      if (look === 0) { poly(g, k, [-0.2, 1.3, 0.2, 1.3, 0.22, 0.84, -0.22, 0.84], top); line(g, k, [-0.14, 1.3, -0.12, 1.42], C.pink, 0.04); line(g, k, [0.14, 1.3, 0.12, 1.42], C.pink, 0.04); }
      if (look === 2) {
        poly(g, k, [-0.27, 1.42, -0.1, 1.42, -0.12, 0.84, -0.23, 0.84], top);
        poly(g, k, [0.27, 1.42, 0.1, 1.42, 0.12, 0.84, 0.23, 0.84], top);
        line(g, k, [-0.1, 1.2, 0.1, 1.2], '#c0c0d0', 0.035);
        for (const x of [-0.18, 0.18]) ell(g, k, x, 1.36, 0.015, 0.015, '#e0e0f0', false);
      }
      if (look === 3) { poly(g, k, [-0.24, 0.98, 0.24, 0.98, 0.24, 0.9, -0.24, 0.9], C.ink); poly(g, k, [-0.04, 0.99, 0.04, 0.99, 0.04, 0.89, -0.04, 0.89], C.gold); poly(g, k, [-0.03, 1.42, 0.03, 1.42, 0.03, 1.0, -0.03, 1.0], C.white, false); }
      poly(g, k, [0.08, 1.42, 0.27, 1.42, 0.23, 0.82, 0.1, 0.82], 'rgba(0,0,0,0.25)', false);
    } else {
      poly(g, k, [-0.1, 1.42, 0.1, 1.42, 0.05, 1.32, -0.05, 1.32], C.white);
      poly(g, k, [0.06, 1.42, 0.3, 1.42, 0.34, 0.1, 0.12, 0.1], 'rgba(0,0,0,0.25)', false);
    }
    if (!alive && look !== 4) { ell(g, k, -0.1, 1.05, 0.05, 0.07, C.blood, false); ell(g, k, 0.12, 1.2, 0.03, 0.05, C.bloodDark, false); }
    hair = (front) => {
      if (!front) return;
      if (look === 0) poly(g, k, [-0.18, 1.72, -0.12, 1.88, 0.08, 1.9, 0.2, 1.76, 0.12, 1.8, -0.05, 1.78], '#2a1a0a');
      if (look === 2) { poly(g, k, [-0.22, 1.78, 0.22, 1.78, 0.18, 1.9, -0.18, 1.9], C.ink); poly(g, k, [-0.24, 1.78, 0.28, 1.78, 0.3, 1.74, -0.2, 1.74], C.ink); line(g, k, [-0.08, 1.55, 0.08, 1.55], '#2a1a0a', 0.04); }
      if (look === 3) {
        poly(g, k, [-0.2, 1.76, 0.2, 1.76, 0.05, 2.05, 0.3, 1.95], C.red);
        ell(g, k, 0.3, 1.95, 0.06, 0.06, C.white);
        poly(g, k, [-0.21, 1.79, 0.21, 1.79, 0.21, 1.72, -0.21, 1.72], C.white);
        poly(g, k, [-0.16, 1.58, 0.16, 1.58, 0.12, 1.36, 0.02, 1.3, -0.12, 1.4], C.white); // fake beard, askew
      }
      if (look === 4) poly(g, k, [-0.18, 1.7, -0.16, 1.8, 0.16, 1.8, 0.18, 1.7, 0.12, 1.76, -0.12, 1.76], '#b8b0c8');
    };
  }
  arm(g, k, r, -1, sleeve);
  arm(g, k, r, 1, sleeve);
  head(g, k, r, hair);
  g.restore();
  if (o.flash) { g.globalAlpha = 0.55; ell(g, k, 0, 1.0, 0.45, 0.95, C.white, false); g.globalAlpha = 1; }
}

export function zombieOpts(z: Zombie, reduced: boolean) {
  return {
    look: z.look, id: z.id, walk: z.walkT, attack: z.state === 'attack' && z.attackT > 0,
    armsLost: reduced ? 0 : z.armsLost, headless: reduced ? false : z.headless, flash: z.hitFlash > 0,
  };
}

export function survivorOpts(s: Survivor, t: number) {
  return { look: s.look, id: s.name.length, walk: t, alive: true, scared: s.state === 'danger', wave: s.state === 'saved' };
}

// ---------------------------------------------------------------- bosses

export function rudolph(g: G, k: number, o: { walk: number; state: string; flash: boolean; t: number; phase: number }) {
  const charge = o.state === 'chargeWarn' || o.state === 'charge';
  const stunned = o.state === 'stunned';
  const bob = Math.sin(o.walk * 6) * 0.06;
  const fur = '#8a5a3a', furD = '#5e3a22', rot = '#6f9a3a';
  ell(g, k, 0, 0, 1.4, 0.25, 'rgba(10,0,30,0.5)', false);
  // legs
  for (const x of [-0.7, -0.35, 0.35, 0.7]) {
    const s = Math.sin(o.walk * 8 + x * 4) * 0.05;
    poly(g, k, [x - 0.1, 1.2, x + 0.1, 1.2, x + 0.08 + s, 0.12, x - 0.08 + s, 0.12], x > 0 ? furD : fur);
    poly(g, k, [x - 0.11 + s, 0.14, x + 0.11 + s, 0.14, x + 0.12 + s, 0, x - 0.12 + s, 0], C.ink);
  }
  // body
  ell(g, k, 0, 1.45 + bob, 0.95, 0.55, fur);
  g.save(); g.beginPath(); g.ellipse(0, -(1.45 + bob) * k, 0.95 * k, 0.55 * k, 0, 0, Math.PI * 2); g.clip();
  ell(g, k, 0.55, 1.3 + bob, 0.6, 0.6, furD, false);
  ell(g, k, -0.35, 1.25 + bob, 0.22, 0.18, rot, false);
  // ribs showing
  for (let i = 0; i < 4; i++) line(g, k, [0.1 + i * 0.12, 1.15 + bob, 0.18 + i * 0.12, 1.55 + bob], C.white, 0.04);
  g.restore();
  g.lineWidth = lw(k); g.strokeStyle = C.ink; g.beginPath(); g.ellipse(0, -(1.45 + bob) * k, 0.95 * k, 0.55 * k, 0, 0, Math.PI * 2); g.stroke();
  // harness + bells
  line(g, k, [-0.8, 1.75 + bob, 0.8, 1.75 + bob], C.red, 0.09);
  for (let i = -3; i <= 3; i++) ell(g, k, i * 0.22, 1.66 + bob, 0.06, 0.06, C.gold);
  // head (lowered when charging)
  const hy = (charge ? 1.75 : 2.15) + bob + (stunned ? -0.15 : 0);
  const tilt = stunned ? Math.sin(o.t * 6) * 0.2 : 0;
  g.save(); g.translate(0, -hy * k); g.rotate(tilt);
  // antlers with tangled lights
  for (const s of [-1, 1]) {
    line(g, k, [s * 0.18, 0.25, s * 0.45, 0.7, s * 0.75, 0.95], C.ink, 0.12);
    line(g, k, [s * 0.18, 0.25, s * 0.45, 0.7, s * 0.75, 0.95], '#d8c09a', 0.07);
    line(g, k, [s * 0.45, 0.7, s * 0.4, 1.05], '#d8c09a', 0.06);
    line(g, k, [s * 0.6, 0.85, s * 0.8, 0.7], '#d8c09a', 0.05);
    for (let i = 0; i < 5; i++) ell(g, k, s * (0.25 + i * 0.12), 0.35 + i * 0.13, 0.03, 0.03, ['#ff2340', '#7dff4a', '#ffc83a', '#2ee6ff'][i % 4], false);
  }
  // ears
  for (const s of [-1, 1]) poly(g, k, [s * 0.2, 0.2, s * 0.55, 0.32, s * 0.3, 0.05], fur);
  // skull-ish face
  poly(g, k, [-0.28, 0.3, 0.28, 0.3, 0.22, -0.35, 0.12, -0.55, -0.12, -0.55, -0.22, -0.35], fur);
  poly(g, k, [0.05, 0.3, 0.28, 0.3, 0.22, -0.35, 0.12, -0.55, 0.05, -0.55], 'rgba(0,0,0,0.22)', false);
  ell(g, k, -0.1, 0.05, 0.12, 0.1, rot, false);
  // eyes
  for (const s of [-1, 1]) { ell(g, k, s * 0.13, 0.08, 0.07, 0.06, stunned ? C.white : '#eaff4a'); if (stunned) { line(g, k, [s * 0.13 - 0.04, 0.12, s * 0.13 + 0.04, 0.04], C.ink, 0.02); line(g, k, [s * 0.13 - 0.04, 0.04, s * 0.13 + 0.04, 0.12], C.ink, 0.02); } else ell(g, k, s * 0.13, 0.08, 0.02, 0.03, C.ink, false); }
  // mouth
  ell(g, k, 0, -0.42, 0.12, charge ? 0.08 : 0.05, '#3a0610');
  if (stunned) poly(g, k, [0.02, -0.45, 0.1, -0.45, 0.12, -0.7, 0.04, -0.68], '#ff6a9a');
  // THE NOSE
  ell(g, k, 0, -0.55, 0.2, 0.17, C.red);
  ell(g, k, -0.06, -0.5, 0.06, 0.05, '#ffb0b8', false);
  g.restore();
  if (o.flash) { g.globalAlpha = 0.5; ell(g, k, 0, 1.6, 1.1, 1.2, C.white, false); g.globalAlpha = 1; }
}

export function jesus(g: G, k: number, o: { walk: number; state: string; flash: boolean }) {
  const up = o.state === 'bellWindup' || o.state === 'graveWindup' || o.state === 'roar' || o.state === 'swipe';
  const slump = o.state === 'recover' || o.state === 'graveBurst';
  const robe = '#efe6cf', robeD = '#c9bd9c';
  ell(g, k, 0, 0, 0.9, 0.16, 'rgba(10,0,30,0.5)', false);
  // robe
  const tat: number[] = [];
  for (let i = 0; i <= 10; i++) tat.push(0.75 - i * 0.15, 0.05 + ((i * 37) % 5) * 0.04);
  poly(g, k, [-0.42, 2.45, 0.42, 2.45, ...tat.map((v, i) => (i % 2 === 0 ? v : v)), -0.75, 0.05], robe);
  poly(g, k, [0.1, 2.45, 0.42, 2.45, 0.75, 0.1, 0.25, 0.1], robeD, false);
  // gore: torn chest, ribs, comic dangling guts
  poly(g, k, [-0.22, 2.3, 0.2, 2.3, 0.16, 1.75, -0.18, 1.75], '#6a1018');
  for (let i = 0; i < 4; i++) line(g, k, [-0.15, 2.22 - i * 0.12, 0.14, 2.22 - i * 0.12], C.white, 0.035);
  line(g, k, [-0.05, 1.8, -0.02, 1.4, 0.08, 1.2, 0.02, 0.95], '#ff6aa8', 0.09);
  for (const [x, y, h] of [[-0.35, 1.8, 0.6], [0.4, 1.6, 0.7], [0.2, 0.9, 0.4]]) line(g, k, [x, y, x + 0.02, y - h], C.blood, 0.05);
  line(g, k, [-0.4, 1.55, 0.4, 1.55], '#b08a4a', 0.06);
  // arms
  for (const s of [-1, 1]) {
    const hx = up ? s * 0.75 : slump ? s * 0.45 : s * 1.25, hy = up ? 3.3 : slump ? 1.45 : 2.25;
    poly(g, k, [s * 0.38, 2.45, s * 0.38, 2.15, hx - s * 0.1, hy - 0.14, hx - s * 0.12, hy + 0.12], robe);
    ell(g, k, hx, hy, 0.1, 0.1, C.zombie);
    for (const f of [-1, 0, 1]) line(g, k, [hx + f * 0.06, hy + 0.08, hx + f * 0.08 + s * 0.03, hy + 0.18], C.ink, 0.025);
    line(g, k, [hx, hy - 0.1, hx, hy - 0.3], C.blood, 0.03);
  }
  // head
  const hy = slump ? 2.62 : 2.75;
  poly(g, k, [-0.28, hy + 0.32, 0.28, hy + 0.32, 0.34, hy - 0.5, -0.34, hy - 0.5], '#3a2414');
  ell(g, k, 0, hy + 0.05, 0.2, 0.25, C.zombie);
  ell(g, k, 0.1, hy, 0.12, 0.24, C.zombieShade, false);
  poly(g, k, [-0.2, hy - 0.02, 0.2, hy - 0.02, 0.14, hy - 0.38, 0, hy - 0.46, -0.14, hy - 0.38], '#4a3020');
  ell(g, k, 0, hy - 0.08, 0.06, up ? 0.08 : 0.04, '#3a0008');
  for (const s of [-1, 1]) { ell(g, k, s * 0.08, hy + 0.1, 0.045, 0.035, '#eaff6a'); ell(g, k, s * 0.08, hy + 0.1, 0.015, 0.015, C.white, false); }
  // crown of thorns
  line(g, k, [-0.22, hy + 0.22, 0.22, hy + 0.22], '#6a4a22', 0.06);
  for (let i = 0; i < 7; i++) line(g, k, [-0.2 + i * 0.065, hy + 0.22, -0.22 + i * 0.065, hy + 0.3], '#8a6a32', 0.025);
  line(g, k, [-0.07, hy + 0.18, -0.07, hy + 0.05], C.blood, 0.025);
  if (o.flash) { g.globalAlpha = 0.45; ell(g, k, 0, 1.7, 0.9, 1.6, C.white, false); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- props

// ---------------------------------------------------------------- painted props
// Presents, Rudolph's ornaments and grave hands use painted art once it's loaded (set by the app).
let art: (file: string) => CanvasImageSource & { width: number; height: number } | undefined = () => undefined;
export function setPropArt(get: typeof art) { art = get; }
export const PROP_FILES = ['sprites/props/gift-a.webp', 'sprites/props/gift-b.webp', 'sprites/props/ornament.webp', 'sprites/props/speedloader.webp'];

function painted(g: G, file: string, k: number, wWorld: number, cy: number, rot: number): boolean {
  const im = art(file);
  if (!im) return false;
  const w = wWorld * k, h = w * (im.height / im.width);
  g.save(); g.translate(0, -cy * k); g.rotate(rot);
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
  return true;
}

export function gift(g: G, k: number, color: number, rot: number) {
  if (painted(g, color % 3 === 2 ? 'sprites/props/gift-a.webp' : 'sprites/props/gift-b.webp', k, 0.62, 0.06, rot)) return;
  const cols = [[C.red, C.gold], ['#1f8a4c', C.white], [C.pink, C.cyan], [C.gold, C.red]][color % 4];
  g.save(); g.rotate(rot);
  poly(g, k, [-0.22, 0.22, 0.22, 0.22, 0.22, -0.2, -0.22, -0.2], cols[0]);
  poly(g, k, [-0.05, 0.22, 0.05, 0.22, 0.05, -0.2, -0.05, -0.2], cols[1], false);
  poly(g, k, [-0.22, 0.05, 0.22, 0.05, 0.22, -0.04, -0.22, -0.04], cols[1], false);
  ell(g, k, -0.08, 0.27, 0.08, 0.06, cols[1]); ell(g, k, 0.08, 0.27, 0.08, 0.06, cols[1]);
  g.restore();
}

export function palm(g: G, k: number, seed: number, t: number) {
  const lean = ((seed * 37) % 10 - 5) * 0.03;
  const pts: number[] = [];
  for (let i = 0; i <= 8; i++) { const y = i * 0.75; pts.push(lean * y * y * 0.3 + Math.sin(i) * 0.02, y); }
  for (let i = 0; i < pts.length - 2; i += 2) {
    const w = 0.16 - i * 0.004;
    poly(g, k, [pts[i] - w, pts[i + 1], pts[i] + w, pts[i + 1], pts[i + 2] + w * 0.95, pts[i + 3], pts[i + 2] - w * 0.95, pts[i + 3]], i % 4 ? '#6a4428' : '#7a5232');
  }
  const tx = pts[pts.length - 2], ty = pts[pts.length - 1];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.sin(t * 0.7 + i) * 0.05;
    const len = 1.5 + (i % 3) * 0.2;
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.45 - (Math.abs(Math.cos(a)) * 0.5);
    poly(g, k, [tx, ty + 0.05, (tx + ex) / 2, (ty + ey) / 2 + 0.25, ex, ey, (tx + ex) / 2, (ty + ey) / 2 - 0.05], i % 2 ? '#1f6a4a' : '#2a8a5a');
  }
  // wrapped Christmas lights
  for (let i = 0; i < 10; i++) {
    const p = i * 2 % (pts.length - 2);
    const on = Math.floor(t * 3 + i) % 4 !== 0;
    ell(g, k, pts[p] + (i % 2 ? 0.13 : -0.13), pts[p + 1] + 0.3, 0.05, 0.05, on ? ['#ff2340', '#ffc83a', '#7dff4a', '#2ee6ff'][i % 4] : '#333', false);
  }
}

export function lamp(g: G, k: number) {
  poly(g, k, [-0.06, 4, 0.06, 4, 0.08, 0, -0.08, 0], '#1d1630');
  poly(g, k, [0, 4, 0.7, 4.1, 0.7, 4.02, 0, 3.92], '#1d1630');
  poly(g, k, [0.55, 4.02, 0.85, 4.02, 0.8, 3.85, 0.6, 3.85], C.gold);
  poly(g, k, [-0.12, 1.9, 0.12, 1.9, 0.12, 1.6, -0.12, 1.6], C.red, true); // wreath ribbon
}

export function car(g: G, k: number, color: string) {
  ell(g, k, 0, 0, 1.2, 0.15, 'rgba(10,0,30,0.5)', false);
  poly(g, k, [-1, 0.25, 1, 0.25, 1, 0.9, -1, 0.9], color);
  poly(g, k, [-0.75, 0.9, 0.75, 0.9, 0.6, 1.4, -0.6, 1.4], color);
  poly(g, k, [-0.62, 0.95, 0.62, 0.95, 0.5, 1.32, -0.5, 1.32], '#2a3a6a');
  poly(g, k, [0.1, 0.95, 0.62, 0.95, 0.5, 1.32, 0.25, 1.32], 'rgba(255,255,255,0.15)', false);
  poly(g, k, [-1, 0.25, 1, 0.25, 1, 0.4, -1, 0.4], '#1a1a22');
  ell(g, k, -0.75, 0.65, 0.14, 0.08, C.red); ell(g, k, 0.75, 0.65, 0.14, 0.08, C.red);
  poly(g, k, [-0.65, 1.4, 0.65, 1.4, 0.55, 1.48, -0.55, 1.48], C.snow);
  poly(g, k, [-0.95, 0.1, -0.65, 0.1, -0.65, 0.3, -0.95, 0.3], C.ink); poly(g, k, [0.65, 0.1, 0.95, 0.1, 0.95, 0.3, 0.65, 0.3], C.ink);
}

export function sleighWreck(g: G, k: number, t: number) {
  g.save(); g.rotate(-0.12);
  poly(g, k, [-1.6, 0.2, 1.4, 0.2, 1.6, 0.35, -1.5, 0.35], C.gold);
  poly(g, k, [-1.5, 0.35, 1.2, 0.35, 1.3, 1.2, 0.6, 1.0, -0.4, 1.05, -1.4, 1.6], '#b0101e');
  poly(g, k, [-1.4, 1.0, 1.2, 0.9, 1.2, 0.8, -1.4, 0.9], C.gold, false);
  poly(g, k, [0.2, 0.35, 1.2, 0.35, 1.3, 1.2, 0.6, 1.0], 'rgba(0,0,0,0.3)', false);
  ell(g, k, -0.3, 1.3, 0.6, 0.35, '#7a1a2a');
  poly(g, k, [0.1, 1.4, 0.5, 1.4, 0.5, 1.75, 0.1, 1.75], '#1f8a4c');
  g.restore();
  // fire
  for (let i = 0; i < 5; i++) {
    const f = Math.sin(t * 12 + i * 2) * 0.12;
    poly(g, k, [-0.8 + i * 0.35, 1.1, -0.65 + i * 0.35, 1.7 + f + (i % 2) * 0.3, -0.5 + i * 0.35, 1.1], i % 2 ? C.gold : '#ff6a1a', false);
  }
}

export function chimney(g: G, k: number, hit: boolean, t: number) {
  // front face (box seen from the front)
  poly(g, k, [-0.6, 0, 0.6, 0, 0.6, 1.1, -0.6, 1.1], '#a8402a');
  poly(g, k, [0.2, 0, 0.6, 0, 0.6, 1.1, 0.2, 1.1], 'rgba(0,0,0,0.25)', false);
  for (let r = 0; r < 4; r++) line(g, k, [-0.6, 0.27 * r + 0.27, 0.6, 0.27 * r + 0.27], '#6a2216', 0.025);
  poly(g, k, [-0.72, 1.1, 0.72, 1.1, 0.72, 1.28, -0.72, 1.28], '#7a3020');
  ell(g, k, 0, 1.3, 0.7, 0.12, C.snow);
  ell(g, k, 0, 1.3, 0.45, 0.07, C.ink, false);
  if (hit) {
    for (let i = 0; i < 3; i++) ell(g, k, Math.sin(t * 2 + i) * 0.2, 1.6 + i * 0.35 + ((t * 0.8) % 0.35), 0.18 + i * 0.06, 0.14 + i * 0.05, `rgba(255,200,58,${0.5 - i * 0.12})`, false);
  }
}

export function hand(g: G, k: number) {
  // a painted zombie arm clawing up out of the grave (the arm art hangs down, so flip it)
  const im = art('sprites/church/arm_l.webp');
  if (im) {
    const h = 1.0 * k, w = h * (im.width / im.height);
    g.save(); g.scale(1, -1); g.drawImage(im, -w / 2, 0, w, h); g.restore();
    return;
  }
  poly(g, k, [-0.12, 0, 0.12, 0, 0.1, 0.45, -0.1, 0.45], '#4a3a2a');
  ell(g, k, 0, 0.55, 0.14, 0.13, C.zombie);
  for (const f of [-0.09, -0.03, 0.03, 0.09]) line(g, k, [f, 0.62, f * 1.3, 0.82], C.zombie, 0.05);
  ell(g, k, 0, 0, 0.3, 0.08, C.snow);
}

export function headstone(g: G, k: number, v: number) {
  const s = '#6a6488', d = '#4a4468';
  if (v % 3 === 0) { poly(g, k, [-0.1, 0, 0.1, 0, 0.1, 1.3, -0.1, 1.3], s); poly(g, k, [-0.4, 0.85, 0.4, 0.85, 0.4, 1.05, -0.4, 1.05], s); }
  else if (v % 3 === 1) poly(g, k, [-0.4, 0, 0.4, 0, 0.4, 0.8, 0.3, 1.0, 0, 1.1, -0.3, 1.0, -0.4, 0.8], s);
  else poly(g, k, [-0.35, 0, 0.35, 0, 0.35, 0.95, -0.35, 0.95], s);
  poly(g, k, [0.1, 0, 0.4, 0, 0.4, 0.8, 0.1, 0.9], d, false);
  ell(g, k, 0, v % 3 === 0 ? 1.3 : 1.0, 0.35, 0.06, C.snow, false);
  ell(g, k, 0, 0.02, 0.5, 0.08, C.snow, false);
}

export function bareTree(g: G, k: number, seed: number) {
  let s = seed;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  line(g, k, [0, 0, 0.1, 2.5], C.ink, 0.28);
  const br = (x: number, y: number, a: number, len: number, w: number, d: number) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    line(g, k, [x, y, ex, ey], '#1a1030', w);
    if (d > 0) { br(ex, ey, a + 0.4 + r() * 0.3, len * 0.65, w * 0.6, d - 1); br(ex, ey, a - 0.4 - r() * 0.3, len * 0.65, w * 0.6, d - 1); }
  };
  br(0.1, 2.3, Math.PI / 2 + 0.3, 1.4, 0.16, 3);
  br(0.1, 2.0, Math.PI / 2 - 0.5, 1.2, 0.14, 3);
}

/** A painted prop thrown by a boss (Chad's dumbbell and shakers), spinning. */
export function bossProp(g: G, k: number, file: string, wWorld: number, rot: number): boolean {
  return painted(g, file, k, wWorld, 0, rot);
}

export function ornament(g: G, k: number, t: number) {
  if (painted(g, 'sprites/props/ornament.webp', k, 0.7, 0, Math.sin(t * 6) * 0.5)) return;
  g.save(); g.rotate(t * 8);
  ell(g, k, 0, 0, 0.32, 0.32, C.red);
  ell(g, k, -0.1, 0.1, 0.08, 0.08, '#ffb0b8', false);
  poly(g, k, [-0.08, 0.32, 0.08, 0.32, 0.08, 0.42, -0.08, 0.42], C.gold);
  for (let i = 0; i < 4; i++) { const a = t * 20 + i * 1.6; line(g, k, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, Math.cos(a) * 0.55, Math.sin(a) * 0.55], '#ff8a1a', 0.06); }
  g.restore();
}

export function xmasTree(g: G, k: number, t: number, lit: number) {
  poly(g, k, [-0.15, 0, 0.15, 0, 0.15, 0.4, -0.15, 0.4], '#5a3a1a');
  for (let i = 0; i < 4; i++) {
    const y0 = 0.35 + i * 0.85, w = 1.35 - i * 0.3;
    poly(g, k, [-w, y0, w, y0, 0, y0 + 1.25], i % 2 ? '#1f6a3a' : '#185a30');
  }
  const n = 26;
  for (let i = 0; i < n; i++) {
    const y = 0.5 + ((i * 41) % 100) / 100 * 3.2;
    const hw = (1 - (y - 0.4) / 3.7) * 1.2;
    const x = (((i * 67) % 100) / 100 - 0.5) * 2 * hw;
    const on = lit > 0.6 || Math.floor(t * 3 + i) % 3 !== 0;
    ell(g, k, x, y, 0.06, 0.06, on ? ['#ff2340', '#ffc83a', '#7dff4a', '#2ee6ff', '#ff2e9a'][i % 5] : '#2a2a2a', false);
  }
  poly(g, k, [0, 4.15, 0.1, 3.95, 0.3, 3.95, 0.14, 3.82, 0.2, 3.6, 0, 3.74, -0.2, 3.6, -0.14, 3.82, -0.3, 3.95, -0.1, 3.95], C.gold);
}

/** Limbs, heads, wigs, noses, antlers and corpses flying around. */
export function debrisPiece(g: G, k: number, kind: string, look: number, rot: number, reduced: boolean) {
  g.save(); g.rotate(rot);
  switch (kind) {
    case 'arm': poly(g, k, [-0.3, 0.06, 0.15, 0.06, 0.15, -0.06, -0.3, -0.06], look === 3 ? C.red : look === 1 ? GOWNS[0] : C.zombie); ell(g, k, 0.22, 0, 0.08, 0.08, C.zombie); ell(g, k, -0.3, 0, 0.04, 0.07, C.blood); break;
    case 'leg': poly(g, k, [-0.07, 0.35, 0.07, 0.35, 0.07, -0.3, -0.07, -0.3], look === 0 ? '#1fb6d6' : look === 3 ? C.red : '#2a2a3a'); poly(g, k, [-0.09, -0.3, 0.14, -0.3, 0.14, -0.38, -0.09, -0.38], C.ink); ell(g, k, 0, 0.35, 0.07, 0.04, C.blood); break;
    case 'head': ell(g, k, 0, 0, 0.18, 0.21, C.zombie); ell(g, k, -0.07, 0.04, 0.04, 0.05, '#eaff4a'); ell(g, k, 0.07, 0.04, 0.04, 0.05, '#eaff4a'); ell(g, k, 0, -0.1, 0.06, 0.05, '#3a0610'); if (!reduced) ell(g, k, 0, -0.2, 0.08, 0.03, C.blood); break;
    case 'wig': ell(g, k, 0, 0, 0.32, 0.26, WIGS[look % 4]); break;
    case 'nose': ell(g, k, 0, 0, 0.2, 0.17, C.red); ell(g, k, -0.06, 0.05, 0.06, 0.05, '#ffb0b8', false); break;
    case 'antler': line(g, k, [-0.4, -0.2, 0, 0.1, 0.35, 0.25], C.ink, 0.12); line(g, k, [-0.4, -0.2, 0, 0.1, 0.35, 0.25], '#d8c09a', 0.07); break;
    case 'bossHead': ell(g, k, 0, 0, 0.22, 0.27, C.zombie); poly(g, k, [-0.2, -0.02, 0.2, -0.02, 0, -0.4], '#4a3020'); line(g, k, [-0.22, 0.2, 0.22, 0.2], '#6a4a22', 0.06); break;
    case 'bossArm': poly(g, k, [-0.45, 0.1, 0.2, 0.1, 0.2, -0.1, -0.45, -0.1], '#efe6cf'); ell(g, k, 0.3, 0, 0.1, 0.1, C.zombie); break;
    case 'gift': gift(g, k, look, 0); break;
  }
  g.restore();
}

export function corpse(g: G, k: number, look: number, reduced: boolean, id = 0) {
  if (reduced) { ell(g, k, 0, 0.08, 0.7, 0.16, C.snow); return; }
  ell(g, k, 0, 0.02, look >= 8 ? 1.5 : 1.0, 0.16, C.bloodDark, false);
  g.save();
  g.scale(1, 0.42);
  g.rotate(id % 2 ? -Math.PI / 2 : Math.PI / 2);
  g.translate(0, 0.9 * k * (id % 2 ? -1 : 1) * 0);
  if (look === 8) { g.scale(0.7, 0.7); rudolph(g, k, { walk: 0, state: 'stunned', flash: false, t: 0, phase: 2 }); }
  else if (look === 9) { g.scale(0.8, 0.8); jesus(g, k, { walk: 0, state: 'recover', flash: false }); }
  else person(g, k, { look, id, walk: 0, headless: true, armsLost: 1 + (id % 3) });
  g.restore();
}
