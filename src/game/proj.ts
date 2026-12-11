// Shared perspective projection (used by the sim for hit tests and by the renderer).

export interface View { w: number; h: number; F: number; hy: number }
export interface Cam { x: number; y: number; z: number; yaw: number; roll: number; /** horizon as a fraction of screen height (default 0.42) */ hz?: number }

export const NEAR = 0.3;

export function makeView(w: number, h: number): View {
  return { w, h, F: h * 0.95, hy: Math.round(h * 0.42) };
}

/** Camera-space coordinates (rx right, rz forward). */
export function toCam(cam: Cam, x: number, z: number): { rx: number; rz: number } {
  const dx = x - cam.x, dz = z - cam.z;
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  return { rx: dx * c - dz * s, rz: dx * s + dz * c };
}

export interface Proj { sx: number; sy: number; sc: number; rz: number }

export function project(v: View, cam: Cam, x: number, y: number, z: number): Proj | null {
  const { rx, rz } = toCam(cam, x, z);
  if (rz < NEAR) return null;
  const sc = v.F / rz;
  return { sx: v.w / 2 + rx * sc, sy: v.hy + (cam.y - y) * sc, sc, rz };
}

/** Screen rect of an upright billboard standing on the ground at (x,z). */
export function billboardRect(v: View, cam: Cam, x: number, z: number, w: number, h: number, y0 = 0) {
  const p = project(v, cam, x, y0, z);
  if (!p) return null;
  const pw = w * p.sc, ph = h * p.sc;
  return { x: p.sx - pw / 2, y: p.sy - ph, w: pw, h: ph, rz: p.rz, sc: p.sc };
}

export interface SRect { x: number; y: number; w: number; h: number }
export const inRect = (r: SRect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
