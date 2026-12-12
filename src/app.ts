// App shell: canvas, game loop, screens, DOM menus, events -> audio/HUD.
import { Sim } from './game/sim';
import type { ChapterStats, GameEvent } from './game/types';
import { CHAPTERS, ChapterId, CHAPTER_ORDER, nextChapter, chapterLooks } from './game/chapters';
import { Assets } from './core/assets';
import { Sfx, Theme } from './core/audio';
import { Input } from './core/input';
import { loadSettings, saveSettings, Settings, recordBest, loadBest, fmtTime, Board, loadScores, qualifies, addScore, cleanInitials, ScoreRow } from './core/settings';
import { LOADERS, TITLE_FILE, DOWN_FILE, CLEAR_FILE, BOSS_CARDS, spriteFiles, SpriteChar, SurvivorChar, SURVIVOR_ART, zcharFor, TUNING } from './config';
import { Sprites } from './render/sprites';
import { PhoneGun } from './core/phonegun';
import { View3D } from './render/view';
import { Hud, FP_FILES } from './render/hud';
import { setPropArt, PROP_FILES } from './render/ink';
import { drawTitle, drawCard, drawDown, drawCover, contain, drawBossCard } from './render/screens';
import { voiceFile, VOICE_FILES } from './game/voices';

type Mode = 'title' | 'card' | 'play' | 'down' | 'results';

export class App {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  ui: HTMLElement;
  w = 960; h = 540; dpr = 1;
  assets = new Assets();
  sfx = new Sfx();
  input: Input;
  settings: Settings = loadSettings();
  hud = new Hud();
  view = new View3D();
  /** Painted characters, loaded with each chapter card. */
  sprites = new Sprites((f) => this.assets.get(f));
  /** House of the Dead mode: a phone is Santa's shotgun, the game is on the TV. */
  phone = new PhoneGun({
    fire: (x, y, slot) => {
      if (this.mode === 'play' && !this.paused && !this.bossCard && this.input.enabled) { if (slot) this.input.elfFire(x, y); else this.input.gunFire(x, y); }
      else this.phoneStart();
    },
    reload: (slot) => { if (this.mode === 'play') { if (slot) this.input.elfPress('reload'); else this.input.press('reload'); } },
    // the elf's phone: GIFT lobs a present at its sight (shared presents); the dodge buttons are Santa's
    button: (id, slot) => {
      if (this.mode !== 'play' || this.paused) return;
      if (!slot) this.input.press(id);
      else if (id === 'gift' || id === 'reload') this.input.elfPress(id);
    },
    start: () => this.phoneStart(),
    change: () => this.refreshGunPanel(),
  });
  mode: Mode = 'title';
  sim: Sim | null = null;
  chapter: ChapterId = 1;
  /** seconds of slow-mo left after a big multi-kill */
  private hitStop = 0;
  paused = false;
  run: Partial<Record<ChapterId, ChapterStats>> = {};
  private card = { t: 0, ready: false, progress: 0, tasks: [] as Promise<unknown>[], done: 0, note: '' };
  private shake = 0;
  /** HotD-style freeze-frame while a boss card is up. */
  private bossCard: { t: number; name: string; tag: string } | null = null;
  private time = 0;
  private last = 0;
  private downT = 0;
  private fontsReady: Promise<unknown>;
  god = new URLSearchParams(location.search).has('god');
  /** Dev/test shortcut: ?chapter=1&boss jumps straight to the boss arena. */
  bossJump = new URLSearchParams(location.search).has('boss');

