// 2.5D painted levels ("tour into the picture").
//
// A painting with a TipDef is treated as a simple box of a place: a flat floor, a wall on each side, a
// far backdrop, plus hanging cut-outs (a banner across the street) and the foreground frame. Every screen
// pixel is traced into that box from the game camera and the hit point is projected back into the
// painting's own camera to fetch its colour, so the painting keeps every brushstroke but gains real
// depth and parallax. Runs as a WebGL shader; without WebGL the game keeps the flat painted plates.

import type { Cam, View } from '../game/proj';
import type { PlateDef } from '../game/chapters';
import type { Img } from '../core/assets';

/** share of a sideways camera move the painted plate follows (see draw) */
const LATERAL = 0.25;

const VS = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `precision highp float;
uniform vec2 uRes;      // output size in device pixels
uniform float uPx;      // device pixels per CSS pixel
uniform vec2 uOrigin;   // CSS position of the output's top-left corner
uniform float uW, uF, uHy;      // screen width, focal length, horizon (CSS px)
uniform vec3 uCam; uniform float uYaw;
uniform vec2 uVp, uSize; uniform float uFp, uZRef, uEye;   // the painting's own camera
uniform float uXL, uXR, uFar, uCeil;   // uCeil: ceiling height (0 = open sky)
uniform sampler2D uTex;         // background painting (or the foreground frame in mode 1)
uniform sampler2D uCut; uniform vec4 uCutBox; uniform float uCutZ, uHasCut;
uniform float uMode, uFgZ;

vec2 toPaint(vec3 P) {
  float d = max(P.z - uZRef, 0.05);
  return vec2(uVp.x + P.x * uFp / d, uVp.y + (uEye - P.y) * uFp / d);
}

void main() {
  vec2 s = vec2(uOrigin.x + gl_FragCoord.x / uPx, uOrigin.y + (uRes.y - gl_FragCoord.y) / uPx);
  vec3 rc = vec3((s.x - uW * 0.5) / uF, (uHy - s.y) / uF, 1.0);
  float c = cos(uYaw), sn = sin(uYaw);
  vec3 d = vec3(rc.x * c + rc.z * sn, rc.y, -rc.x * sn + rc.z * c);
  if (uMode > 0.5) {               // foreground frame: a flat cut-out a few steps ahead
    float tg = (uFgZ - uCam.z) / max(d.z, 1e-4);
    if (tg < 0.35 || d.z <= 0.0) { gl_FragColor = vec4(0.0); return; }
    vec2 q = toPaint(uCam + d * tg) / uSize;
    float fade = clamp((tg - 0.35) / 1.6, 0.0, 1.0);
    vec4 f = (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ? vec4(0.0) : texture2D(uTex, q);
    gl_FragColor = vec4(f.rgb, f.a * fade) * vec4(vec3(f.a * fade), 1.0);
    return;
  }
  float big = 1e9, t = d.z > 0.0 ? (uFar - uCam.z) / d.z : big;
  if (d.y < -1e-5) t = min(t, -uCam.y / d.y);
  if (uCeil > 0.0 && d.y > 1e-5) t = min(t, (uCeil - uCam.y) / d.y);
  if (d.x < -1e-5) t = min(t, (uXL - uCam.x) / d.x);
  if (d.x > 1e-5) t = min(t, (uXR - uCam.x) / d.x);
  vec2 q = toPaint(uCam + d * t) / uSize;
  vec3 col = texture2D(uTex, clamp(q, vec2(0.0005), vec2(0.9995))).rgb;
  if (uHasCut > 0.5 && d.z > 0.0) {   // a hanging cut-out in front of whatever was hit
    float tc = (uCutZ - uCam.z) / d.z;
    if (tc > 0.3 && tc < t) {
      vec2 pc = toPaint(uCam + d * tc);
      vec2 b = (pc - uCutBox.xy) / (uCutBox.zw - uCutBox.xy);
      if (b.x >= 0.0 && b.y >= 0.0 && b.x <= 1.0 && b.y <= 1.0) {
        vec4 k = texture2D(uCut, b);
        col = mix(col, k.rgb, k.a);
      }
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export class TipRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private tex = new Map<Img, WebGLTexture>();
  private blank: WebGLTexture | null = null;
  private failed = false;

  constructor() {
    this.canvas = document.createElement('canvas');
  }

  get ok() { return !this.failed && (this.gl !== null || this.init()); }

  private init(): boolean {
    try {
      const gl = this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('no webgl');
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
        return s;
      };
      const p = gl.createProgram()!;
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      gl.useProgram(p);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['uRes', 'uPx', 'uOrigin', 'uW', 'uF', 'uHy', 'uCam', 'uYaw', 'uVp', 'uSize', 'uFp', 'uZRef', 'uEye', 'uXL', 'uXR', 'uFar', 'uCeil', 'uTex', 'uCut', 'uCutBox', 'uCutZ', 'uHasCut', 'uMode', 'uFgZ'])
        this.loc[n] = gl.getUniformLocation(p, n);
      gl.uniform1i(this.loc.uTex, 0); gl.uniform1i(this.loc.uCut, 1);
      this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      this.gl = gl;
      return true;
    } catch (e) {
      console.warn('2.5D plates off:', e);
      this.failed = true; this.gl = null;
      return false;
    }
  }

  private texture(img: Img): WebGLTexture {
    const gl = this.gl!;
    let t = this.tex.get(img);
    if (t) return t;
    t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img as TexImageSource);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tex.set(img, t);
    return t;
  }

  /**
   * Draw the 2.5D plate into `g` (whose transform already includes any camera roll).
   * mode 'bg' paints the whole picture; mode 'fg' paints only the foreground frame (transparent elsewhere).
   */
  draw(g: CanvasRenderingContext2D, plate: PlateDef, v: View, cam: Cam, mode: 'bg' | 'fg', base: Img, cut?: Img) {
    const tip = plate.tip!;
    const gl = this.gl!;
    // a tilted camera must not show the corners: render a little beyond the screen
    const pad = cam.roll ? Math.min(0.45, Math.abs(cam.roll) * 0.6) : 0;
    const px = Math.min(2, g.canvas.width / v.w);
    const ox = -v.w * pad, oy = -v.h * pad, ow = v.w * (1 + 2 * pad), oh = v.h * (1 + 2 * pad);
    const cw = Math.max(1, Math.round(ow * px)), ch = Math.max(1, Math.round(oh * px));
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    const [pw, ph] = plate.size, [vx, vy] = plate.vp, fp = 0.95 * ph;
    // Sideways the painting only reaches so far, so a lane step moves the plate's camera a quarter as far
    // (like the flat plates' gentle slide). Before the painting's own viewpoint the plate holds still.
    const cxe = cam.x * LATERAL, cze = plate.zRef + Math.max(0, cam.z - plate.zRef) * (tip.travel ?? 1);
    // The painting must reach every screen edge. Far edges: the classic cover rule. Near floor at the bottom
    // corners: a lane step looks past the painting's side unless we narrow the view a touch (the flat plates
    // zoomed in the same way).
    const below = Math.max(1, v.h - v.hy), side = 0.8 * v.w / below;   // floor x at the bottom corners, per unit lateral reach
    const need = Math.max(Math.max(0, side - cxe) * fp / vx, Math.max(0, side + cxe) * fp / (pw - vx), 1.6 * fp / (ph - vy));
    const F = Math.max(v.F, (v.w / 2) * fp / Math.min(vx, pw - vx), v.hy * fp / vy, (need - (cze - plate.zRef)) * below / 1.6);
    const L = this.loc;
    gl.uniform2f(L.uRes, cw, ch); gl.uniform1f(L.uPx, px); gl.uniform2f(L.uOrigin, ox, oy);
    gl.uniform1f(L.uW, v.w); gl.uniform1f(L.uF, F); gl.uniform1f(L.uHy, v.hy);
    gl.uniform3f(L.uCam, cxe, cam.y, cze); gl.uniform1f(L.uYaw, cam.yaw);
    gl.uniform2f(L.uVp, vx, vy); gl.uniform2f(L.uSize, pw, ph); gl.uniform1f(L.uFp, fp);
    gl.uniform1f(L.uZRef, plate.zRef); gl.uniform1f(L.uEye, 1.6);
    gl.uniform1f(L.uXL, tip.walls[0]); gl.uniform1f(L.uXR, tip.walls[1]); gl.uniform1f(L.uFar, tip.far); gl.uniform1f(L.uCeil, tip.ceiling ?? 0);
    gl.uniform1f(L.uMode, mode === 'fg' ? 1 : 0); gl.uniform1f(L.uFgZ, tip.fgZ ?? plate.zRef + 3.2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texture(base));
    const c = tip.cut?.[0];
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c && cut ? this.texture(cut) : this.blank);
    gl.uniform1f(L.uHasCut, c && cut ? 1 : 0);
    if (c) { gl.uniform4f(L.uCutBox, c.box[0], c.box[1], c.box[2], c.box[3]); gl.uniform1f(L.uCutZ, c.z); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    g.drawImage(this.canvas, ox, oy, ow, oh);
  }
}
