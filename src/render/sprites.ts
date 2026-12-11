// Painted sprite drawing: zombies, Zombie Jesus, their gore pieces and death collapses.
// Billboard callbacks get local coords with the origin at the feet and k = pixels per world unit
// (up is negative y), the same convention as the ink painters.
import type { Img } from '../core/assets';
import { SPRITES, SpriteChar, spriteFile, NBox } from '../config';

type G = CanvasRenderingContext2D;
export type PoseName = 'walk' | 'walk_l' | 'walk_r' | 'lunge' | 'death' | 'scared' | 'saved' | 'crawl' | 'throw' | 'hurt' | 'split' | 'pose' | 'bell';

export class Sprites {
  constructor(private get: (file: string) => Img | undefined) {}

  img(ch: SpriteChar, name: string): Img | undefined { return this.get(spriteFile(ch, name)); }

  /** True once a character's walk pose is in, so the renderer can fall back to ink drawings until then. */
  ready(ch: SpriteChar) { return !!this.img(ch, 'walk') || !!this.img(ch, 'scared'); }
}

/**
 * Damaged walk pose for an arm bitmask (bit 1 = screen-left arm, bit 2 = screen-right).
 * The art names arms anatomically and faces the camera, so the screen-left arm is the right arm.
 */
export function walkPose(arms: number, first?: number): PoseName {
  if (!arms) return 'walk';
  const gone = arms === 3 ? (first ?? 1) : arms;
  return gone === 1 ? 'walk_r' : 'walk_l';
}

export interface DrawOpts {
  pose: PoseName;
  /** extra uniform scale (lunges) */
  scale?: number;
  rot?: number;
  /** move the sprite up (+) or down (-) in world units */
  lift?: number;
  flash?: number;
  alpha?: number;
  /** hide everything above the neck (head shot off) */
  headless?: boolean;
  shadow?: boolean;
  /** mirror left-right (Rudolph walking left) */
  flip?: boolean;
}

export function drawSprite(g: G, k: number, sp: Sprites, ch: SpriteChar, o: DrawOpts): boolean {
  const img = sp.img(ch, o.pose) ?? sp.img(ch, 'walk');
  if (!img) return false;
  const m = SPRITES[ch];
  const h = m.h * k * (o.scale ?? 1), w = h * m.aspect;
  if (o.shadow !== false) {
    g.fillStyle = 'rgba(10,0,30,0.45)';
    g.beginPath(); g.ellipse(0, 0, Math.max(1, m.h * 0.22 * k), Math.max(1, m.h * 0.04 * k), 0, 0, Math.PI * 2); g.fill();
  }
  g.save();
  if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  g.translate(0, -(o.lift ?? 0) * k);
  if (o.rot) g.rotate(o.rot);
  if (o.flip) g.scale(-1, 1);
  if (o.headless) { const cut = neckY(m.head); g.beginPath(); g.rect(-w, -h * (1 - cut), w * 2, h * 2); g.clip(); }
  g.drawImage(img as CanvasImageSource, -w / 2, -h, w, h);
  if (o.flash && o.flash > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, o.flash) * (o.alpha ?? 1);
    g.drawImage(img as CanvasImageSource, -w / 2, -h, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  if (o.headless) {
    // ragged red stump where the head was
    const cut = neckY(m.head), hx = ((m.head[0] + m.head[2]) / 2 - 0.5) * w;
    g.fillStyle = '#7a0016';
    g.beginPath(); g.ellipse(hx, -h * (1 - cut), w * 0.09, h * 0.018, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d40024';
    g.beginPath(); g.ellipse(hx, -h * (1 - cut) - h * 0.006, w * 0.06, h * 0.011, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  return true;
}

const neckY = (head: NBox) => head[3] - (head[3] - head[1]) * 0.12;

/** A flying arm or head. side: which screen side the arm came from. */
export function drawPart(g: G, k: number, sp: Sprites, ch: SpriteChar, kind: 'arm' | 'head', side: number, rot: number): boolean {
  // screen-left arm is the anatomical right arm
  const name = kind === 'head' ? 'head' : side < 0 ? 'arm_r' : 'arm_l';
  const img = sp.img(ch, name);
  if (!img) return false;
  const m = SPRITES[ch];
  const h = (kind === 'head' ? m.headPart : m.armPart) * k, w = h * (img.width / img.height);
  g.save(); g.translate(0, -h * 0.3); g.rotate(rot);
  g.drawImage(img as CanvasImageSource, -w / 2, -h / 2, w, h);
  g.restore();
  return true;
}

/**
 * Death: the zombie topples back in its death pose (or its one-armed pose, so a lost arm never
 * comes back), then fades out and leaves the blood behind. Jesus stays down.
 */
export function drawCollapse(g: G, k: number, sp: Sprites, ch: SpriteChar, t: number, o: { arms: number; firstArm?: number; headless: boolean; id: number; stay?: boolean; flip?: boolean }): boolean {
  const m = SPRITES[ch];
  const dur = o.stay ? 1.1 : 0.55;
  const f = Math.min(1, t / dur), e = f * f * (3 - 2 * f);
  const pose: PoseName = o.arms ? walkPose(o.arms, o.firstArm) : 'death';
  const dir = (o.arms ? (o.id % 2 ? 1 : -1) : m.fall) * (o.flip ? -1 : 1);
  const fade = o.stay ? 1 : t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / 0.6);
  if (fade <= 0) return true;
  const sink = o.stay ? 0.08 : 0.16;
  return drawSprite(g, k, sp, ch, { pose, rot: dir * e * (o.stay ? 0.22 : 0.42), lift: -e * sink * m.h, alpha: fade, headless: o.headless, shadow: true, flip: o.flip });
}
