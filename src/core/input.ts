// Mouse/keyboard + touch. Light-gun style: you aim where you point/tap.
import type { FrameInput } from '../game/types';

export type Weapon = 'shotgun' | 'gift';
export interface Btn { id: 'gift' | 'reload' | 'pause' | 'left' | 'right' | 'interact'; x: number; y: number; r: number; label: string; visible: boolean }

export class Input {
  x = 0; y = 0;
  weapon: Weapon = 'shotgun';
  touchMode = false;
  hasPointer = false;
  private pressed = new Set<string>();
  private fireAt: { x: number; y: number } | null = null;
  buttons: Btn[] = [];
  onAny: (() => void) | null = null;
  onPause: (() => void) | null = null;
  enabled = true;

  constructor(el: HTMLElement) {
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { this.touchMode = false; this.hasPointer = true; }
      this.x = e.clientX; this.y = e.clientY;
    });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onAny?.();
      this.x = e.clientX; this.y = e.clientY;
      if (e.pointerType !== 'mouse') this.touchMode = true; else this.hasPointer = true;
      if (!this.enabled) return;
      const b = this.buttons.find((q) => q.visible && (e.pointerType !== 'mouse' || q.id === 'pause') && Math.hypot(q.x - e.clientX, q.y - e.clientY) < q.r * 1.15);
      if (b) { this.press(b.id); return; }
      if (e.button === 2) { this.toggleWeapon(); return; }
      if (e.button === 1) { this.pressed.add('reload'); return; }
      this.fireAt = { x: e.clientX, y: e.clientY };
    }, { passive: false });
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (this.enabled) this.toggleWeapon(); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.onAny?.();
      const k = e.code;
      if (k === 'Escape' || k === 'KeyP') { this.onPause?.(); e.preventDefault(); return; }
      if (!this.enabled) return;
      if (k === 'KeyR' || k === 'Space') { this.pressed.add('reload'); e.preventDefault(); }
      if (k === 'KeyQ' || k === 'Tab' || k === 'KeyG') { this.toggleWeapon(); e.preventDefault(); }
      if (k === 'Digit1') this.weapon = 'shotgun';
      if (k === 'Digit2') this.weapon = 'gift';
      if (k === 'KeyE' || k === 'Enter') this.pressed.add('interact');
      if (k === 'KeyA' || k === 'ArrowLeft') this.pressed.add('left');
      if (k === 'KeyD' || k === 'ArrowRight') this.pressed.add('right');
      if (k === 'KeyF') { this.fireAt = { x: this.x, y: this.y }; }
    });
  }

  press(id: Btn['id']) {
    if (id === 'gift') this.toggleWeapon();
    else if (id === 'pause') this.onPause?.();
    else this.pressed.add(id);
  }

  toggleWeapon() { this.weapon = this.weapon === 'shotgun' ? 'gift' : 'shotgun'; this.pressed.add('swap'); }

  consumeSwap() { const s = this.pressed.has('swap'); this.pressed.delete('swap'); return s; }

  /** Build this frame's input in view coordinates (view == CSS px here). */
  frame(overTag: (x: number, y: number) => boolean): FrameInput {
    const f: FrameInput = {
      ax: this.fireAt?.x ?? this.x, ay: this.fireAt?.y ?? this.y,
      fire: false, gift: false,
      reload: this.pressed.has('reload'), interact: this.pressed.has('interact'),
      left: this.pressed.has('left'), right: this.pressed.has('right'),
    };
    if (this.fireAt) {
      if (this.weapon === 'gift' && !overTag(this.fireAt.x, this.fireAt.y)) f.gift = true;
      else f.fire = true;
    }
    this.fireAt = null;
    for (const k of ['reload', 'interact', 'left', 'right']) this.pressed.delete(k);
    if (this.elf.on) {
      f.ax2 = this.elfFireAt?.x ?? this.elf.x; f.ay2 = this.elfFireAt?.y ?? this.elf.y;
      f.fire2 = !!this.elfFireAt; f.reload2 = this.elfPressed.has('reload'); f.gift2 = this.elfPressed.has('gift');
    }
    this.elfFireAt = null; this.elfPressed.clear();
    return f;
  }

  clear() { this.fireAt = null; this.pressed.clear(); this.elfFireAt = null; this.elfPressed.clear(); }

  /** Player 2 (Santa's Little Helper, the second phone): its own sight, trigger, reload and gift button. */
  elf = { on: false, x: 0, y: 0 };
  private elfFireAt: { x: number; y: number } | null = null;
  private elfPressed = new Set<'reload' | 'gift'>();
  elfAim(x: number, y: number) { this.elf.on = true; this.elf.x = x; this.elf.y = y; }
  elfFire(x: number, y: number) { if (this.enabled) { this.elf.x = x; this.elf.y = y; this.elfFireAt = { x, y }; } }
  elfPress(id: 'reload' | 'gift') { if (this.enabled) this.elfPressed.add(id); }

  /** Phone light gun: the sight follows the phone; a pull of its trigger fires where it pointed. */
  aimAt(x: number, y: number) { this.x = x; this.y = y; this.hasPointer = true; this.touchMode = false; }
  gunFire(x: number, y: number) { if (this.enabled) { this.x = x; this.y = y; this.fireAt = { x, y }; } }

  layoutButtons(w: number, h: number, boss: boolean, tag: string | null) {
    const r = Math.max(30, Math.min(48, h * 0.085));
    const pad = r * 0.5 + 10;
    this.buttons = [
      { id: 'gift', x: pad + r, y: h - pad - r, r, label: 'GIFT', visible: this.touchMode },
      { id: 'reload', x: w - pad - r, y: h - pad - r, r, label: 'RELOAD', visible: this.touchMode },
      { id: 'pause', x: w - 34, y: 34, r: 24, label: 'II', visible: true },
      { id: 'left', x: w / 2 - r * 2.4, y: h - pad - r * 0.8, r: r * 0.9, label: '◀', visible: this.touchMode && boss },
      { id: 'right', x: w / 2 + r * 2.4, y: h - pad - r * 0.8, r: r * 0.9, label: '▶', visible: this.touchMode && boss },
      { id: 'interact', x: w / 2, y: h - pad - r * 2.6, r: r * 1.1, label: tag ?? '', visible: this.touchMode && !!tag },
    ];
  }
}
