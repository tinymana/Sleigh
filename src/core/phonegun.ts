// Phone-as-light-gun, House of the Dead style: SLEIGH runs on the TV, a phone is Santa's shotgun.
// Wraps the Tiny Mana Light Gun Kit (public/kit/lightgun.js, controller page public/kit/gun.html).
// Two phones: the first is Santa's shotgun, the second is Santa's Little Helper (an elf with a revolver).

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kit = { host(o: any): any };
declare global { interface Window { LightGun?: Kit } }

/** Which phone: 0 is Santa, 1 is the elf. */
export type Slot = 0 | 1;
export interface PhoneGunEvents {
  fire(x: number, y: number, slot: Slot): void;
  reload(slot: Slot): void;
  button(id: 'gift' | 'reload' | 'left' | 'right', slot: Slot): void;
  start(): void;
  change(): void;
}

let loading: Promise<void> | null = null;
function loadKit(): Promise<void> {
  if (window.LightGun) return Promise.resolve();
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `${import.meta.env.BASE_URL}kit/lightgun.js`;
    s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('kit')); };
    document.head.appendChild(s);
  });
  return loading;
}

export class PhoneGun {
  private gun: any = null;
  status: 'off' | 'connecting' | 'live' | 'offline' = 'off';
  private lastPhase = '';
  private lastHud = ['', ''];
  private hudT = [0, 0];

  constructor(private ev: PhoneGunEvents) {}

  get on() { return !!this.gun; }
  get room(): string { return this.gun?.room ?? ''; }
  get joinUrl(): string { return this.gun?.joinUrl ?? ''; }
  /** The connected phone in a slot (0 Santa's shotgun, 1 the elf's revolver), if any. */
  slot(i: Slot): any { const p = this.gun?.players?.[i]; return p && p.connected ? p : null; }
  get player(): any { return this.slot(0); }
  get elf(): any { return this.slot(1); }
  get connected() { return !!this.player; }
  get elfConnected() { return !!this.elf; }

  async start() {
    if (this.gun) return;
    await loadKit();
    const asset = (f: string) => new URL(`${import.meta.env.BASE_URL}${f}`, location.href).href;
    this.gun = window.LightGun!.host({
      maxPlayers: 2,
      title: 'SLEIGH',
      reload: true,
      buttons: [
        { id: 'gift', label: 'GIFT CANNON' },
        { id: 'reload', label: 'RELOAD' },
        { id: 'left', label: '◀ DODGE' },
        { id: 'right', label: 'DODGE ▶' },
      ],
      theme: { logo: asset('assets/sleigh-logo-720.webp') },
      onJoin: () => { this.lastPhase = ''; this.lastHud = ['', '']; this.ev.change(); },
      onLeave: () => this.ev.change(),
      onStatus: (s: PhoneGun['status']) => { this.status = s; this.ev.change(); },
      onFire: (p: any) => { const { x, y } = this.gun.screen(p, innerWidth, innerHeight); this.ev.fire(x, y, p.index ? 1 : 0); },
      onReload: (p: any) => this.ev.reload(p?.index ? 1 : 0),
      onButton: (p: any, id: string, down: boolean) => { if (down) this.ev.button(id as 'gift', p?.index ? 1 : 0); },
      onStart: () => this.ev.start(),
    });
    this.status = 'connecting';
  }

  drawQR(canvas: HTMLCanvasElement) { this.gun?.drawQR(canvas, { dark: '#0d0818', light: '#fff8ec' }); }

  /** Per frame: smooth the sights; returns where each connected phone points (CSS px). */
  tick(dt: number): { santa: { x: number; y: number } | null; elf: { x: number; y: number } | null } {
    if (!this.gun) return { santa: null, elf: null };
    this.gun.tick(dt);
    const at = (p: any) => (p ? this.gun.screen(p, innerWidth, innerHeight) : null);
    return { santa: at(this.player), elf: at(this.elf) };
  }

  /** What the phone shows: Start (title), the trigger (play), or Again (results). */
  phase(phase: 'title' | 'play' | 'results', message?: string) {
    if (!this.gun) return;
    const key = phase + '|' + (message ?? '');
    if (key === this.lastPhase) return;
    this.lastPhase = key;
    this.gun.setState({ phase, message: message ?? null });
  }

  /** Hearts, ammo, presents and weapon, mirrored on each phone (throttled). */
  hud(h: { hp: number; max: number; loaded: number; cap: number; spare: number; gifts: number; weapon: string }, dt: number, i: Slot = 0) {
    const p = this.slot(i);
    if (!p) return;
    this.hudT[i] -= dt;
    const s = JSON.stringify(h);
    if (s === this.lastHud[i] && this.hudT[i] > 0) return;
    this.lastHud[i] = s; this.hudT[i] = 2;
    this.gun.feedback(p, '#hud:' + s);
  }

  /** A comic pop-up on the phones (both, unless one is named), with a buzz. */
  say(text: string, bad = false, i?: Slot) {
    for (const k of [0, 1] as Slot[]) { if (i !== undefined && i !== k) continue; const p = this.slot(k); if (p) this.gun.feedback(p, text, { bad }); }
  }
}