  constructor(root: HTMLElement) {
    this.view.sprites = this.sprites;
    this.view.art = (f) => this.assets.get(f);
    this.hud.art = (f) => this.assets.get(f);
    setPropArt((f) => this.assets.get(f));
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'game';
    root.appendChild(this.canvas);
    this.ui = document.createElement('div');
    this.ui.id = 'ui';
    this.applySkin();
    root.appendChild(this.ui);
    this.g = this.canvas.getContext('2d')!;
    this.input = new Input(this.canvas);
    this.input.onAny = () => this.onAnyInput();
    this.input.onPause = () => this.togglePause();
    this.sfx.setVolume(this.settings.volume);
    this.sfx.setMusicVolume(this.settings.music);
    this.fontsReady = Promise.all([
      document.fonts?.load('40px "Bangers"'), document.fonts?.load('bold 20px "Comic Neue"'),
    ].filter(Boolean)).catch(() => {});
    // title art first, then the chapter loaders and boss cards, so they're already in when a chapter starts
    this.assets.load(TITLE_FILE).then(() => [LOADERS.ch1.file, LOADERS.ch4.file, BOSS_CARDS.rudolph.file, BOSS_CARDS.chad.file, BOSS_CARDS.jesus.file, DOWN_FILE, CLEAR_FILE].forEach((f) => this.assets.load(f)));
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => { if (this.mode === 'play' && !this.paused) this.togglePause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play' && !this.paused) this.togglePause(); if (!document.hidden && !this.paused) this.sfx.resume(); });
    window.addEventListener('focus', () => { if (!this.paused) this.sfx.resume(); });
    // Browsers keep audio locked until this page itself is clicked, tapped or typed on (a phone trigger
    // doesn't count), so any interaction anywhere on the TV page switches sound on.
    for (const ev of ['pointerdown', 'touchend', 'keydown', 'click'] as const) document.addEventListener(ev, () => this.sfx.unlock(), { capture: true, passive: true });
    this.soundHint = document.createElement('div');
    this.soundHint.className = 'sound-hint';
    this.soundHint.innerHTML = '<b>SOUND IS OFF</b> click or tap this screen once';
    document.body.appendChild(this.soundHint);
    window.addEventListener('keydown', (e) => this.onKey(e));
    this.resize();
    this.showTitle();
    const p = new URLSearchParams(location.search).get('chapter');
    if (p && (CHAPTER_ORDER as number[]).includes(Number(p))) this.startCard(Number(p) as ChapterId);
    requestAnimationFrame((t) => this.loop(t));
    (window as any).__sleigh = this;
  }

  resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`; this.canvas.style.height = `${this.h}px`;
    this.sim?.setView(this.w, this.h);
  }

  // ---------------------------------------------------------------- loop
  private soundHint!: HTMLDivElement;
  private loop(now: number) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    // the browser is holding the sound back: say so on the TV instead of playing silently
    this.soundHint.classList.toggle('on', !this.sfx.ready && !this.paused && this.time > 1.5);
    this.time += dt;
    const g = this.g;
    this.syncPhone(dt);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    if (this.mode === 'title') {
      drawTitle(g, this.w, this.h, this.time, this.assets.get(TITLE_FILE));
      this.placeTitleMenu();
    } else if (this.mode === 'card') {
      this.card.t += dt;
      const art = LOADERS[CHAPTERS[this.chapter].loader];
      const imgP = this.assets.progress(art.file);
      this.card.progress = Math.min(1, (this.card.done + imgP) / (this.card.tasks.length + 1));
      const def = CHAPTERS[this.chapter];
      drawCard(g, this.w, this.h, this.time, {
        chapter: art.chapter, title: def.title, sub: def.sub, progress: this.card.progress, ready: this.card.ready, boss: def.boss,
        img: this.assets.get(art.file), track: this.assets.get(art.file) ? this.assets.trackFor(art.key) : null, note: this.card.note,
      });
    } else if (this.sim) {
      const sim = this.sim;
      if (this.bossCard && !this.paused) {
        this.bossCard.t += dt;
        if (this.bossCard.t > 3.0) { this.bossCard = null; this.input.clear(); }
      } else if (this.mode === 'play' && !this.paused) {
        if (this.god) { sim.hp = Math.max(sim.hp, 3); }
        const f = this.input.frame((x, y) => sim.tags.some((t) => t.rect && t.enabled && x >= t.rect.x && x <= t.rect.x + t.rect.w && y >= t.rect.y && y <= t.rect.y + t.rect.h));
        if (this.input.consumeSwap()) { this.sfx.play('ui'); this.hud.toast(this.input.weapon === 'gift' ? 'GIFT CANNON' : 'SHOTGUN'); }
        // hit-stop after a big multi-kill: the world crawls for a beat, the HUD keeps real time
        const sdt = this.hitStop > 0 ? dt * 0.25 : dt;
        this.hitStop = Math.max(0, this.hitStop - dt);
        sim.update(sdt, f);
        this.drain(sim.events);
        sim.events = [];
        this.hud.update(dt);
        this.sfx.setIntensity(sim.phase === 'boss' ? 1 : sim.inCombat ? 1 : 0.12);
        if (this.chapter === 1 && sim.phase === 'shot' && !sim.dead) this.music(sim.shot?.id === 'c1-pool' ? 'pool' : 'ch1');
      }
      if (this.mode === 'down') this.downT += dt;
      this.shake = Math.max(0, this.shake - dt * 30);
      g.save();
      if (this.shake > 0 && !this.paused) g.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.view.render(g, sim, this.time);
      g.restore();
      this.input.layoutButtons(this.w, this.h, sim.phase === 'boss', sim.tags.find((t) => t.enabled)?.label.split(' ')[0] ?? null);
      this.hud.draw(g, sim, this.input, this.w, this.h, this.time);
      if (this.mode === 'down') drawDown(g, this.w, this.h, this.downT, sim.phase === 'boss', this.assets.get(DOWN_FILE));
      if (this.mode === 'results') { const im = this.assets.get(CLEAR_FILE); if (im) drawCover(g, this.w, this.h, im); }
      if (this.bossCard) {
        const card = BOSS_CARDS[sim.chapter.boss];
        const img = this.assets.get(card.file);
        if (img) drawBossCard(g, this.w, this.h, this.bossCard.t, img, card.band, this.bossCard.name, this.bossCard.tag);
      }
    }
    requestAnimationFrame((t) => this.loop(t));
  }

  private drain(events: GameEvent[]) {
    for (const e of events) {
      switch (e.t) {
        case 'sfx': this.sfx.play(e.name, e.vol ?? 1, e.pan ?? 0); if (e.name === 'hurt') this.phone.say('OUCH!', true); else if (e.name === 'empty') this.phone.say('RELOAD!', true); break;
        case 'shake': this.shake = Math.min(24, this.shake + e.amt * 2.2 * this.settings.shake); break;
        case 'stamp': this.hud.stamp(e.text, e.color, e.sub); break;
        case 'panel': this.hud.panel(e.text, e.color, this.w, this.h); this.phone.say(e.text); if (e.text.includes('HEAD') || e.text === 'POP!') this.sfx.stinger('hit'); break;
        case 'bark': { this.hud.bark(e.text, e.who, e.zombie); const vf = voiceFile(e.text, e.who); if (vf) void this.sfx.speak(vf); else if (e.text.includes('{beep}')) this.sfx.play('bleep'); break; }
        case 'toast': this.hud.toast(e.text); break;
        case 'multi': {
          this.hud.multi(e.n, e.heads, e.pts, e.x, e.y);
          this.sfx.combo(e.n, (e.x / this.w) * 2 - 1);
          this.phone.say(e.n >= 3 ? `${e.n} IN ONE!` : 'DOUBLE TAP!');
          this.shake = Math.min(24, this.shake + (4 + e.n * 2) * this.settings.shake);
          if (e.n >= 3) this.hitStop = Math.min(0.22, 0.1 + (e.n - 3) * 0.04);   // a beat of slow-mo on the big ones
          break;
        }
        case 'flash': this.hud.flash = { color: e.color, a: e.a }; break;
        case 'bossIntro': {
          this.music(BOSS_THEME_OF[this.chapter]);
          const card = this.sim ? BOSS_CARDS[this.sim.chapter.boss] : null;
          if (card && this.assets.get(card.file)) { this.bossCard = { t: 0, name: e.name, tag: e.tag }; this.sfx.play('roar'); this.shake = 14 * this.settings.shake; }
          else this.hud.bossBanner = { name: e.name, tag: e.tag, t: 0 };
          break;
        }
        case 'dead': this.mode = 'down'; this.downT = 0; this.music('gameover'); break;
        case 'chapterClear': this.finishChapter(e.stats, false); break;
        case 'finaleDone': this.finishChapter(e.stats, true); break;
        default: break;
      }
    }
  }

  private music(theme: Theme) { this.sfx.startMusic(theme); }

  // ---------------------------------------------------------------- flow
  private onAnyInput() {
    this.sfx.unlock();
    if (this.mode === 'title') this.music('title');
    if (this.bossCard && this.bossCard.t > 0.8) { this.bossCard = null; this.input.clear(); return; }
    if (this.mode === 'card' && this.card.ready && this.card.t > 0.3) this.beginChapter();
    else if (this.mode === 'down' && this.downT > 0.5 && !this.ui.querySelector('.menu')) this.retry();
  }

  private onKey(e: KeyboardEvent) {
    // arrow-key navigation inside menus
    const btns = [...this.ui.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      const n = e.code === 'ArrowDown' ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
      btns[n].focus(); this.sfx.play('uiMove'); e.preventDefault();
    }
  }

  showTitle() {
    this.bossCard = null;
    this.mode = 'title'; this.sim = null; this.paused = false;
    this.canvas.classList.remove('playing');
    this.input.enabled = false;
    if (this.sfx.ready) this.music('title');
    const best = loadBest();
    this.menu(`
      <div class="menu title-menu">
        <button data-a="ch1" autofocus>START GAME</button>
        <button data-a="select">CHAPTER SELECT</button>
        <button data-a="gun">PHONE LIGHT GUN ${this.phone.connected ? '<small>CONNECTED</small>' : ''}</button>
        <button data-a="scores">HIGH SCORES</button>
        <button data-a="options">OPTIONS</button>
        <button data-a="credits">CREDITS</button>
        ${best.fullClear ? `<p class="best">BEST FULL CLEAR ${fmtTime(best.fullClear)}</p>` : ''}
      </div>`, {
      ch1: () => { this.run = {}; this.startCard(1); },
      select: () => this.showChapters(),
      gun: () => this.showLightGun(),
      scores: () => this.showScores(),
      options: () => this.showOptions(() => this.showTitle()),
      credits: () => this.showCredits(),
    });
  }

  private showChapters() {
    this.menu(`
      <div class="menu panel">
        <h2>CHAPTER SELECT</h2>
        ${CHAPTER_ORDER.map((c, i) => `<button data-a="c${c}"${i ? '' : ' autofocus'}>${CHAPTERS[c].num}. ${CHAPTERS[c].title}</button>`).join('')}
        <button data-a="back">BACK</button>
      </div>`, {
      ...Object.fromEntries(CHAPTER_ORDER.map((c) => [`c${c}`, () => { this.run = {}; this.startCard(c); }])),
      back: () => this.showTitle(),
    });
  }

  // ---------------------------------------------------------------- high scores
  private scoreTable(b: Board, hi = -1) {
    const rows = loadScores(b);
    if (!rows.length) return '<p class="none">No scores yet. Go sleigh.</p>';
    return `<table class="board">${rows.map((r, i) => `<tr${i === hi ? ' class="me"' : ''}><td>${i + 1}.</td><td>${esc(r.name)}</td><td>${r.score.toLocaleString('en-US')}</td><td>${r.rank}</td></tr>`).join('')}</table>`;
  }

  private showScores() {
    this.menu(`
      <div class="menu panel scores">
        <h2>HIGH SCORES</h2>
        <div class="boards">
          <section><h3>THE BOULEVARD</h3>${this.scoreTable('ch1')}</section>
          <section><h3>SWOLE NIGHT</h3>${this.scoreTable('ch2')}</section>
          <section><h3>CLUB TINSEL</h3>${this.scoreTable('club')}</section>
          <section><h3>THE MALL</h3>${this.scoreTable('mall')}</section>
          <section><h3>MIDNIGHT MASSACRE</h3>${this.scoreTable('ch4')}</section>
          <section><h3>THE WHOLE NIGHT</h3>${this.scoreTable('run')}</section>
        </div>
        <p class="note">Scores are kept on this device.</p>
        <button data-a="back" autofocus>BACK</button>
      </div>`, { back: () => this.showTitle() });
  }

  // ---------------------------------------------------------------- phone light gun
  /** Pairing screen: a QR code the phone scans to become Santa's shotgun. */
  private async showLightGun() {
    this.menu(`
      <div class="menu panel lightgun">
        <h2>PHONE LIGHT GUN</h2>
        <div class="lg-row">
          <canvas id="lgqr" width="220" height="220" aria-label="QR code to join with your phone"></canvas>
          <div class="lg-steps">
            <p><b>1.</b> Scan the code with your phone's camera.<br><small id="lgurl"></small></p>
            <p><b>2.</b> Tap <b>LOAD UP</b>, point the top of the phone at the middle of this screen and tap <b>CENTER</b>, then at its top-right corner and tap <b>CORNER</b>.</p>
            <p><b>3.</b> Pull the candy-cane trigger. Flick the phone down to reload.</p>
            <p><b>SOUND:</b> click or tap this screen once, so the browser lets the TV play sound.</p>
            <p><b>2 PLAYERS:</b> a second phone scans the same code and joins as <b>Santa's Little Helper</b>, an elf with a six-shot revolver. You share Santa's hearts and presents.</p>
            <p class="lg-status" id="lgstatus">Starting up…</p>
          </div>
        </div>
        <button data-a="go" autofocus>START GAME</button>
        <button data-a="back">BACK</button>
      </div>`, {
      go: () => { this.run = {}; this.startCard(1); },
      back: () => this.showTitle(),
    });
    try { await this.phone.start(); } catch { /* shown in the status line */ }
    const c = this.ui.querySelector<HTMLCanvasElement>('#lgqr');
    if (c) this.phone.drawQR(c);
    this.refreshGunPanel();
  }

  private refreshGunPanel() {
    const st = this.ui.querySelector<HTMLElement>('#lgstatus');
    if (!st) {
      // on the title menu, just update the button
      const b = this.ui.querySelector<HTMLElement>('.title-menu [data-a="gun"]');
      if (b) b.innerHTML = `PHONE LIGHT GUN ${this.phone.connected ? '<small>CONNECTED</small>' : ''}`;
      return;
    }
    const url = this.ui.querySelector<HTMLElement>('#lgurl');
    if (url && this.phone.room) url.innerHTML = `or open the link and type <b class="lg-code">${this.phone.room}</b>`;
    st.classList.toggle('ok', this.phone.connected);
    st.textContent = !this.phone.on ? 'Could not load the light gun kit. Check the connection.'
      : this.phone.connected ? (this.phone.elfConnected ? "Santa and his Little Helper are connected! Press START." : "Santa's shotgun is connected! A second phone can join as the elf. Press START.")
      : this.phone.status === 'offline' ? 'Reconnecting… (needs internet)'
      : this.phone.status === 'live' ? `Waiting for a phone… code ${this.phone.room}` : 'Connecting…';
  }

  /** START (or any trigger pull outside of play) on the phone: press whatever the screen is asking for. */
  private phoneStart() {
    this.sfx.unlock();
    const btn = this.ui.querySelector<HTMLButtonElement>('.menu button[autofocus]') ?? this.ui.querySelector<HTMLButtonElement>('.menu button');
    if (btn) { btn.click(); return; }
    this.onAnyInput();
  }

  /** Each frame: drive the sight from the phone, and tell the phone what to show. */
  private syncPhone(dt: number) {
    if (!this.phone.on) return;
    const aim = this.phone.tick(dt);
    if (aim.santa) this.input.aimAt(aim.santa.x, aim.santa.y);
    if (aim.elf) this.input.elfAim(aim.elf.x, aim.elf.y);
    this.input.elf.on = this.phone.elfConnected;
    const sim = this.sim;
    if (sim) sim.elf.on = this.phone.elfConnected;
    if (this.mode === 'play' && sim && !this.paused) {
      this.phone.phase('play');
      this.phone.hud({ hp: sim.hp, max: TUNING.playerHp, loaded: sim.loaded, cap: TUNING.shellsLoadedMax, spare: sim.spare, gifts: sim.gifts, weapon: this.input.weapon }, dt);
      this.phone.hud({ hp: sim.hp, max: TUNING.playerHp, loaded: sim.elf.loaded, cap: TUNING.elfCylinder, spare: 99, gifts: sim.gifts, weapon: 'revolver' }, dt, 1);
    } else if (this.mode === 'down') this.phone.phase('results', 'SANTA DOWN!');
    else if (this.mode === 'results') this.phone.phase('results', 'CHAPTER CLEAR!');
    else if (this.mode === 'card') this.phone.phase('title', `CHAPTER ${CHAPTERS[this.chapter].num}: ${CHAPTERS[this.chapter].title}`);
    else if (this.paused) this.phone.phase('title', 'PAUSED');
    else this.phone.phase('title', 'SLEIGH');
  }

  /** Keep the menu inside the title art's empty lower-left corner, even when letterboxed. */
  private placeTitleMenu() {
    const m = this.ui.querySelector<HTMLElement>('.title-menu');
    const img = this.assets.get(TITLE_FILE);
    if (!m) return;
    let left = this.w * 0.05, bottom = this.h * 0.08;
    if (img) {
      const r = contain(this.w, this.h, img.width, img.height);
      left = r.x + r.w * 0.035;
      bottom = this.h - (r.y + r.h) + r.h * 0.05;
      const fit = r.h * 0.52; // the free corner is about half the art's height
      m.style.maxHeight = `${fit}px`;
    }
    const l = `${Math.round(left)}px`, b = `${Math.round(bottom)}px`;
    if (m.style.left !== l) m.style.left = l;
    if (m.style.bottom !== b) m.style.bottom = b;
  }

  private menu(html: string, actions: Record<string, () => void>) {
    this.ui.innerHTML = html;
    this.ui.querySelectorAll<HTMLElement>('[data-a]').forEach((el) => {
      el.addEventListener('click', (ev) => { ev.stopPropagation(); this.sfx.unlock(); this.sfx.play('ui'); actions[el.dataset.a!]?.(); });
    });
    const first = this.ui.querySelector<HTMLElement>('[autofocus], button');
    first?.focus({ preventScroll: true });
  }

  private clearMenu() { this.ui.innerHTML = ''; }

  showOptions(back: () => void) {
    /** Painted slider: track, candy-cane fill clipped to the value, ornament knob (the real range input sits on top). */
    const slider = (k: string, v: number) =>
      `<span class="slider" style="--p:${v / 100}"><span class="trk"></span><span class="fill"></span><input type="range" min="0" max="100" value="${v}" data-k="${k}"></span>`;
    const s = this.settings;
    this.menu(`
      <div class="menu panel">
        <h2>OPTIONS</h2>
        <label>VOLUME ${slider('volume', Math.round(s.volume * 100))}</label>
        <label>MUSIC ${slider('music', Math.round(s.music * 100))}</label>
        <label>SCREEN SHAKE ${slider('shake', Math.round(s.shake * 100))}</label>
        <label class="check"><input type="checkbox" data-k="reducedGore" ${s.reducedGore ? 'checked' : ''}> REDUCED GORE <small>(visuals only: confetti instead of blood)</small></label>
        <label>MENU STYLE <select data-k="skin"><option value="red"${s.skin !== 'purple' && s.skin !== 'green' ? ' selected' : ''}>CANDY CANE RED</option><option value="green"${s.skin === 'green' ? ' selected' : ''}>MISTLETOE GREEN</option><option value="purple"${s.skin === 'purple' ? ' selected' : ''}>MIDNIGHT PURPLE</option></select></label>
        <hr>
        <p class="hint">CONTROLS: aim with the mouse, click to shoot. Right-click, Q or the wheel swaps between shotgun and gift cannon. R or Space reloads. A/D side-steps in boss fights. E delivers. Esc pauses.<br>TOUCH: tap to shoot, GIFT toggles the cannon, RELOAD button, arrows to dodge.</p>
        <button data-a="back" autofocus>BACK</button>
      </div>`, { back });
    this.ui.querySelectorAll<HTMLInputElement>('input, select').forEach((el) => {
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
        const k = el.dataset.k as keyof Settings;
        if (k === 'reducedGore') s.reducedGore = el.checked;
        else if (k === 'skin') { s.skin = el.value === 'purple' || el.value === 'green' ? el.value : 'red'; this.applySkin(); }
        else { (s as any)[k] = Number(el.value) / 100; el.parentElement?.style.setProperty('--p', String(Number(el.value) / 100)); }
        this.sfx.setVolume(s.volume); this.sfx.setMusicVolume(s.music);
        if (this.sim) this.sim.reducedGore = s.reducedGore;
        saveSettings(s);
      });
    });
  }

  /** Purple or red menu art (a class on the UI layer swaps the 9-slice images). */
  applySkin() {
    const k = this.settings.skin ?? 'red';
    this.ui.classList.toggle('skin-red', k === 'red');
    this.ui.classList.toggle('skin-green', k === 'green');
  }

  showCredits() {
    if (this.sfx.ready) this.music('songSantaDown');
    this.menu(`
      <div class="menu panel">
        <h2>CREDITS</h2>
        <p><b>SLEIGH: WEST HOLLYWEIRD</b><br>A Tiny Mana Studios production.</p>
        <hr>
        <p>Design, code, art and generated score built with Claude.<br>Fonts: Bangers and Comic Neue (SIL Open Font License).</p>
        <hr>
        <p>All characters, venues and signage are fictional. No real drag performers, clubs or Santas were harmed.</p>
        <button data-a="back" autofocus>BACK</button>
      </div>`, { back: () => this.showTitle() });
  }

  startCard(chapter: ChapterId) {
    this.chapter = chapter;
    this.mode = 'card';
    this.clearMenu();
    this.input.enabled = false;
    this.sim = null;
    this.card = { t: 0, ready: false, progress: 0, tasks: [], done: 0, note: '' };
    const art = LOADERS[CHAPTERS[chapter].loader];
    const theme = THEME_OF[chapter];
    const boss = BOSS_THEME_OF[chapter];
    // every zombie the chapter can roll, plus its boss and survivors
    const ch = CHAPTERS[chapter];
    const survivors = ch.shots.flatMap((s) => s.survivors.map((sv) => SURVIVOR_ART[sv.id])).filter((c): c is SurvivorChar => !!c);
    const cast: SpriteChar[] = [...new Set<SpriteChar>([...chapterLooks(ch).map(zcharFor), ch.boss, ...survivors])];
    // the painted loader comes first so it's on screen right away; everything else queues behind it
    const artP = this.assets.load(art.file);
    // the chapter's song starts as soon as the card is up, and plays until the player starts
    const song = CARD_SONG_OF[chapter];
    void this.sfx.preloadTheme(song).then(() => { if (this.mode === 'card' && this.chapter === chapter) this.music(song); });
    const after = (f: string) => artP.then(() => this.assets.load(f));
    const tasks = [this.fontsReady, artP.then(() => this.sfx.preloadTheme(theme)), artP.then(() => this.sfx.preloadTheme(boss)), artP.then(() => this.sfx.preloadVoices(VOICE_FILES)), artP, after(BOSS_CARDS[CHAPTERS[chapter].boss].file),
      ...cast.flatMap((c) => spriteFiles(c).map((f) => after(f))),
      ...[...CHAPTERS[chapter].shots.map((s) => s.plate), CHAPTERS[chapter].arenaPlate].flatMap((p) => (p ? [p.bg, p.fg, p.tip?.clean, ...(p.tip?.cut ?? []).map((c) => c.file)].filter((f): f is string => !!f) : [])).map((f) => after(f)),
      ...(ch.boss === 'jesus' ? ['sprites/tree/unlit.webp', 'sprites/tree/lit.webp', 'sprites/bell.webp'].map((f) => after(f)) : []),
      ...[...FP_FILES, ...PROP_FILES].map((f) => after(f))];
    this.card.tasks = tasks;
    for (const t of tasks) Promise.resolve(t).finally(() => { this.card.done++; });
    Promise.allSettled(tasks).then(() => { if (this.mode === 'card') this.card.ready = true; });
  }

  beginChapter() {
    this.bossCard = null;
    this.sim = new Sim(this.chapter, { reducedGore: this.settings.reducedGore, seed: (Date.now() & 0xffff), atBoss: this.bossJump });
    this.sim.setView(this.w, this.h);
    this.hud.reset();
    this.mode = 'play'; this.paused = false;
    this.input.enabled = true; this.input.clear(); this.input.weapon = 'shotgun';
    this.canvas.classList.add('playing');
    this.clearMenu();
    this.sim.begin();
    this.sfx.preloadVoices(VOICE_FILES);
    this.music(THEME_OF[this.chapter]);
  }

  /** One-input retry: rails restart the chapter, a boss death restarts the boss (checkpoint). */
  retry() {
    if (!this.sim) return;
    this.bossCard = null;
    const atBoss = this.sim.phase === 'boss';
    this.sim = new Sim(this.chapter, { reducedGore: this.settings.reducedGore, seed: (Date.now() & 0xffff), atBoss });
    this.sim.setView(this.w, this.h);
    this.hud.reset();
    this.mode = 'play'; this.paused = false;
    this.input.enabled = true; this.input.clear();
    this.clearMenu();
    this.sim.begin();
    if (!atBoss) this.music(THEME_OF[this.chapter]);
  }

  togglePause() {
    if (this.mode !== 'play') return;
    this.paused = !this.paused;
    this.input.enabled = !this.paused;
    if (this.paused) {
      this.sfx.suspend();
      this.menu(`
        <div class="menu panel">
          <h2>PAUSED</h2>
          <button data-a="resume" autofocus>RESUME</button>
          <button data-a="restart">RESTART CHAPTER</button>
          <button data-a="options">OPTIONS</button>
          <button data-a="title">QUIT TO TITLE</button>
        </div>`, {
        resume: () => this.togglePause(),
        restart: () => { this.sfx.resume(); this.paused = false; this.beginChapter(); },
        options: () => this.showOptions(() => { this.paused = false; this.togglePause(); }),
        title: () => { this.sfx.resume(); this.showTitle(); },
      });
    } else {
      this.sfx.resume();
      this.clearMenu();
      this.input.clear();
    }
  }

  private finishChapter(stats: ChapterStats, finale: boolean) {
    this.run[this.chapter] = stats;
    this.input.enabled = false;
    this.music('victory');
    const rec = recordBest(BOARD_OF[this.chapter] as Exclude<Board, 'run'>, stats.time);
    const acc = stats.shots ? Math.round((stats.hits / stats.shots) * 100) : 0;
    const rank = gradeOf(stats, acc);
    const board: Board = BOARD_OF[this.chapter];
    const score = scoreOf(stats, acc, this.chapter);
    // a whole night counts only if every built chapter was played in one run
    const night = CHAPTER_ORDER.map((c) => this.run[c]);
    const fullNight = finale && night.every((r) => !!r);
    const played = night.filter((r): r is ChapterStats => !!r);
    const runScore = fullNight ? CHAPTER_ORDER.reduce((n, c) => n + (c === this.chapter ? score : scoreOf(this.run[c]!, accOf(this.run[c]!), c)), 0) : 0;
    let perfectLine = '';
    let fullRec = false;
    if (fullNight) {
      const chim = played.reduce((n, r) => n + r.chimneys, 0), chimTotal = played.reduce((n, r) => n + r.chimneysTotal, 0);
      const perfect = chim === chimTotal;
      const total = played.reduce((n, r) => n + r.time, 0);
      fullRec = recordBest('fullClear', total);
      perfectLine = perfect ? `<h3 class="perfect">PERFECT CHRISTMAS!</h3><p>Every chimney in West Hollyweird got its gift.</p>` : `<h3>CHRISTMAS-ISH</h3><p>${chim} of ${chimTotal} chimneys got gifts.</p>`;
      perfectLine += `<p>TOTAL TIME ${fmtTime(total)}${fullRec ? ' <b class="new">NEW BEST</b>' : ''}</p>`;
    } else if (finale) perfectLine = '<p>Play from Chapter 1 to go for a Perfect Christmas.</p>';
    setTimeout(() => {
      this.mode = 'results';
      this.menu(`
        <div class="menu panel results">
          <h2>${finale ? 'MIDNIGHT MASSACRE SURVIVED' : `${CHAPTERS[this.chapter].title}: CLEAR`}</h2>
          <div class="rank">${rank}</div>
          <table>
            <tr><td>TIME</td><td>${fmtTime(stats.time)}${rec ? ' <b class="new">NEW BEST</b>' : ''}</td></tr>
            <tr><td>KILLS</td><td>${stats.kills}</td></tr>
            <tr><td>HEADSHOTS</td><td>${stats.headshots}</td></tr>
            <tr><td>BEST COMBO</td><td>x${stats.bestCombo ?? 0}${(stats.bestMulti ?? 0) >= 2 ? ` · ${stats.bestMulti} IN ONE SHOT` : ''}</td></tr>
            <tr><td>ACCURACY</td><td>${acc}%</td></tr>
            <tr><td>CHIMNEYS</td><td>${stats.chimneys} / ${stats.chimneysTotal}</td></tr>
            <tr><td>QUEENS SAVED</td><td>${stats.saved} / ${stats.survivorsTotal}</td></tr>
            <tr class="score"><td>SCORE</td><td>${score.toLocaleString('en-US')}</td></tr>
            ${runScore ? `<tr class="score"><td>WHOLE NIGHT</td><td>${runScore.toLocaleString('en-US')}</td></tr>` : ''}
          </table>
          ${qualifies(board, score) || (runScore && qualifies('run', runScore)) ? `
          <div class="initials">
            <label for="initials">NEW HIGH SCORE! YOUR INITIALS</label>
            <input id="initials" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" value="SAN">
            <button data-a="save">SAVE</button>
          </div>` : ''}
          ${perfectLine}
          ${finale ? '' : '<button data-a="next" autofocus>CONTINUE</button>'}
          <button data-a="retry" ${finale ? 'autofocus' : ''}>RETRY CHAPTER</button>
          ${finale ? '<button data-a="again">PLAY FROM CHAPTER 1</button>' : ''}
          <button data-a="title">TITLE SCREEN</button>
        </div>`, {
        save: () => {
          const input = this.ui.querySelector<HTMLInputElement>('#initials');
          const row = (sc: number): ScoreRow => ({ name: cleanInitials(input?.value ?? ''), score: sc, rank, date: Date.now() });
          const placed = qualifies(board, score) ? addScore(board, row(score)) : -1;
          if (runScore && qualifies('run', runScore)) addScore('run', row(runScore));
          const box = this.ui.querySelector<HTMLElement>('.initials');
          if (box) box.outerHTML = `<div class="saved"><h3>${CHAPTERS[this.chapter].title}</h3>${this.scoreTable(board, placed)}</div>`;
          this.sfx.play('ui');
        },
        next: () => this.startCard(nextChapter(this.chapter) ?? 5),
        retry: () => this.startCard(this.chapter),
        again: () => { this.run = {}; this.startCard(1); },
        title: () => this.showTitle(),
      });
      const ini = this.ui.querySelector<HTMLInputElement>('#initials');
      if (ini) {
        ini.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.ui.querySelector<HTMLButtonElement>('[data-a="save"]')?.click(); });
        ini.addEventListener('focus', () => ini.select());
      }
    }, 900);
  }
}

const THEME_OF: Record<ChapterId, Theme> = { 1: 'ch1', 2: 'gym', 3: 'club', 4: 'mall', 5: 'ch4' };
/** Each chapter's sung number, played over its loading card. */
const CARD_SONG_OF: Record<ChapterId, Theme> = { 1: 'songKing', 2: 'songChest', 3: 'songDeath', 4: 'song4999', 5: 'songSilent' };
const BOSS_THEME_OF: Record<ChapterId, Theme> = { 1: 'boss1', 2: 'boss2', 3: 'boss3', 4: 'bossMall', 5: 'boss4' };
/** Score boards. The finale keeps its old 'ch4' board so saved scores survive the renumbering. */
const BOARD_OF: Record<ChapterId, Board> = { 1: 'ch1', 2: 'ch2', 3: 'club', 4: 'mall', 5: 'ch4' };

const accOf = (s: ChapterStats) => (s.shots ? Math.round((s.hits / s.shots) * 100) : 0);

/** Arcade points: kills and headshots, big bonuses for gifts and saves, plus accuracy and speed. */
function scoreOf(s: ChapterStats, acc: number, chapter: number) {
  const par = chapter === 1 ? 240 : chapter === 2 ? 220 : 300;
  return Math.round(s.kills * 100 + s.headshots * 50 + s.chimneys * 1000 + s.saved * 1500 + acc * 25 + Math.max(0, par - s.time) * 10 + (s.comboPts ?? 0));
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function gradeOf(s: ChapterStats, acc: number) {
  let score = 0;
  score += Math.min(40, acc * 0.5);
  score += s.chimneysTotal ? (s.chimneys / s.chimneysTotal) * 30 : 30;
  score += s.survivorsTotal ? (s.saved / s.survivorsTotal) * 20 : 20;
  score += Math.min(10, s.headshots);
  return score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 45 ? 'C' : 'D';
}
