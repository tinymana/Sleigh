// Phone-as-light-gun, House of the Dead style: SLEIGH runs on the TV, a phone is Santa's shotgun.
// Wraps the Tiny Mana Light Gun Kit (public/kit/lightgun.js, controller page public/kit/gun.html).
// One Santa, so one phone: the first phone to join holds the gun.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kit = { host(o: any): any };
declare global { interface Window { LightGun?: Kit } }

export interface PhoneGunEvents {
  fire(x: number, y: number): void;
  reload(): void;
  button(id: 'gift' | 'reload' | 'left' | 'right'): void;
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
  private lastHud = '';
  private hudT = 0;

  constructor(private ev: PhoneGunEvents) {}

  get on() { return !!this.gun; }
  get room(): string { return this.gun?.room ?? ''; }
  get joinUrl(): string { return this.gun?.joinUrl ?? ''; }
  /** The connected phone (Santa's gun), if any. */
  get player(): any { return this.gun?.active()[0] ?? null; }
  get connected() { return !!this.player; }

  async start() {
    if (this.gun) return;
    await loadKit();
    const asset = (f: string) => new URL(`${import.meta.env.BASE_URL}${f}`, location.href).href;
    this.gun = window.LightGun!.host({
      maxPlayers: 1,
      title: 'SLEIGH',
      reload: true,
      buttons: [
        { id: 'gift', label: 'GIFT CANNON' },
        { id: 'reload', label: 'RELOAD' },
        { id: 'left', label: '◀ DODGE' },
        { id: 'right', label: 'DODGE ▶' },
      ],
      theme: { logo: asset('assets/sleigh-logo-720.webp') },
      onJoin: () => { this.lastPhase = ''; this.lastHud = ''; this.ev.change(); },
      onLeave: () => this.ev.change(),
      onStatus: (s: PhoneGun['status']) => { this.status = s; this.ev.change(); },
      onFire: (p: any) => { const { x, y } = this.gun.screen(p, innerWidth, innerHeight); this.ev.fire(x, y); },
      onReload: () => this.ev.reload(),
      onButton: (_p: any, id: string, down: boolean) => { if (down) this.ev.button(id as 'gift'); },
      onStart: () => this.ev.start(),
    });
    this.status = 'connecting';
  }

  drawQR(canvas: HTMLCanvasElement) { this.gun?.drawQR(canvas, { dark: '#0d0818', light: '#fff8ec' }); }

  /** Per frame: smooth the sight; returns where it points (CSS px) while a phone is connected. */
  tick(dt: number): { x: number; y: number } | null {
    if (!this.gun) return null;
    this.gun.tick(dt);
    const p = this.player;
    return p ? this.gun.screen(p, innerWidth, innerHeight) : null;
  }

  /** What the phone shows: Start (title), the trigger (play), or Again (results). */
  phase(phase: 'title' | 'play' | 'results', message?: string) {
    if (!this.gun) return;
    const key = phase + '|' + (message ?? '');
    if (key === this.lastPhase) return;
    this.lastPhase = key;
    this.gun.setState({ phase, message: message ?? null });
  }

  /** Santa's hearts, shells, presents and weapon, mirrored on the phone (throttled). */
  hud(h: { hp: number; max: number; loaded: number; cap: number; spare: number; gifts: number; weapon: string }, dt: number) {
    const p = this.player;
    if (!p) return;
    this.hudT -= dt;
    const s = JSON.stringify(h);
    if (s === this.lastHud && this.hudT > 0) return;
    this.lastHud = s; this.hudT = 2;
    this.gun.feedback(p, '#hud:' + s);
  }

  /** A comic pop-up on the phone, with a buzz. */
  say(text: string, bad = false) { const p = this.player; if (p) this.gun.feedback(p, text, { bad }); }
}
