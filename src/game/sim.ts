// SLEIGH rail-shooter simulation. DOM-free: the app feeds input + view size,
// renderer/audio read state and drain `events`. A retry is a fresh Sim.
import { JESUS, JESUS_WHO, ELF, ELF_WHO, COMBO } from './lines';
import { TUNING, SPRITES, zcharFor, NBox, SURVIVOR_ART } from '../config';
import { BRAWLERS, BrawlerDef, BrawlerPose, PROJ_ART, isBrawler } from './bosses';

import { BANTER, RECOGNISE } from './banter';
import { CHAPTERS, ChapterDef, ChapterId, ShotDef, CamKey, CHURCH, LOT, BARKS, BossKind, CAST_LOT, CAST_HILL, bossCast } from './chapters';
import { makeView, View, Cam, billboardRect, project, inRect, toCam, SRect } from './proj';
import type {
  FrameInput, GameEvent, SfxName, Zombie, Particle, Debris, Decal, LensSplat, Tag, Emerge,
  Survivor, Chimney, Gift, Projectile, ChapterStats,
} from './types';

export const MAX_PARTICLES = 800;
export const MAX_DEBRIS = 90;
export const MAX_DECALS = 260;
export const MAX_LENS = 14;

export type Phase = 'intro' | 'shot' | 'boss' | 'done';

export interface Boss {
  kind: BossKind;
  x: number; z: number;
  hp: number; maxHp: number;
  state: string; t: number; phase: 1 | 2 | 3;
  next: string;
  gates: { p2: boolean; p3: boolean; dead: boolean };
  hitFlash: number; bellSwing: number;
  pulseR: number; pulseOn: boolean;
  walkT: number; rings: number;
  lane: number; cycles: number;
  /** Rudolph: 1 facing right (as painted), -1 mirrored */
  face: number;
  /** Chad: pellets landed on the raised dumbbell this throw (enough of them knocks it onto his head) */
  weakHits?: number;
  /** Brawlers: where in the attack cycle they are, and the lanes a special move will hit */
  step?: number;
  danger?: number[];
}


export interface Mark { x: number; z: number; w: number; d: number; lane: number; row: number; state: 'warn' | 'up' | 'down'; t: number }

export interface SimOptions {
  seed?: number;
  reducedGore?: boolean;
  /** Checkpoint: start at the boss arena. */
  atBoss?: boolean;
}

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function evalPath(keys: CamKey[], t: number, out: Cam): Cam {
  let a = keys[0], b = keys[keys.length - 1];
  if (t <= a.t) b = a;
  else if (t >= b.t) a = b;
  else for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].t && t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  const k = a === b ? 0 : smooth((t - a.t) / (b.t - a.t));
  const l = (p: number | undefined, q: number | undefined, d: number) => (p ?? d) + ((q ?? d) - (p ?? d)) * k;
  out.x = l(a.x, b.x, 0); out.z = l(a.z, b.z, 0); out.yaw = l(a.yaw, b.yaw, 0); out.y = l(a.y, b.y, 1.6); out.roll = l(a.roll, b.roll, 0); out.hz = l(a.hz, b.hz, 0.42);
  return out;
}

type HitBody =
  | { kind: 'z'; z: Zombie; r: { body: SRect; head: SRect; armL: SRect; armR: SRect; rz: number }; rz: number }
  | { kind: 's'; s: Survivor; r: SRect; rz: number }
  | { kind: 'p'; p: Projectile; r: SRect; rz: number };

/** The elf says hello once per connection, not at the start of every chapter. */
let elfGreeted = false;

export class Sim {
  readonly chapter: ChapterDef;
  readonly rnd: () => number;
  reducedGore: boolean;
  view: View = makeView(960, 540);
  cam: Cam = { x: 0, y: 1.6, z: 0, yaw: 0, roll: 0 };
  phase: Phase = 'intro';
  time = 0;
  events: GameEvent[] = [];

  hp = TUNING.playerHp;
  loaded = TUNING.shellsLoadedMax;
  /** Player 2: Santa's Little Helper. Shares Santa's hearts and gifts; joins when a second phone does. */
  elf = { on: false, loaded: TUNING.elfCylinder, reloadT: 0, cd: 0, recoil: 0, muzzle: 0, shots: 0, /** double-damage rounds left from a speedloader */ hot: 0 };
  spare: number;
  gifts: number;
  present: boolean; // the final present (chapter 4)
  reloadT = 0; cooldown = 0; invuln = 0; emptyCd = 0; giftCd = 0;
  dead = false;
  recoil = 0; muzzle = 0; lob = 0;
  outcome: 'running' | 'dead' | 'clear' = 'running';
  stats: ChapterStats;

  zombies: Zombie[] = [];
  survivors: Survivor[] = [];
  chimneys: Chimney[] = [];
  giftsInFlight: Gift[] = [];
  projectiles: Projectile[] = [];
  particles: Particle[] = [];
  debris: Debris[] = [];
  decals: Decal[] = [];
  lens: LensSplat[] = [];
  tags: Tag[] = [];
  marks: Mark[] = [];
  ammoDrops: { id: number; x: number; z: number; t: number; kind?: 'shells' | 'speedloader' }[] = [];
  scene: string;

  shotIdx = -1;
  shot: ShotDef | null = null;
  railT = 0; elapsed = 0; holdIdx = 0; holding = false; holdT = 0;
  private spawned = new Set<string>();
  private groupIds = new Map<string, number[]>();
  private barked = new Set<string>();
  transition: { t: number; dur: number; kind: string; fired: boolean; fn: () => void } | null = null;

  lane = 1;
  boss: Boss | null = null;
  ringId = 0;
  spawningStopped = false;
  treeLit = false; treeLitT = 0;
  private outroT = -1;
  private deliverPath: CamKey[] | null = null;
  private atBoss = false;

  private nextId = 0;
  private groanT = 2.5;
  private barkCd = 0;
  private panelCd = 0;
  /** current kill chain and how long it has left */
  combo = 0; comboT = 0;
  /** kills landed by the blast being resolved (their headshot panels wait for the blast's own callout) */
  private blastKills: { x: number; z: number; head: boolean }[] | null = null;
  private killTimes: number[] = [];
  private timmyDone = false;

  constructor(chapterId: ChapterId, opts: SimOptions = {}) {
    this.chapter = CHAPTERS[chapterId];
    this.rnd = mulberry32(opts.seed ?? 1225);
    this.reducedGore = !!opts.reducedGore;
    this.spare = TUNING.startSpare;
    this.gifts = this.chapter.gifts;
    this.present = this.chapter.boss === 'jesus';
    const ch = this.chapter.shots.reduce((n, s) => n + s.chimneys.length, 0);
    const sv = this.chapter.shots.reduce((n, s) => n + s.survivors.length, 0);
    this.stats = { kills: 0, shots: 0, hits: 0, headshots: 0, chimneys: 0, chimneysTotal: ch, saved: 0, survivorsTotal: sv, time: 0, bestCombo: 0, bestMulti: 0, comboPts: 0 };
    this.scene = this.chapter.shots[0]?.kind ?? this.chapter.arena;
    if (opts.atBoss) {
      this.spare = this.chapter.boss === 'jesus' ? TUNING.finaleSpare : TUNING.startSpare;
      this.atBoss = true;
      this.scene = this.chapter.arena;
    } else if (this.chapter.shots.length) {
      evalPath(this.chapter.shots[0].keys, 0, this.cam);
    }
  }

  setView(w: number, h: number) { this.view = makeView(w, h); this.syncHorizon(); }
  /** The horizon follows the camera (shots matched to a painted plate move it). */
  private syncHorizon() { this.view.hy = Math.round(this.view.h * (this.cam.hz ?? 0.42)); }

  // ---------------------------------------------------------------- utils
  emit(e: GameEvent) { this.events.push(e); }
  sfx(name: SfxName, x?: number, z?: number, vol = 1) {
    let pan = 0;
    if (x !== undefined && z !== undefined) {
      const c = toCam(this.cam, x, z);
      pan = Math.max(-1, Math.min(1, c.rx / Math.max(2, Math.abs(c.rz))));
      vol *= Math.max(0.2, 1 - Math.hypot(c.rx, c.rz) / 45);
    }
    this.emit({ t: 'sfx', name, vol, pan });
  }
  bark(text: string, who?: string, force = false, zombie = false) {
    if (!force && this.barkCd > 0) return;
    this.barkCd = 3.2;
    this.emit({ t: 'bark', text, who, zombie });
  }
  // Santa now and then recognises someone he just shot (an old name off his list)
  private recogCd = 12;
  private recognised = new Set<string>();
  private recognise(z: Zombie) {
    const lines = RECOGNISE[z.look];
    if (!lines || this.recogCd > 0 || this.barkCd > 0 || this.reply || this.phase !== 'shot') return;
    const line = this.pick(lines);
    if (this.recognised.has(line) || this.rnd() > 0.35) return;
    this.recognised.add(line);
    this.recogCd = 22;
    this.bark(line, undefined, true);
  }

  // zombie trash talk: one heckle at a time, Santa answers a beat later
  private tauntCd = 5;
  private reply: { text: string; t: number; who?: string } | null = null;
  private heckle(z: Zombie) {
    const v = BANTER[z.look];
    if (!v || this.tauntCd > 0 || this.reply || this.barkCd > 0) return; // busy: this zombie gets another chance
    z.taunted = true;
    if (this.rnd() > 0.6) return;
    const b = this.pick(v.lines);
    this.bark(b.line, v.name, true, true);
    this.reply = { text: b.reply, t: 1.5 + b.line.length * 0.035 };
    this.tauntCd = 8;
  }
  private pick<T>(a: T[]): T { return a[Math.floor(this.rnd() * a.length)]; }

  // ---- Zombie Jesus and the elf talk
  private jesusCd = 0;
  private elfCd = 0;
  private elfSeen = false;
  private elfBanterCd = 30;
  private elfBanterUsed = new Set<number>();
  /** Zombie Jesus talks over everyone, but not too often. */
  private jesusSay(lines: string | string[], chance = 1, cd = 5) {
    if (this.jesusCd > 0 || this.rnd() > chance) return false;
    this.jesusCd = cd; this.reply = null;
    this.bark(typeof lines === 'string' ? lines : this.pick(lines), JESUS_WHO, true, true);
    return true;
  }
  /** The elf only pipes up when nobody else is talking. */
  private elfSay(lines: string | string[], chance = 1, cd = 8) {
    if (!this.elf.on || this.elfCd > 0 || this.barkCd > 0 || this.reply || this.rnd() > chance) return false;
    this.elfCd = cd;
    this.bark(typeof lines === 'string' ? lines : this.pick(lines), ELF_WHO, true);
    return true;
  }
  private updateElfVoice(dt: number) {
    const on = this.elf.on;
    if (on !== this.elfSeen) {
      this.elfSeen = on;
      if (on && !elfGreeted) { elfGreeted = true; this.elfCd = 6; this.reply = { text: this.pick(ELF.join), t: 0.4, who: ELF_WHO }; }
      if (!on) elfGreeted = false;
    }
    // now and then, between fights, the elf needles Santa and gets an answer
    if (!on || this.phase !== 'shot' || this.transition) return;
    if ((this.elfBanterCd -= dt) > 0 || this.reply || this.barkCd > 0 || this.elfBanterUsed.size >= ELF.banter.length) return;
    const free = ELF.banter.map((_, i) => i).filter((i) => !this.elfBanterUsed.has(i));
    const i = this.pick(free);
    this.elfBanterUsed.add(i);
    const b = ELF.banter[i];
    this.bark(b.line, ELF_WHO, true);
    this.reply = { text: b.reply, t: 1.5 + b.line.length * 0.035 };
    this.elfCd = 10; this.elfBanterCd = 40 + this.rnd() * 20;
  }
  private lastLooks: number[] = [];
  /** A random look from a weighted cast, avoiding the last few picks so a wave reads as a crowd. */
  private castLook(cast: number[]): number {
    let l = this.pick(cast);
    for (let tries = 0; tries < 6 && this.lastLooks.includes(l); tries++) l = this.pick(cast);
    this.lastLooks = [...this.lastLooks.slice(-2), l];
    return l;
  }
  private panel(text: string, color: string) { if (this.panelCd > 0) return; this.panelCd = 0.9; this.emit({ t: 'panel', text, color }); }
  get running() { return this.phase !== 'intro' && this.phase !== 'done' && !this.dead; }
  get inCombat() { return this.phase === 'boss' || (this.holding && this.activeHorde() > 0); }
  activeHorde() { return this.zombies.filter((z) => z.state !== 'dead' && z.state !== 'pending').length; }

  private makeZombie(x: number, z: number, emerge: Emerge, ex = 0, look = 0, group?: string): Zombie {
    const zb: Zombie = {
      id: this.nextId++, group, look, x, z, y: 0,
      hx: x, hz: z, off: (this.rnd() - 0.5) * 1.6,
      hp: TUNING.zombieHp, state: 'emerge', t: 0, emerge, ex,
      speed: TUNING.zombieSpeed * (0.8 + this.rnd() * 0.45),
      armsLost: 0, headless: false, attackT: 0, cooldown: 0.4 + this.rnd() * 0.6,
      hitFlash: 0, stagger: 0, walkT: this.rnd() * 5, revivedRing: -1, corpse: null, collapseT: 0,
    };
    if (emerge === 'bush' || emerge === 'climb' || emerge === 'door') zb.x = x + ex;
    return zb;
  }

  spawn(x: number, z: number, emerge: Emerge, ex = 0, look = 0, group?: string): Zombie {
    if (emerge === 'door' && ex === 0) ex = x > 0 ? 1.2 : -1.2;
    const zb = this.makeZombie(x, z, emerge, ex, look, group);
    this.zombies.push(zb);
    if (emerge === 'window') this.shatter(x, 1.2, z, 18);
    if (emerge === 'rise' && this.scene === 'pool') this.splash(x, z);
    return zb;
  }

  // ---------------------------------------------------------------- flow
  /** Dismiss the chapter card and start the clock. */
  begin() {
    if (this.phase !== 'intro') return;
    if (this.atBoss || !this.chapter.shots.length) { this.enterBoss(); return; }
    this.phase = 'shot';
    this.loadShot(0);
  }

  private startTransition(kind: string, dur: number, fn: () => void) {
    this.transition = { t: 0, dur, kind, fired: false, fn };
    this.emit({ t: 'scene', id: kind });
  }

  private loadShot(i: number) {
    this.closeChimneys();
    this.shotIdx = i;
    const s = this.chapter.shots[i];
    this.shot = s;
    this.railT = 0; this.elapsed = 0; this.holdIdx = 0; this.holding = false; this.holdT = 0;
    this.spawned = new Set(); this.groupIds = new Map(); this.barked = new Set();
    this.zombies = []; this.survivors = []; this.projectiles = []; this.giftsInFlight = [];
    this.clearFx();
    this.scene = s.kind;
    this.chimneys = s.chimneys.map((c) => ({ ...c, state: 'open', t: 0, pending: false }));
    evalPath(s.keys, 0, this.cam);
    if (s.enter === 'climb') this.sfx('climb');
    if (s.enter === 'splash') this.sfx('splash');
  }

  private closeChimneys() { for (const c of this.chimneys) if (c.state === 'open') c.state = 'missed'; }

  private nextShot() {
    if (this.shotIdx + 1 < this.chapter.shots.length) this.loadShot(this.shotIdx + 1);
    else this.enterBoss();
  }

  private enterBoss() {
    this.closeChimneys();
    this.phase = 'boss';
    this.shot = null;
    this.zombies = []; this.survivors = []; this.projectiles = []; this.giftsInFlight = [];
    this.clearFx();
    this.scene = this.chapter.arena;
    this.chimneys = [];
    this.lane = 1;
    this.cam.x = TUNING.laneX[1]; this.cam.z = 0; this.cam.y = 1.6; this.cam.yaw = 0; this.cam.roll = 0;
    const ap = this.chapter.arenaPlate;
    this.cam.hz = ap ? ap.vp[1] / ap.size[1] : 0.42; this.syncHorizon();
    const kind = this.chapter.boss;
    const base: Boss = {
      kind, x: 0, z: 0, hp: 0, maxHp: 0, state: 'enter', t: 0, phase: 1, next: '',
      gates: { p2: false, p3: false, dead: false }, hitFlash: 0, bellSwing: 0, pulseR: 0, pulseOn: false, walkT: 0, rings: 0, lane: 1, cycles: 0, face: 1,
    };
    if (kind === 'jesus') {
      this.boss = { ...base, z: CHURCH.doorZ, hp: TUNING.bossHp, maxHp: TUNING.bossHp, next: 'bell' };
      CHURCH.spawns.forEach((s, i) => {
        const z = this.makeZombie(s.x, s.z, 'rise', 0, this.castLook(CAST_HILL));
        z.enc = s.enc; z.state = 'pending'; z.t = -(2.6 + i * 0.7);
        this.zombies.push(z);
      });
    } else if (isBrawler(kind)) {
      // walks out from the back of the arena
      const d = BRAWLERS[kind], hp = TUNING[`${kind}Hp`];
      this.boss = { ...base, x: 0, z: d.startZ, hp, maxHp: hp, next: d.cycle[0], step: 0 };
    } else {
      this.boss = { ...base, x: LOT.wreck.x, z: LOT.wreck.z - 1.5, hp: TUNING.rudolphHp, maxHp: TUNING.rudolphHp, next: 'charge' };
    }
    this.emit({ t: 'bossIntro', name: this.chapter.bossName, tag: this.chapter.bossTag });
    this.bark(this.chapter.bossIntro, undefined, true);
    if (this.elf.on && kind !== 'jesus') { this.reply = { text: this.pick(ELF.boss), t: 1.2 + this.chapter.bossIntro.length * 0.06, who: ELF_WHO }; this.elfCd = 8; }
  }

  // ---------------------------------------------------------------- update
  update(dt: number, input: FrameInput) {
    dt = Math.min(dt, 1 / 20);
    this.syncHorizon();
    if (this.running && !this.transition) { this.time += dt; this.stats.time = this.time; }
    if (this.reloadT > 0) this.tickReload(dt);
    const e = this.elf;
    e.cd = Math.max(0, e.cd - dt); e.recoil = Math.max(0, e.recoil - dt * 6); e.muzzle = Math.max(0, e.muzzle - dt);
    if (e.reloadT > 0 && (e.reloadT -= dt) <= 0) { e.loaded = TUNING.elfCylinder; this.sfx('reload', undefined, undefined, 0.7); }
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.emptyCd = Math.max(0, this.emptyCd - dt);
    this.giftCd = Math.max(0, this.giftCd - dt);
    this.barkCd = Math.max(0, this.barkCd - dt);
    this.tauntCd = Math.max(0, this.tauntCd - dt);
    this.recogCd = Math.max(0, this.recogCd - dt);
    if (this.reply && (this.reply.t -= dt) <= 0) { this.bark(this.reply.text, this.reply.who, true); this.reply = null; this.barkCd = 3.5; }
    this.jesusCd = Math.max(0, this.jesusCd - dt); this.elfCd = Math.max(0, this.elfCd - dt);
    this.updateElfVoice(dt);
    this.panelCd = Math.max(0, this.panelCd - dt);
    if (this.combo && (this.comboT -= dt) <= 0) this.endCombo(false);
    this.recoil = Math.max(0, this.recoil - dt * 5);
    this.lob = Math.max(0, this.lob - dt * 3);
    this.muzzle = Math.max(0, this.muzzle - dt);

    if (this.transition) {
      const tr = this.transition;
      tr.t += dt;
      if (!tr.fired && tr.t >= tr.dur / 2) { tr.fired = true; tr.fn(); }
      if (tr.t >= tr.dur && this.transition === tr) this.transition = null;
    }

    if (this.running && !this.transition) this.handleInput(input);
    if (this.phase === 'shot') this.updateShot(dt);
    else if (this.phase === 'boss') this.updateBossPhase(dt, input);

    if (this.phase !== 'intro') { this.updateZombies(dt); this.updateSurvivors(dt); }
    this.updateGifts(dt);
    this.updateProjectiles(dt);
    this.updateFx(dt);
    this.refreshScreenRects();

    this.groanT -= dt;
    if (this.groanT <= 0) {
      this.groanT = 2 + this.rnd() * 3.5;
      const live = this.zombies.filter((z) => z.state !== 'dead' && z.state !== 'pending');
      if (live.length) { const z = live[Math.floor(this.rnd() * live.length)]; this.sfx('groan', z.x, z.z, 0.7); }
    }
  }

  private handleInput(input: FrameInput) {
    if (this.elf.on) {
      const ex = input.ax2 ?? input.ax, ey = input.ay2 ?? input.ay;
      if (input.reload2) this.elfReload();
      if (input.gift2) this.fireGift(ex, ey);
      else if (input.fire2) this.elfTrigger(ex, ey);
    }
    if (input.reload) this.startReload();
    if (input.gift) this.fireGift(input.ax, input.ay);
    else if (input.fire) this.trigger(input.ax, input.ay);
    if (input.interact) { const t = this.tags.find((q) => q.enabled); if (t) this.useTag(t); }
  }

  private updateShot(dt: number) {
    const s = this.shot!;
    this.elapsed += dt;
    s.spawns.forEach((sp, i) => {
      const key = `z${i}`;
      if (this.spawned.has(key) || sp.at > this.elapsed) return;
      this.spawned.add(key);
      const z = this.spawn(sp.x, sp.z, sp.emerge, sp.ex ?? 0, s.cast ? this.castLook(s.cast) : sp.look ?? 0, sp.group);
      if (sp.spd) z.speed *= sp.spd;
      if (sp.group) { const a = this.groupIds.get(sp.group) ?? []; a.push(z.id); this.groupIds.set(sp.group, a); }
    });
    s.survivors.forEach((sv) => {
      const key = `s${sv.id}`;
      if (this.spawned.has(key) || sv.at > this.elapsed) return;
      this.spawned.add(key);
      const a = this.spawn(sv.attacker.x, sv.attacker.z, sv.attacker.emerge, sv.attacker.ex ?? 0, sv.attacker.look);
      a.prey = sv.id;
      this.survivors.push({ id: sv.id, name: sv.name, look: sv.look, x: sv.x, z: sv.z, state: 'danger', t: 0, attackerId: a.id, thanks: sv.thanks, reward: sv.reward, shotT: 0 });
      this.bark('HELP! Somebody! Anybody with a big gun!', sv.name, true);
    });
    for (const b of s.barks) {
      if (this.barked.has(b.text) || b.at > this.elapsed) continue;
      this.barked.add(b.text);
      this.bark(b.text, undefined, true);
    }
    const hold = s.holds[this.holdIdx];
    if (!this.holding && hold && this.railT >= hold.at) { this.holding = true; this.holdT = 0; this.railT = hold.at; }
    if (this.holding) {
      this.holdT += dt;
      let release = false;
      if (hold.until === 'clear') {
        const groupSpawns = s.spawns.map((sp, i) => ({ sp, i })).filter((q) => q.sp.group === hold.group);
        const allSpawned = groupSpawns.every((q) => this.spawned.has(`z${q.i}`));
        const ids = this.groupIds.get(hold.group ?? '') ?? [];
        const alive = this.zombies.some((z) => (ids.includes(z.id) || z.prey) && z.state !== 'dead');
        const danger = this.survivors.some((v) => v.state === 'danger');
        release = (allSpawned && !alive && !danger) || this.holdT > (hold.max ?? 10);
      } else {
        const open = this.chimneys.some((c) => c.state === 'open' || c.pending);
        release = !open || this.holdT > (hold.max ?? 8) || (this.gifts <= 0 && !this.giftsInFlight.length);
      }
      if (release) { this.holding = false; this.holdIdx++; }
    } else {
      this.railT += dt;
      const end = s.keys[s.keys.length - 1].t;
      if (this.railT >= end) {
        this.railT = end;
        if (!this.transition) {
          const nxt = this.chapter.shots[this.shotIdx + 1];
          this.startTransition(nxt?.enter ?? 'whoosh', 0.5, () => this.nextShot());
        }
      }
    }
    evalPath(s.keys, this.railT, this.cam);
    if (s.plate) this.cam.hz = s.plate.vp[1] / s.plate.size[1];
    this.syncHorizon();
    if (!this.holding && this.railT < s.keys[s.keys.length - 1].t) this.cam.y += Math.abs(Math.sin(this.railT * 9)) * 0.05;
  }

  // ---------------------------------------------------------------- weapons
  private tickReload(dt: number) {
    this.reloadT -= dt;
    if (this.reloadT <= 0) {
      const take = Math.min(TUNING.shellsLoadedMax - this.loaded, this.spare);
      this.loaded += take; this.spare -= take;
      this.sfx('reload', undefined, undefined, 0.8);
    }
  }

  startReload() {
    if (this.reloadT > 0 || this.loaded >= TUNING.shellsLoadedMax || this.spare <= 0 || this.dead) return;
    this.reloadT = TUNING.reloadTime;
    this.sfx('reload', undefined, undefined, 0.35);
    if (this.rnd() < 0.15) this.bark(this.pick(BARKS.reload));
  }

  /** Tap/click: use a tag under the pointer, else fire the shotgun. */
  trigger(ax: number, ay: number) {
    for (const tag of this.tags) if (tag.enabled && tag.rect && inRect(tag.rect, ax, ay)) { this.useTag(tag); return; }
    if (this.cooldown > 0) return;
    if (this.loaded <= 0) {
      if (this.reloadT <= 0) {
        if (this.spare > 0) this.startReload();
        else if (this.emptyCd <= 0) { this.emptyCd = 0.6; this.sfx('empty'); this.bark(this.pick(BARKS.empty)); }
      }
      return;
    }
    if (this.reloadT > 0) this.reloadT = 0;
    this.fire(ax, ay);
  }

  // ---- Santa's Little Helper (player 2)
  elfReload() {
    const e = this.elf;
    if (e.reloadT > 0 || e.loaded >= TUNING.elfCylinder || this.dead) return;
    e.reloadT = TUNING.elfReload;
    this.sfx('reload', undefined, undefined, 0.3);
    this.elfSay(e.loaded === 0 && this.rnd() < 0.4 ? ELF.dry : ELF.reload, 0.3, 9);
  }

  elfTrigger(ax: number, ay: number) {
    const e = this.elf;
    for (const tag of this.tags) if (tag.enabled && tag.rect && inRect(tag.rect, ax, ay)) { this.useTag(tag); return; }
    if (e.cd > 0) return;
    // like Santa's shotgun, pulling the trigger with rounds left cancels a reload (no dead trigger after an accidental flick)
    if (e.reloadT > 0) { if (e.loaded > 0) e.reloadT = 0; else return; }
    if (e.loaded <= 0) { this.elfReload(); return; }
    e.loaded--; e.cd = TUNING.elfCooldown; e.recoil = 1; e.muzzle = 0.06; e.shots++;
    this.stats.shots++;
    this.sfx('pistol');
    // one heavy, accurate bullet
    const hot = e.hot > 0; if (hot) e.hot--;
    const r = this.blast(ax, ay, 1, TUNING.spread * this.view.h, TUNING.elfDamage * (hot ? 2 : 1));
    if (!(r.heads && this.elfSay(ELF.headshot, 0.3, 8)) && r.kills) this.elfSay(ELF.kill, 0.12, 10);
    if (e.loaded === 0) this.elfReload();
  }

  fire(ax: number, ay: number) {
    this.loaded--; this.cooldown = TUNING.shotCooldown; this.recoil = 1; this.muzzle = 0.06;
    this.stats.shots++;
    this.sfx('shot');
    this.emit({ t: 'shake', amt: 3 });
    this.blast(ax, ay, TUNING.pellets, TUNING.spread * this.view.h, 1);
  }

  /** Pellets (or one bullet) at a screen point. `power` scales damage per hit; a power-3 bullet takes a head off. */
  private blast(ax: number, ay: number, pellets: number, R: number, power: number) {
    const bodies: HitBody[] = [];
    for (const z of this.zombies) {
      if (z.state === 'dead' || z.state === 'pending') continue;
      const r = this.zombieRects(z); if (r) bodies.push({ kind: 'z', z, r, rz: r.rz });
    }
    for (const s of this.survivors) {
      if (s.state !== 'danger' && s.state !== 'saved') continue;
      const r = this.survivorRect(s); if (r) bodies.push({ kind: 's', s, r, rz: r.rz });
    }
    for (const p of this.projectiles) {
      const r = billboardRect(this.view, this.cam, p.x, p.z, 0.9, 0.9, p.y - 0.45); if (r && r.rz > 0.5) bodies.push({ kind: 'p', p, r, rz: r.rz });
    }
    bodies.sort((a, b) => a.rz - b.rz);
    const zHits = new Map<Zombie, { dmg: number; head: number; armL: number; armR: number }>();
    const sHit = new Set<Survivor>();
    const pHit = new Set<Projectile>();
    let bossDmg = 0, any = false;
    const bossR = this.boss && this.boss.state !== 'dead' && this.boss.state !== 'enter' ? this.bossRects() : null;
    // shotgun up close: the nearer the zombie you're aiming at, the wider and harder the blast
    let close = 0;
    if (pellets > 1) {
      let rz = Infinity;
      for (const b of bodies) if (b.kind === 'z' && inRect({ x: b.r.body.x - R, y: b.r.body.y - R, w: b.r.body.w + 2 * R, h: b.r.body.h + 2 * R }, ax, ay)) rz = Math.min(rz, b.rz);
      close = Math.max(0, Math.min(1, (TUNING.closeRange - rz) / (TUNING.closeRange - 2.5)));
    }
    const spreadR = R * (1 + TUNING.closeSpread * close), zPower = power * (1 + TUNING.closeDamage * close);
    for (let i = 0; i < pellets; i++) {
      const a = this.rnd() * Math.PI * 2, d = Math.sqrt(this.rnd()) * spreadR * (i === 0 ? 0.15 : 1);
      const px = ax + Math.cos(a) * d, py = ay + Math.sin(a) * d;
      let nearest = Infinity, done = false;
      for (const b of bodies) {
        if (b.kind === 'z') {
          const rr = b.r;
          if (!inRect(rr.body, px, py)) continue;
          const z = b.z;
          const h = zHits.get(z) ?? { dmg: 0, head: 0, armL: 0, armR: 0 };
          if (h.dmg >= z.hp) continue; // already a goner: the pellet carries on into whoever is next
          if (!z.headless && inRect(rr.head, px, py)) { h.dmg += 2 * zPower; h.head++; }
          else if (!(z.armsLost & 1) && inRect(rr.armL, px, py)) { h.dmg += zPower; h.armL += Math.min(2, power); }
          else if (!(z.armsLost & 2) && inRect(rr.armR, px, py)) { h.dmg += zPower; h.armR += Math.min(2, power); }
          else h.dmg += zPower;
          zHits.set(z, h);
          this.bleedAt(z.x, z.z, px, py);
        } else if (b.kind === 's') {
          if (!inRect(b.r, px, py)) continue;
          sHit.add(b.s);
        } else {
          if (!inRect(b.r, px, py)) continue;
          pHit.add(b.p);
        }
        nearest = b.rz; done = true; any = true;
        break;
      }
      if (!done && bossR && inRect(bossR.body, px, py) && bossR.rz < nearest) {
        const wi = bossR.weaks.findIndex((w) => inRect(w, px, py));
        const weak = wi >= 0;
        bossDmg += (weak ? 2 : 1) * power * TUNING.bossPellet; any = true;
        const b = this.boss!;
        if (weak && isBrawler(b.kind)) this.brawlerWeakHit(b, bossR.weaks[wi]);
        else if (weak) this.sparkle(b.kind === 'rudolph' ? this.rudolphNose(b).x : b.x, bossR.weakY, b.z - 0.1, b.kind === 'jesus' ? '#b6ff6a' : '#ff2340');
        else this.bleedWorld(b.x + (this.rnd() - 0.5) * 0.8, 1.2 + this.rnd() * 1.4, b.z, 3);
      }
    }
    if (any) this.stats.hits++;
    let kills = 0, heads = 0;
    this.blastKills = [];
    for (const [z, h] of zHits) if (this.damageZombie(z, h)) { kills++; if (h.head) heads++; }
    const landed = this.blastKills; this.blastKills = null;
    if (landed.length >= 2) this.multiKill(landed);
    else if (landed.length === 1 && landed[0].head) this.headshotPanel();
    // Santa's shotgun hitting nothing at all, with zombies about, breaks the chain (the elf's misses don't)
    if (!any && pellets > 1 && this.combo && this.activeHorde() > 0) this.endCombo(true);
    for (const s of sHit) this.shootSurvivor(s);
    for (const p of pHit) this.popProjectile(p);
    if (bossDmg) this.damageBoss(bossDmg);
    for (const a of this.ammoDrops) {
      const r = billboardRect(this.view, this.cam, a.x, a.z, 0.9, 0.7, 0);
      if (!r || !inRect({ x: r.x - 10, y: r.y - 10, w: r.w + 20, h: r.h + 20 }, ax, ay)) continue;
      a.t = 99; this.sfx('pickup');
      if (a.kind === 'speedloader') {
        const e = this.elf;
        e.loaded = TUNING.elfCylinder; e.reloadT = 0; e.hot = TUNING.elfCylinder;
        this.sfx('reload', undefined, undefined, 0.8);
        this.emit({ t: 'toast', text: 'SPEEDLOADER! HOT LOADS' });
      } else { this.spare += 4; this.emit({ t: 'toast', text: '+4 SHELLS' }); }
    }
    this.ammoDrops = this.ammoDrops.filter((a) => a.t < 30);
    return { kills, heads };
  }

  /** Gift cannon: lob a present at the pointer. Chimneys score; anything else goes boom. */
  fireGift(ax: number, ay: number) {
    if (this.giftCd > 0) return;
    if (this.gifts <= 0) { this.sfx('deny'); this.emit({ t: 'toast', text: 'NO GIFTS LEFT' }); this.giftCd = 0.4; return; }
    this.gifts--; this.giftCd = 0.55; this.lob = 1;
    this.sfx('cannon');
    const v = this.view, cam = this.cam;
    let target: { x: number; y: number; z: number } | null = null;
    let chimney: Chimney | null = null;
    for (const c of this.chimneys) {
      if (c.state !== 'open' || c.pending) continue;
      const r = this.chimneyRect(c);
      if (r && inRect({ x: r.x - r.w * 0.35, y: r.y - r.h * 0.6, w: r.w * 1.7, h: r.h * 1.6 }, ax, ay)) { chimney = c; target = { x: c.x, y: c.y + 0.15, z: c.z }; break; }
    }
    if (!target) {
      const zb = this.zombies.find((z) => { if (z.state === 'dead' || z.state === 'pending') return false; const r = this.zombieRects(z); return !!r && inRect(r.body, ax, ay); });
      if (zb) target = { x: zb.x, y: 1, z: zb.z };
      else if (this.boss && this.boss.state !== 'dead') { const br = this.bossRects(); if (br && inRect(br.body, ax, ay)) target = { x: this.boss.x, y: 1.5, z: this.boss.z }; }
    }
    if (!target) {
      const rx = (ax - v.w / 2) / v.F, ry = (v.hy - ay) / v.F;
      let dist = 20, y = 0;
      if (ry < -0.02) dist = Math.min(30, cam.y / -ry); else y = cam.y + ry * dist;
      const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
      const wx = rx * dist, wz = dist;
      target = { x: cam.x + wx * c + wz * s, y: ry < -0.02 ? 0 : y, z: cam.z - wx * s + wz * c };
    }
    if (chimney) chimney.pending = true;
    const sx = cam.x + Math.cos(cam.yaw) * 0.5, sz = cam.z + 0.6;
    this.giftsInFlight.push({ x0: sx, y0: 1.2, z0: sz, x1: target.x, y1: target.y, z1: target.z, t: 0, dur: TUNING.giftFlight, chimney: chimney ? chimney.id : null, spin: this.rnd() * 6, color: Math.floor(this.rnd() * 4) });
  }

  private updateGifts(dt: number) {
    for (const g of this.giftsInFlight) {
      g.t += dt; g.spin += dt * 9;
      if (g.t < g.dur) continue;
      if (g.chimney) {
        const c = this.chimneys.find((q) => q.id === g.chimney);
        if (c) {
          c.state = 'hit'; c.pending = false; c.t = 0;
          this.stats.chimneys++;
          this.sfx('chime'); this.sfx('giftBoom', c.x, c.z, 0.6);
          this.confetti(c.x, c.y + 0.4, c.z, 50);
          this.panel('DELIVERED!', '#ffc83a');
          this.bark(this.pick(BARKS.chimney));
          this.emit({ t: 'stamp', text: 'DELIVERED', color: '#ffc83a', sub: `${this.stats.chimneys} / ${this.stats.chimneysTotal} CHIMNEYS` });
        }
      } else {
        this.sfx('giftBoom', g.x1, g.z1);
        this.emit({ t: 'shake', amt: 5 });
        this.confetti(g.x1, Math.max(0.3, g.y1), g.z1, 60);
        let kills = 0;
        for (const z of this.zombies) {
          if (z.state === 'dead' || z.state === 'pending') continue;
          if (Math.hypot(z.x - g.x1, z.z - g.z1) < TUNING.giftBlast && this.damageZombie(z, { dmg: 8, head: 0, armL: 1, armR: 1 })) kills++;
        }
        for (const s of this.survivors) if (s.state === 'danger' && Math.hypot(s.x - g.x1, s.z - g.z1) < TUNING.giftBlast) this.shootSurvivor(s);
        if (this.boss && this.boss.state !== 'dead' && Math.hypot(this.boss.x - g.x1, this.boss.z - g.z1) < TUNING.giftBlast + 1) this.damageBoss(8);
        if (kills) {
          this.panel(kills > 1 ? `GIFT WRAPPED x${kills}!` : 'GIFT WRAPPED!', '#ff2e9a');
          // The joke: you just blew up some kid's present on a zombie.
          if (!this.timmyDone) { this.timmyDone = true; this.bark(BARKS.timmy, undefined, true); }
          else if (this.rnd() < 0.6) this.bark(this.pick(BARKS.gift));
        }
      }
    }
    this.giftsInFlight = this.giftsInFlight.filter((g) => g.t < g.dur);
  }

  /** World position of an in-flight gift. */
  giftPos(g: Gift) {
    const k = Math.min(1, g.t / g.dur);
    const arc = Math.sin(k * Math.PI) * (1.5 + Math.hypot(g.x1 - g.x0, g.z1 - g.z0) * 0.12);
    return { x: g.x0 + (g.x1 - g.x0) * k, y: g.y0 + (g.y1 - g.y0) * k + arc, z: g.z0 + (g.z1 - g.z0) * k };
  }

  // ---------------------------------------------------------------- rects
  /** Hit boxes come from the painted sprite (config SPRITES), so they match what is on screen. */
  zombieRects(z: Zombie) {
    const m = SPRITES[zcharFor(z.look)];
    const r = billboardRect(this.view, this.cam, z.x, z.z, m.h * m.aspect, m.h, z.y);
    if (!r) return null;
    const box = (b: NBox): SRect => ({ x: r.x + b[0] * r.w, y: r.y + b[1] * r.h, w: (b[2] - b[0]) * r.w, h: (b[3] - b[1]) * r.h });
    if (m.crawl && z.state === 'emerge' && z.emerge === 'rise') {
      // still clawing out of the grave: low pose, no arms to shoot off yet
      const head = box(m.crawl.head), body = box(m.crawl.body), none = { x: -1e4, y: -1e4, w: 0, h: 0 };
      return { body, head, armL: none, armR: none, rz: r.rz, full: r };
    }
    const head = box(m.head), armL = box(m.armL), armR = box(m.armR), body = box(m.body);
    if (z.headless) { const cut = head.y + head.h; body.h -= cut - body.y; body.y = cut; }
    return { body, head, armL, armR, rz: r.rz, full: r };
  }

  survivorRect(s: Survivor) {
    const art = SURVIVOR_ART[s.id];
    if (art) {
      const m = SPRITES[art], b = m.body;
      const q = billboardRect(this.view, this.cam, s.x, s.z, m.h * m.aspect, m.h, 0);
      return q ? { x: q.x + b[0] * q.w, y: q.y + b[1] * q.h, w: (b[2] - b[0]) * q.w, h: (b[3] - b[1]) * q.h, rz: q.rz } : null;
    }
    const r = billboardRect(this.view, this.cam, s.x, s.z, 0.85, 1.95, 0);
    return r ? { x: r.x, y: r.y, w: r.w, h: r.h, rz: r.rz } : null;
  }

  chimneyRect(c: Chimney) {
    const r = billboardRect(this.view, this.cam, c.x, c.z, 1.2, 1.0, c.y - 0.6);
    return r && r.rz > 0.8 ? r : null;
  }

  bossRects() {
    const b = this.boss!;
    if (b.kind === 'jesus') {
      // drawn at 1.3x: ~2.2 wide, halo at 4.45
      const r = billboardRect(this.view, this.cam, b.x, b.z, 2.2, 4.2, 0);
      if (!r) return null;
      const hp = project(this.view, this.cam, b.x, 4.45, b.z)!;
      const hr = 0.75 * hp.sc;
      const weak: SRect = { x: hp.sx - hr, y: hp.sy - hr * 0.7, w: hr * 2, h: hr * 1.4 };
      return { body: { x: Math.min(r.x, weak.x), y: weak.y, w: Math.max(r.w, weak.w), h: r.y + r.h - weak.y }, weak, weaks: [weak], weakY: 4.45, rz: r.rz, full: r };
    }
    if (isBrawler(b.kind)) {
      const m = SPRITES[b.kind], pose = this.bossPose(b);
      const r = billboardRect(this.view, this.cam, b.x, b.z, m.h * m.aspect, m.h, 0);
      if (!r) return null;
      const box = (q: NBox): SRect => ({ x: r.x + q[0] * r.w, y: r.y + q[1] * r.h, w: (q[2] - q[0]) * r.w, h: (q[3] - q[1]) * r.h });
      // stunned: no shakers in his hands, so the face takes the double damage
      const weaks = (m.weak?.[pose] ?? [m.head]).map(box);
      const wy = 1 - ((weaks.length ? (m.weak?.[pose] ?? [m.head])[0][1] + (m.weak?.[pose] ?? [m.head])[0][3] : 1) / 2);
      return { body: box(m.body), weak: weaks[0], weaks, weakY: wy * m.h, rz: r.rz, full: r };
    }
    // Rudolph's painted canvas; the nose (weak point) moves with his pose and facing.
    const m = SPRITES.rudolph;
    const r = billboardRect(this.view, this.cam, b.x, b.z, m.h * m.aspect, m.h, 0);
    if (!r) return null;
    const box = (q: NBox): SRect => ({ x: r.x + q[0] * r.w, y: r.y + q[1] * r.h, w: (q[2] - q[0]) * r.w, h: (q[3] - q[1]) * r.h });
    const body = box(b.face < 0 ? [1 - m.body[2], m.body[1], 1 - m.body[0], m.body[3]] : m.body);
    const n = this.rudolphNose(b);
    const np = project(this.view, this.cam, n.x, n.y, b.z)!;
    const nr = n.r * np.sc;
    const weak: SRect = { x: np.sx - nr, y: np.sy - nr, w: nr * 2, h: nr * 2 };
    return { body, weak, weaks: [weak], weakY: n.y, rz: r.rz, full: r };
  }

  /** A brawler's pose on screen. After losing an arm they keep the one-armed walk except for the flinch and specials. */
  bossPose(b: Boss): BrawlerPose {
    const d = BRAWLERS[b.kind as keyof typeof BRAWLERS];
    if (b.state === 'stunned') return 'hurt';
    if (d?.special && b.state === 'specialWarn') return d.special.warnPose;
    if (d?.special && (b.state === 'special' || b.state === 'recover')) return d.special.pose;
    if (b.phase >= 2) return 'walk_r';
    if (b.state === 'chargeWarn' || b.state === 'charge' || b.state === 'roar') return 'lunge';
    if (b.state === 'throw' && b.t < 0.85) return 'throw';
    return 'walk';
  }
  /** Kept for the Chad tests. */
  chadPose(b: Boss) { return this.bossPose(b); }

  /** Charging and roaring use the head-on lunge pose; everything else the side-on walk. */
  rudolphLunging(b: Boss) { return b.state === 'chargeWarn' || b.state === 'charge' || b.state === 'roar'; }

  /** World position of Rudolph's nose for the pose on screen (hit radius included). */
  rudolphNose(b: Boss) {
    const m = SPRITES.rudolph, lunge = this.rudolphLunging(b);
    const [nx, ny] = lunge ? m.noseLunge! : m.nose!;
    return { x: b.x + b.face * (nx - 0.5) * m.h * m.aspect, y: (1 - ny) * m.h, r: lunge ? 0.5 : 0.45 };
  }

  // ---------------------------------------------------------------- damage
  private damageZombie(z: Zombie, h: { dmg: number; head: number; armL: number; armR: number }): boolean {
    if (z.state === 'dead' || z.state === 'pending') return false;
    z.hp -= h.dmg; z.hitFlash = 0.12; z.stagger = 0.3;
    z.z += Math.min(1.2, 0.18 * h.dmg);
    if (z.state === 'attack') { z.state = 'walk'; z.attackT = 0; }
    this.sfx('hit', z.x, z.z, 0.9);
    if (h.armL && !(z.armsLost & 1) && (h.armL >= 2 || this.rnd() < 0.45)) this.loseArm(z, 1);
    if (h.armR && !(z.armsLost & 2) && (h.armR >= 2 || this.rnd() < 0.45)) this.loseArm(z, 2);
    if (z.hp <= 0) { this.killZombie(z, h.head >= 1 && !z.headless); return true; }
    return false;
  }

  private loseArm(z: Zombie, bit: 1 | 2) {
    if (!z.armsLost) z.firstArm = bit;
    z.armsLost |= bit;
    this.fling(z, 'arm', bit === 1 ? -1 : 1);
  }

  killZombie(z: Zombie, popHead: boolean) {
    if (z.state === 'dead' || z.state === 'pending') return;
    z.state = 'dead'; z.t = 0; z.attackT = 0;
    this.stats.kills++;
    this.recognise(z);
    this.sfx('splat', z.x, z.z);
    this.gib(z.x, 1.1 + z.y, z.z, popHead ? 55 : 40);
    if (popHead) { this.stats.headshots++; z.headless = true; this.fling(z, 'head', 0, 1.2); }
    if (this.blastKills) this.blastKills.push({ x: z.x, z: z.z, head: popHead });
    else if (popHead) this.headshotPanel();
    this.combo++; this.comboT = TUNING.comboWindow;
    this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
    this.stats.comboPts += Math.min(this.combo - 1, 10) * 10;
    const corpse: Debris = { x: z.x, y: z.y, z: z.z + 0.05, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, kind: 'corpse', look: z.look, life: 0, arms: this.reducedGore ? 0 : z.armsLost, firstArm: z.firstArm, headless: !this.reducedGore && z.headless };
    this.addDebris(corpse);
    z.corpse = corpse;
    const c = toCam(this.cam, z.x, z.z);
    if (c.rz < 3.4) this.lensSplat(0.5 + c.rx / 6, 0.45, 2 + (3.4 - c.rz) * 2);
    this.emit({ t: 'shake', amt: 2 });
    this.killTimes.push(this.time);
    this.killTimes = this.killTimes.filter((t) => this.time - t < 3);
    if (this.killTimes.length >= 3) { this.killTimes = []; this.bark(this.pick(BARKS.streak)); }
    if (this.phase === 'boss' && this.chapter.boss !== 'rudolph' && !this.spawningStopped && this.rnd() < 0.5) this.ammoDrops.push({ id: z.id, x: z.x, z: z.z, t: 0 });
    // two players: now and then a zombie coughs up a speedloader for the elf (one at a time)
    else if (this.elf.on && !this.spawningStopped && this.elf.hot === 0 && !this.ammoDrops.some((a) => a.kind === 'speedloader') && this.rnd() < TUNING.speedloaderChance)
      this.ammoDrops.push({ id: z.id, x: z.x, z: z.z, t: 0, kind: 'speedloader' });
  }

  private headshotPanel() { this.panel(this.pick(['HEADSHOT!', 'POP!', 'SPLAT!', 'NOGGIN NOG!']), '#ff2340'); }

  /** One blast, several bodies: a big callout where they fell, and points that climb fast. */
  private multiKill(landed: { x: number; z: number; head: boolean }[]) {
    const n = landed.length, heads = landed.filter((k) => k.head).length;
    let sx = 0, sy = 0, m = 0;
    for (const k of landed) {
      const r = billboardRect(this.view, this.cam, k.x, k.z, 0.9, 1.9, 0);
      if (r) { sx += r.x + r.w / 2; sy += r.y; m++; }   // over their heads, clear of the sight
    }
    const pts = n * (n - 1) * 50;
    this.stats.bestMulti = Math.max(this.stats.bestMulti, n);
    this.stats.comboPts += pts;
    this.panelCd = 0.9;   // the callout replaces this blast's HEADSHOT panels
    this.emit({ t: 'multi', n, heads, pts, x: m ? sx / m : this.view.w / 2, y: m ? sy / m : this.view.h * 0.4 });
    // Santa calls it: always on the big ones, now and then on a double (so it doesn't wear thin)
    const line = n === 2 ? this.pick(COMBO.two) : n === 3 ? this.pick(COMBO.three) : n === 4 ? COMBO.four : n === 5 ? COMBO.five : COMBO.more;
    if (n >= 3 || this.rnd() < 0.4) this.bark(line, undefined, n >= 3);
  }

  /** The chain ends: run out of time quietly, or get broken (hurt, or a clean miss) with a note if it was a good one. */
  private endCombo(broken: boolean) {
    if (broken && this.combo >= 5) { this.emit({ t: 'toast', text: `COMBO x${this.combo} BROKEN` }); if (this.combo >= 8) this.bark(COMBO.broken, undefined, true); }
    this.combo = 0; this.comboT = 0;
  }

  hurt(fromX: number, fromZ: number) {
    if (this.invuln > 0 || this.dead || this.phase === 'done' || this.transition) return;
    this.hp--; this.invuln = TUNING.hurtInvuln;
    this.endCombo(true);
    this.sfx('hurt', fromX, fromZ);
    this.emit({ t: 'shake', amt: 6 });
    this.emit({ t: 'flash', color: '255,0,40', a: 0.4 });
    const jb = this.boss;
    const gloat = !!jb && jb.kind === 'jesus' && jb.state !== 'dead' && this.jesusSay(JESUS.hit, 0.7);
    if (!gloat && this.rnd() < 0.5) this.bark(this.pick(BARKS.hurt));
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.outcome = 'dead';
      this.sfx('death');
      this.emit({ t: 'dead' });
    } else if (this.elf.on && !this.reply && this.elfCd <= 0 && this.rnd() < 0.35) {
      this.reply = { text: this.pick(ELF.santaHurt), t: 1.8, who: ELF_WHO }; this.elfCd = 10;
    }
  }

  // ---------------------------------------------------------------- survivors
  private shootSurvivor(s: Survivor) {
    if (s.shotT > 0) return;
    s.shotT = 1.2;
    this.hurt(s.x, s.z);
    this.bark(this.pick(BARKS.shotSurvivor), s.name, true);
  }

  private updateSurvivors(dt: number) {
    for (const s of this.survivors) {
      s.t += dt; s.shotT = Math.max(0, s.shotT - dt);
      if (s.state === 'danger') {
        const a = this.zombies.find((z) => z.id === s.attackerId);
        if (!a || a.state === 'dead') {
          s.state = 'saved'; s.t = 0;
          this.stats.saved++;
          if (s.reward === 'life') { this.hp = Math.min(TUNING.playerHp + 1, this.hp + 1); this.emit({ t: 'toast', text: '+1 HEART' }); }
          else { this.spare += 8; this.emit({ t: 'toast', text: '+8 SHELLS' }); }
          this.sfx('yass', s.x, s.z);
          this.panel('SAVED!', '#2ee6ff');
          this.bark(s.thanks, s.name, true);
        } else if (s.t > TUNING.survivorGrace) {
          s.state = 'bitten'; s.t = 0;
          this.sfx('bite', s.x, s.z); this.sfx('scream', s.x, s.z);
          this.bark(this.pick(BARKS.bitten), s.name, true);
          const nz = this.spawn(s.x, s.z, 'walk', 0, s.look);
          nz.group = a.group;
          a.prey = undefined;
        }
      } else if (s.state === 'saved') {
        s.x += (s.x > 0 ? 1 : -1) * dt * 1.6;
        if (s.t > 3) s.state = 'gone';
      }
    }
  }

  // ---------------------------------------------------------------- zombies
  private updateZombies(dt: number) {
    const cam = this.cam;
    for (const z of this.zombies) {
      z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.state === 'dead') { z.t += dt; continue; }
      if (z.state === 'pending') {
        if (this.spawningStopped || (this.boss && this.boss.state === 'enter')) continue;
        z.t += dt;
        if (z.t >= 0) this.rise(z);
        continue;
      }
      if (z.state === 'collapse') { z.collapseT -= dt; if (z.collapseT <= 0) this.killZombie(z, false); continue; }
      z.t += dt;
      if (z.state === 'emerge') {
        const dur = z.emerge === 'rise' ? 1.1 : z.emerge === 'fence' || z.emerge === 'climb' ? 0.9 : z.emerge === 'walk' ? 0.01 : 0.6;
        const k = Math.min(1, z.t / dur);
        if (z.emerge === 'bush' || z.emerge === 'door') z.x = z.hx + z.ex * (1 - k);
        if (z.emerge === 'climb') { z.x = z.hx + z.ex * (1 - k); z.y = -1.2 * (1 - k); }
        if (z.emerge === 'rise') z.y = -1.7 * (1 - k);
        if (z.emerge === 'fence') { z.y = 1.1 * (1 - k) * (1 - k); z.x = z.hx + z.ex * (1 - k); }
        if (z.emerge === 'window') { z.y = 0.5 * (1 - k); z.z = z.hz - 0.7 * k; }
        if (k >= 1) { z.state = 'walk'; z.y = 0; z.t = 0; }
        continue;
      }
      z.stagger = Math.max(0, z.stagger - dt);
      const c = toCam(cam, z.x, z.z);
      // the rail has carried Santa past it (attacking or not): it can't be seen or shot any more, so it's gone
      if (c.rz < 0.5) { z.state = 'dead'; z.corpse = null; z.attackT = 0; continue; }
      const prey = z.prey ? this.survivors.find((s) => s.id === z.prey && s.state === 'danger') : undefined;
      if (prey) {
        const dx = prey.x + (z.x > prey.x ? 1.05 : -1.05) - z.x, dz = prey.z + 0.2 - z.z, dd = Math.hypot(dx, dz);
        if (dd > 0.1 && z.stagger <= 0) { z.x += (dx / dd) * z.speed * 0.9 * dt; z.z += (dz / dd) * z.speed * 0.9 * dt; z.walkT += dt; }
        continue;
      }
      if (!z.taunted && z.state === 'walk' && c.rz < 14 && c.rz > 3 && Math.abs(c.rx) < c.rz * 0.6) this.heckle(z);
      const tx = cam.x + z.off * Math.min(1, c.rz / 4), tz = cam.z + 1.25;
      const dx = tx - z.x, dz = tz - z.z, dd = Math.hypot(dx, dz);
      // only a zombie Santa can see (in front of him and on screen) may attack, so whatever hurts him can be shot
      const close = c.rz < TUNING.attackRange && Math.abs(c.rx) < 1.3 && this.onScreen(z);
      if (z.state === 'walk') {
        if (close) { z.state = 'attack'; z.attackT = 0; z.cooldown = 0.15; }
        else if (z.stagger <= 0 && dd > 0.05) {
          const sp = z.speed * (z.headless ? 0.7 : 1);
          z.x += (dx / dd) * sp * dt; z.z += (dz / dd) * sp * dt; z.walkT += dt;
        }
      } else if (z.state === 'attack') {
        if (!close && z.attackT <= 0) { z.state = 'walk'; continue; }
        if (z.attackT > 0) {
          z.attackT -= dt;
          if (z.attackT <= 0) {
            const c2 = toCam(cam, z.x, z.z);
            if (c2.rz > 0.5 && c2.rz < TUNING.attackRange + 0.4 && Math.abs(c2.rx) < 1.4 && this.onScreen(z)) this.hurt(z.x, z.z);
            z.cooldown = TUNING.attackCooldown;
          }
        } else {
          z.cooldown -= dt;
          if (z.cooldown <= 0 && z.stagger <= 0) { z.attackT = TUNING.attackWindup; this.sfx('alert', z.x, z.z, 0.6); }
        }
      }
    }
    const live = this.zombies.filter((z) => z.state === 'walk' || z.state === 'attack');
    for (const a of live) for (const b of live) {
      if (a === b) continue;
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
      if (d < 0.7 && d > 0.001) { a.x += (dx / d) * (0.7 - d) * 0.5; a.z += (dz / d) * (0.7 - d) * 0.25; }
    }
    if (this.zombies.length > 40) this.zombies = this.zombies.filter((z) => z.state !== 'dead' || z.enc || z.t < 1);
  }

  /** Is the middle of this zombie inside the picture? (in front of the camera, between the screen edges) */
  private onScreen(z: Zombie) {
    const r = this.zombieRects(z);
    if (!r || r.rz < 0.5) return false;
    const cx = r.body.x + r.body.w / 2;
    return cx > 0 && cx < this.view.w;
  }

  private rise(z: Zombie) {
    z.state = 'emerge'; z.emerge = 'rise'; z.t = 0; z.hp = TUNING.zombieHp; z.armsLost = 0; z.firstArm = undefined; z.headless = false; z.y = -1.7;
    const c = toCam(this.cam, z.x, z.z);
    if (c.rz < 6) { z.x = z.hx; z.z = z.hz; }
    if (z.corpse) { const i = this.debris.indexOf(z.corpse); if (i >= 0) this.debris.splice(i, 1); z.corpse = null; }
    for (let i = 0; i < 12; i++) this.addParticle({ x: z.x + (this.rnd() - 0.5), y: 0.1, z: z.z + (this.rnd() - 0.5), vx: (this.rnd() - 0.5) * 2, vy: 2 + this.rnd() * 2, vz: (this.rnd() - 0.5) * 2, life: 0, max: 0.9, color: '#e8e4ff', size: 2, kind: 'snow' });
    this.sfx('groan', z.x, z.z, 0.9);
  }

  /** Bell ring: revive each defeated graveyard zombie at most once per ring, no duplicates, capped horde. */
  reviveRing(): number {
    if (this.spawningStopped) return 0;
    this.ringId++;
    let n = 0;
    for (const z of this.zombies) {
      if (!z.enc || z.state !== 'dead') continue;
      if (z.revivedRing === this.ringId) continue;
      if (this.activeHorde() >= TUNING.hordeCap) break;
      if (this.zombies.some((o) => o !== z && o.enc === z.enc && o.state !== 'dead' && o.state !== 'pending')) continue;
      z.revivedRing = this.ringId;
      this.rise(z);
      n++;
    }
    return n;
  }

  // ---------------------------------------------------------------- boss phase (shared)
  private updateBossPhase(dt: number, input: FrameInput) {
    const b = this.boss!;
    if (!this.dead && !this.treeLit && this.running && b.state !== 'dead') {
      if (input.left && this.lane > 0) { this.lane--; this.sfx('step'); }
      if (input.right && this.lane < 2) { this.lane++; this.sfx('step'); }
    }
    if (this.deliverPath) {
      this.treeLitT += dt;
      evalPath(this.deliverPath, this.treeLitT, this.cam);
      if (this.treeLitT > 3 && this.phase !== 'done') this.finish('finaleDone');
    } else {
      const tx = TUNING.laneX[this.lane];
      this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 14);
      this.cam.z = 0; this.cam.yaw = 0;
    }
    if (b.kind === 'jesus') { this.updateJesus(dt, b); this.updateMarks(dt); }
    else if (isBrawler(b.kind)) this.updateBrawler(dt, b, BRAWLERS[b.kind]);
    else this.updateRudolph(dt, b);
    if (this.outroT >= 0) {
      this.outroT += dt;
      if (this.outroT > 3.4 && b.kind !== 'jesus' && this.phase !== 'done') this.finish('chapterClear');
    }
  }

  private finish(kind: 'chapterClear' | 'finaleDone') {
    this.phase = 'done'; this.outcome = 'clear';
    this.stats.time = this.time;
    if (this.elf.on) this.bark(ELF.clear, ELF_WHO, true);
    this.emit({ t: kind, stats: { ...this.stats } });
  }

  damageBoss(dmg: number) {
    const b = this.boss;
    if (!b || b.state === 'dead' || b.state === 'enter') return;
    const vulnerable = b.state === 'recover' || b.state === 'stunned';
    b.hp = Math.max(0, b.hp - dmg * (vulnerable ? 1.4 : 1)); b.hitFlash = 0.1;
    if (b.kind === 'jesus' && b.state === 'stalk') b.z += 0.15 * dmg;
    this.sfx('bossHit', b.x, b.z);
    if (b.kind === 'jesus') this.jesusSay(JESUS.hurt, 0.08, 9);
    this.checkBossGates();
  }

  /** Phase transitions fire exactly once each. */
  checkBossGates() {
    const b = this.boss!;
    const p2 = b.kind === 'jesus' ? 2 / 3 : 0.5;
    if (!b.gates.p2 && b.hp <= b.maxHp * p2) {
      b.gates.p2 = true; b.phase = 2; b.state = 'roar'; b.t = 0; b.next = b.kind === 'jesus' ? 'grave' : 'charge';
      this.sfx(b.kind === 'rudolph' ? 'snort' : 'roar', b.x, b.z); this.emit({ t: 'shake', amt: 6 }); this.emit({ t: 'bossPhase', phase: 2 });
      this.projectiles = [];
      if (isBrawler(b.kind)) this.ripArm(b, BRAWLERS[b.kind]);
      if (b.kind === 'jesus') { this.jesusCd = 0; this.jesusSay(JESUS.p2); }
    }
    if (b.kind === 'jesus' && !b.gates.p3 && b.hp <= b.maxHp * 0.3) {
      b.gates.p3 = true; b.phase = 3; b.state = 'roar'; b.t = 0; b.next = 'bell';
      this.sfx('roar', b.x, b.z); this.emit({ t: 'shake', amt: 7 }); this.emit({ t: 'bossPhase', phase: 3 });
      this.jesusCd = 0; this.jesusSay(JESUS.p3);
    }
    if (!b.gates.dead && b.hp <= 0) { b.gates.dead = true; this.defeatBoss(); }
  }

  private defeatBoss() {
    const b = this.boss!;
    b.state = 'dead'; b.t = 0; b.pulseOn = false;
    this.spawningStopped = true;
    this.marks = []; this.projectiles = []; this.ammoDrops = [];
    this.emit({ t: 'shake', amt: 12 });
    if (b.kind === 'jesus') {
      this.sfx('halo');
      this.emit({ t: 'flash', color: '170,255,120', a: 0.65 });
      this.gib(b.x, 2.2, b.z, 170, true);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.addParticle({ x: b.x, y: 4.45, z: b.z, vx: Math.cos(a) * 5, vy: Math.sin(a) * 4 + 2, vz: (this.rnd() - 0.5) * 3, life: 0, max: 1.6, color: '#b6ff6a', size: 2, kind: 'halo' });
      }
      this.emit({ t: 'stamp', text: 'HALO SHATTERED', color: '#b6ff6a', sub: 'DELIVER THE FINAL PRESENT' });
      const t = CHURCH.tree;
      this.tags = [{ id: 'churchTree', label: 'DELIVER THE FINAL PRESENT', enabled: true, x: t.x, y: 3.6, z: t.z }];
    } else if (isBrawler(b.kind)) {
      const d = BRAWLERS[b.kind];
      this.sfx('splat'); this.sfx('roar');
      this.emit({ t: 'flash', color: d.flash, a: 0.6 });
      this.gib(b.x, 1.6, b.z, 160, false);
      this.shakeSpray(b.x, 1.8, b.z, 70, d.spray);
      this.emit({ t: 'stamp', text: d.stampDead, color: d.barColor, sub: 'CHAPTER CLEAR' });
      this.outroT = 0;
    } else {
      this.sfx('splat'); this.sfx('snort');
      this.emit({ t: 'flash', color: '255,40,60', a: 0.6 });
      this.gib(b.x, 1.4, b.z, 160, false);
      this.emit({ t: 'stamp', text: 'NOSE-ECTOMY', color: '#ff2340', sub: 'CHAPTER CLEAR' });
      this.outroT = 0;
    }
    this.lensSplat(0.35, 0.4, 7); this.lensSplat(0.7, 0.55, 6);
    this.addDebris({ x: b.x, y: 0, z: b.z, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, kind: 'corpse', look: b.kind === 'jesus' ? 9 : isBrawler(b.kind) ? BRAWLERS[b.kind].look : 8, life: 0, side: b.face });
    this.emit({ t: 'bossDefeated' });
    if (b.kind === 'jesus') { this.jesusCd = 0; this.jesusSay(JESUS.dead); this.reply = { text: this.chapter.bossOutro, t: 2.6 }; }
    else this.bark(this.chapter.bossOutro, undefined, true);
    let k = 0;
    for (const z of this.zombies) {
      if (z.state === 'dead' || z.state === 'pending') continue;
      z.state = 'collapse'; z.collapseT = 0.35 + k * 0.2; k++;
    }
  }

  private useTag(tag: Tag) {
    if (!tag.enabled) { this.sfx('deny'); return; }
    if (tag.id === 'churchTree') this.deliverFinal();
  }

  private deliverFinal() {
    if (!this.boss || this.boss.state !== 'dead' || this.treeLit || !this.present) return;
    this.present = false; this.treeLit = true; this.treeLitT = 0;
    this.stats.chimneys++; this.stats.chimneysTotal++;
    this.tags = [];
    this.sfx('treeLit');
    this.emit({ t: 'stamp', text: 'DELIVERED', color: '#ffc83a', sub: 'MERRY CHRISTMAS, WEST HOLLYWEIRD' });
    const t = CHURCH.tree;
    this.deliverPath = [{ t: 0, x: this.cam.x, z: this.cam.z }, { t: 2.2, x: t.x - 2.2, z: t.z - 7, yaw: 0.25 }];
  }

  // ---------------------------------------------------------------- Rudolph
  private updateRudolph(dt: number, b: Boss) {
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.t += dt;
    if (b.state === 'dead' || this.dead) return;
    const fast = b.phase === 2;
    switch (b.state) {
      case 'enter':
        if (b.t > 2.6) { b.state = 'roar'; b.t = 0; this.sfx('snort', b.x, b.z); this.emit({ t: 'shake', amt: 6 }); }
        break;
      case 'roar':
        if (b.t > 1.2) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'stalk': {
        b.z += (10 - b.z) * Math.min(1, dt * 2);
        const w = fast ? 1.6 : 1.1;
        b.x = Math.sin(this.time * w) * 3.2; b.walkT += dt;
        const vx = Math.cos(this.time * w);
        if (vx > 0.2) b.face = 1; else if (vx < -0.2) b.face = -1;
        if (b.t > (fast ? 1.8 : 2.6)) {
          b.t = 0; b.cycles++;
          const pat = b.next;
          b.next = pat === 'charge' ? 'throw' : 'charge';
          if (pat === 'charge') { b.state = 'chargeWarn'; b.lane = this.lane; this.sfx('snort', b.x, b.z); }
          else b.state = 'throw';
          if (b.cycles % (fast ? 2 : 3) === 0) for (const s of fast ? [-1, 1, 0] : [-1, 1]) this.spawn(s * 6, 10 + this.rnd() * 3, 'walk', 0, this.castLook(CAST_LOT));
        }
        break;
      }
      case 'chargeWarn': {
        const tx = TUNING.laneX[b.lane];
        b.x += (tx - b.x) * Math.min(1, dt * 6); b.walkT += dt * 2;
        if (b.t > (fast ? 0.9 : 1.25)) { b.state = 'charge'; b.t = 0; this.sfx('charge', b.x, b.z); }
        break;
      }
      case 'charge':
        b.z -= (fast ? 17 : 14) * dt; b.walkT += dt * 3;
        if (b.z <= 5.2) {
          b.z = 5.2; b.state = 'stunned'; b.t = 0;
          this.sfx('crash', b.x, b.z); this.emit({ t: 'shake', amt: 9 });
          if (this.lane === b.lane) this.hurt(b.x, b.z);
          else if (this.rnd() < 0.6) this.bark('Missed me, Blitzen-brain!');
        }
        break;
      case 'stunned':
        if (b.t > 2.1) { b.state = 'retreat'; b.t = 0; }
        break;
      case 'retreat':
        b.z += 7 * dt; b.walkT += dt;
        if (b.z >= 10) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'throw':
        if (b.t > 0.7 && b.t - dt <= 0.7) {
          const lanes = [this.lane];
          if (fast) lanes.push([0, 1, 2].filter((l) => l !== this.lane)[Math.floor(this.rnd() * 2)]);
          for (const lane of lanes) {
            const T = 1.7;
            const n = this.rudolphNose(b);
            this.projectiles.push({ id: this.nextId++, x: n.x, y: n.y, z: b.z - 0.5, vx: (TUNING.laneX[lane] - n.x) / T, vy: n.y /* launch height */, vz: (0.9 - (b.z - 0.5)) / T, lane, t: 0, kind: 'ornament' });
          }
          this.sfx('ornament', b.x, b.z);
        }
        if (b.t > 1.3) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'roar2':
        break;
    }
  }

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      p.t += dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      // arc from the launch height (kept in vy) down to Santa's face
      const f = Math.min(1, p.t / 1.7);
      p.y = p.vy + (1.4 - p.vy) * f + Math.sin(f * Math.PI) * 1.0;
      if (p.t >= 1.7) {
        if (this.lane === p.lane) this.hurt(p.x, p.z);
        if (p.kind === 'present') { this.sfx('giftBoom', p.x, p.z, 0.7); this.confetti(p.x, p.y, p.z + 0.5, 30); }
        else this.shatter(p.x, p.y, p.z + 0.5, 14);
        p.t = 99;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.t < 99);
  }

  private popProjectile(p: Projectile) {
    p.t = 99;
    this.shatter(p.x, p.y, p.z, 20);
    this.sparkle(p.x, p.y, p.z, '#ffc83a');
    this.panel(p.kind === 'ornament' ? 'SMASHED!' : PROJ_ART[p.kind].pop, '#ffc83a');
    if (p.kind === 'present') this.confetti(p.x, p.y, p.z, 30);
  }

  // ---------------------------------------------------------------- brawlers (Chad, Lady Gangrene, Mall Santa)
  private updateBrawler(dt: number, b: Boss, d: BrawlerDef) {
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.t += dt;
    if (b.state === 'dead' || this.dead) return;
    const fast = b.phase === 2;
    switch (b.state) {
      case 'enter':
        b.z += (d.stalkZ - b.z) * Math.min(1, dt * 1.2); b.walkT += dt;
        if (b.t > 2.6) { b.state = 'roar'; b.t = 0; this.sfx('roar', b.x, b.z); this.emit({ t: 'shake', amt: 6 }); }
        break;
      case 'roar':
        if (b.t > 1.2) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'stalk': {
        b.z += (d.stalkZ - b.z) * Math.min(1, dt * 2);
        const w = fast ? 1.5 : 1.0;
        b.x = Math.sin(this.time * w) * d.sway; b.walkT += dt;
        if (b.t > (fast ? 1.7 : 2.4)) {
          b.t = 0; b.cycles++;
          const pat = d.cycle[(b.step ?? 0) % d.cycle.length];
          b.step = (b.step ?? 0) + 1;
          b.next = d.cycle[b.step % d.cycle.length];
          if (pat === 'charge') { b.state = 'chargeWarn'; b.lane = this.lane; this.sfx('roar', b.x, b.z, 0.5); }
          else if (pat === 'special' && d.special) {
            // two lanes go bad (always including Santa's); one stays safe
            const safe = [0, 1, 2].filter((l) => l !== this.lane)[Math.floor(this.rnd() * 2)];
            b.danger = [0, 1, 2].filter((l) => l !== safe);
            b.state = 'specialWarn';
            this.sfx(d.special.kind === 'bell' ? 'bellCreak' : 'roar', b.x, b.z, 0.6);
          } else { b.state = 'throw'; b.weakHits = 0; }
          if (b.cycles % (fast ? 2 : 3) === 0) for (const s of fast ? [-1, 1, 0] : [-1, 1]) this.spawn(s * 6, d.stalkZ + this.rnd() * 3, 'walk', 0, this.castLook(bossCast(b.kind)));
          if (!this.reply && this.barkCd <= 0 && this.rnd() < 0.45) {
            const p = this.pick(d.taunts);
            this.bark(p.line, d.who, true, true);
            this.reply = { text: p.reply, t: 1.5 + p.line.length * 0.035 };
          }
        }
        break;
      }
      case 'chargeWarn': {
        const tx = TUNING.laneX[b.lane];
        b.x += (tx - b.x) * Math.min(1, dt * 6); b.walkT += dt * 2;
        if (b.t > (fast ? 0.85 : 1.2)) { b.state = 'charge'; b.t = 0; this.sfx('charge', b.x, b.z); }
        break;
      }
      case 'charge':
        b.z -= (fast ? 16 : 13) * dt; b.walkT += dt * 3;
        if (b.z <= d.hitZ) {
          b.z = d.hitZ; b.state = 'stunned'; b.t = 0;
          this.sfx('bossHit', b.x, b.z); this.sfx('glass', b.x, b.z, 0.5); this.emit({ t: 'shake', amt: 9 });
          if (this.lane === b.lane) this.hurt(b.x, b.z);
          else if (this.rnd() < 0.6) this.bark(d.lines.missed);
        }
        break;
      case 'stunned':
        if (b.t > 2.0) { b.state = 'retreat'; b.t = 0; }
        break;
      case 'retreat':
        b.z += 7 * dt; b.walkT += dt;
        if (b.z >= d.stalkZ) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'throw':
        if (b.t > 0.85 && b.t - dt <= 0.85) {
          const lanes = [this.lane];
          if (fast) lanes.push([0, 1, 2].filter((l) => l !== this.lane)[Math.floor(this.rnd() * 2)]);
          const [dx, y0] = d.from[fast ? 1 : 0], kind = d.proj[fast ? 1 : 0];
          for (const lane of lanes) {
            const T = 1.7, x0 = b.x + dx;
            this.projectiles.push({ id: this.nextId++, x: x0, y: y0, z: b.z - 0.5, vx: (TUNING.laneX[lane] - x0) / T, vy: y0, vz: (0.9 - (b.z - 0.5)) / T, lane, t: 0, kind });
          }
          this.sfx('charge', b.x, b.z, 0.5);
        }
        if (b.t > 1.4) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'specialWarn': {
        const sp = d.special!;
        b.walkT += dt;
        if (b.t > sp.warn[fast ? 1 : 0]) {
          b.state = 'special'; b.t = 0;
          this.emit({ t: 'shake', amt: 10 });
          if (sp.kind === 'bell') {
            this.sfx('bell', b.x, b.z);
            for (let i = 0; i < sp.summon + (fast ? 1 : 0); i++) this.spawn((i % 2 ? 1 : -1) * (5 + this.rnd()), d.stalkZ + 1 + this.rnd() * 2, 'walk', 0, this.castLook(bossCast(b.kind)));
          } else {
            this.sfx('crash', b.x, b.z); this.sfx('bossHit', b.x, b.z);
            this.panel('DEATH DROP!', '#ff2e9a');
          }
          if (b.danger?.includes(this.lane)) this.hurt(b.x, b.z);
        }
        break;
      }
      case 'special':
        if (b.t > 0.6) { b.danger = []; b.state = d.special!.recover ? 'recover' : 'stalk'; b.t = 0; }
        break;
      case 'recover':
        if (b.t > d.special!.recover) { b.state = 'stalk'; b.t = 0; }
        break;
    }
  }

  /** A pellet on a weak point: it bursts (shake, glitter, sparks); Chad's raised dumbbell can be knocked onto his head. */
  private brawlerWeakHit(b: Boss, r: SRect) {
    const d = BRAWLERS[b.kind as keyof typeof BRAWLERS];
    const cx = r.x + r.w / 2, sx = (cx - this.view.w / 2) / this.view.F;
    const c = toCam(this.cam, b.x, b.z);
    const wx = this.cam.x + sx * c.rz;
    const wy = (this.view.hy - (r.y + r.h / 2)) / this.view.F * c.rz + this.cam.y;
    if (d.dropProp && b.state === 'throw' && b.t < 0.85) {
      this.sparkle(wx, wy, b.z - 0.1, '#ffc83a');
      b.weakHits = (b.weakHits ?? 0) + 1;
      if (b.weakHits >= 4) {
        b.state = 'stunned'; b.t = 0; b.weakHits = 0;
        b.hp = Math.max(0, b.hp - 8); b.hitFlash = 0.2;
        this.sfx('bossHit', b.x, b.z); this.emit({ t: 'shake', amt: 7 });
        this.panel('DUMBBELL DROP!', '#ffc83a');
        if (d.lines.drop) this.bark(d.lines.drop);
        this.checkBossGates();
      }
      return;
    }
    this.shakeSpray(wx, wy, b.z - 0.2, 10, d.spray);
  }

  /** Shake, glitter or sparks everywhere. */
  private shakeSpray(x: number, y: number, z: number, n: number, colors: [string, string] = ['#ff2e9a', '#2ee6ff']) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, s = 2 + this.rnd() * 4;
      this.addParticle({ x, y, z, vx: Math.cos(a) * s, vy: 1.5 + this.rnd() * 5, vz: Math.sin(a) * s * 0.6 - 0.5, life: 0, max: 1.4, color: this.rnd() < 0.5 ? colors[0] : colors[1], size: 1 + Math.floor(this.rnd() * 2), kind: 'spark' });
    }
  }

  /** Halfway: the screen-left arm comes off and the fight goes one-armed (and faster). */
  private ripArm(b: Boss, d: BrawlerDef) {
    b.step = 0; b.danger = [];
    this.shakeSpray(b.x - 1.2, 2.0, b.z, 40, d.spray);
    this.gib(b.x - 1.2, 2.0, b.z, 40, true);
    if (!this.reducedGore) this.addDebris({ x: b.x - 1.4, y: 2.0, z: b.z, vx: -4, vy: 5, vz: -1.5, rot: 0, vr: 9, kind: 'arm', look: d.look, life: 0, side: -1 });
    this.emit({ t: 'stamp', text: d.stampHalf[0], color: d.barColor, sub: d.stampHalf[1] });
    this.bark(d.lines.armOff, undefined, true);
  }

  // ---------------------------------------------------------------- Zombie Jesus
  private updateJesus(dt: number, b: Boss) {
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.t += dt;
    if (b.pulseOn) { b.pulseR += 34 * dt; if (b.pulseR > 45) b.pulseOn = false; }
    if (b.state !== 'bellWindup') b.bellSwing *= Math.pow(0.3, dt);
    if (b.state === 'dead' || this.dead) return;
    const camX = this.cam.x;
    const toward = (speed: number, tz: number) => {
      const dx = camX - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { b.x += (dx / d) * speed * dt; b.z += (dz / d) * speed * dt; b.walkT += dt; }
    };
    switch (b.state) {
      case 'enter':
        if (b.z > 15) { b.z -= 4.5 * dt; b.walkT += dt; }
        if (b.t > 3.0) { b.state = 'roar'; b.t = 0; this.sfx('roar', b.x, b.z); this.emit({ t: 'shake', amt: 6 }); this.emit({ t: 'bossPhase', phase: 1 }); this.jesusSay(JESUS.enter, 1, 4); }
        break;
      case 'roar':
        if (b.t > 1.3) { b.state = 'stalk'; b.t = 0; }
        break;
      case 'stalk': {
        const speed = b.phase === 1 ? 1.1 : b.phase === 2 ? 1.35 : 1.6;
        toward(speed, 2.4);
        if (b.z < 3.4 && Math.abs(b.x - camX) < 1.8) { b.state = 'swipe'; b.t = 0; this.sfx('roar', b.x, b.z, 0.5); break; }
        if (b.t > (b.phase === 3 ? 2.4 : 3.4)) {
          const pat = b.phase === 1 ? 'bell' : b.phase === 2 ? 'grave' : b.next;
          b.next = pat === 'bell' ? 'grave' : 'bell';
          b.t = 0;
          if (pat === 'bell') { b.state = 'bellWindup'; this.sfx('bellCreak'); this.jesusSay(JESUS.bell, 0.6); }
          else { b.state = 'graveWindup'; this.markGraves(); this.jesusSay(JESUS.grave, 0.6); }
        }
        break;
      }
      case 'swipe':
        if (b.t > 0.85) { if (Math.abs(b.x - this.cam.x) < 1.8) this.hurt(b.x, b.z); b.state = 'retreat'; b.t = 0; }
        break;
      case 'retreat':
        b.z += 6 * dt; b.walkT += dt;
        if (b.z > 11 || b.t > 1.4) { b.state = 'recover'; b.t = 0; }
        break;
      case 'bellWindup':
        b.bellSwing = Math.sin(b.t * 8) * Math.min(1, b.t / 1.1);
        if (b.t > 1.7) {
          b.rings++; b.pulseOn = true; b.pulseR = 0;
          this.sfx('bell'); this.emit({ t: 'shake', amt: 5 }); this.emit({ t: 'flash', color: '120,255,120', a: 0.28 });
          this.reviveRing();
          b.state = 'recover'; b.t = 0;
        }
        break;
      case 'graveWindup': if (b.t > 1.4) { b.state = 'graveBurst'; b.t = 0; } break;
      case 'graveBurst': if (b.t > 0.9) { b.state = 'recover'; b.t = 0; } break;
      case 'recover': if (b.t > (b.phase === 3 ? 1.9 : 2.3)) { b.state = 'stalk'; b.t = 0; } break;
    }
  }

  /** Mark threatened ground: Santa's own spot is always marked, at least one other lane stays safe. */
  markGraves() {
    const marks: Mark[] = [];
    const safe = [0, 1, 2].filter((l) => l !== this.lane)[Math.floor(this.rnd() * 2)];
    CHURCH.rows.forEach((dz, row) => {
      for (let lane = 0; lane < 3; lane++) {
        const threatened = row === 0 ? lane !== safe : this.rnd() < 0.45;
        if (threatened) marks.push({ x: TUNING.laneX[lane], z: dz, w: 2.4, d: 2.0, lane, row, state: 'warn', t: 0 });
      }
    });
    for (const p of CHURCH.plots) if (this.rnd() < 0.6) marks.push({ x: p.x, z: p.z + 0.9, w: 1.6, d: 1.4, lane: -1, row: -1, state: 'warn', t: 0 });
    this.marks = marks;
    this.sfx('hands', undefined, undefined, 0.5);
  }

  private updateMarks(dt: number) {
    if (!this.marks.length) return;
    let burst = false;
    for (const m of this.marks) {
      m.t += dt;
      if (m.state === 'warn' && m.t >= 1.4) { m.state = 'up'; m.t = 0; burst = true; }
      else if (m.state === 'up' && m.t >= 0.75) { m.state = 'down'; m.t = 0; }
      if (m.state === 'up' && m.row === 0 && m.lane === this.lane) this.hurt(m.x, m.z);
    }
    if (burst) { this.sfx('hands'); this.emit({ t: 'shake', amt: 4 }); }
    this.marks = this.marks.filter((m) => !(m.state === 'down' && m.t > 0.45));
  }

  // ---------------------------------------------------------------- gore (visual only)
  private addParticle(p: Particle) { if (this.particles.length >= MAX_PARTICLES) this.particles.shift(); this.particles.push(p); }
  private addDebris(d: Debris) {
    if (this.debris.length >= MAX_DEBRIS) { const i = this.debris.findIndex((q) => q.kind !== 'corpse'); this.debris.splice(i >= 0 ? i : 0, 1); }
    this.debris.push(d);
  }
  private addDecal(d: Decal) { if (this.decals.length >= MAX_DECALS) this.decals.shift(); this.decals.push(d); }

  private lensSplat(x: number, y: number, r: number) {
    if (this.lens.length >= MAX_LENS) this.lens.shift();
    const color = this.reducedGore ? 'rgba(240,248,255,' : 'rgba(212,0,36,';
    this.lens.push({ x: x + (this.rnd() - 0.5) * 0.3, y: y + (this.rnd() - 0.5) * 0.3, r, life: 0, color, drips: [0, 1, 2].map(() => this.rnd()) });
  }

  private bloodColor() {
    if (this.reducedGore) return this.rnd() < 0.5 ? '#ffffff' : '#cfe3ff';
    const r = this.rnd();
    return r < 0.55 ? '#d40024' : r < 0.8 ? '#ff2340' : '#7a0018';
  }

  private bleedAt(x: number, zz: number, px: number, py: number) {
    const c = toCam(this.cam, x, zz);
    const sc = this.view.F / Math.max(0.3, c.rz);
    const y = this.cam.y - (py - this.view.hy) / sc;
    const dx = (px - this.view.w / 2) / sc - c.rx;
    this.bleedWorld(x + dx, y, zz - 0.05, 5);
  }

  private bleedWorld(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) this.addParticle({ x, y, z, vx: (this.rnd() - 0.5) * 3, vy: 1 + this.rnd() * 3, vz: -this.rnd() * 2 + 0.6, life: 0, max: 1.5, color: this.bloodColor(), size: 1 + (this.rnd() < 0.4 ? 1 : 0), kind: this.reducedGore ? 'snow' : 'blood' });
  }

  private gib(x: number, y: number, z: number, n: number, boss = false) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, s = (boss ? 7 : 4) * (0.3 + this.rnd());
      let kind: Particle['kind'] = this.reducedGore ? (this.rnd() < 0.5 ? 'confetti' : 'snow') : 'blood';
      let color = this.reducedGore ? (kind === 'snow' ? '#ffffff' : ['#ff2e9a', '#7dff4a', '#ffc83a', '#2ee6ff'][Math.floor(this.rnd() * 4)]) : this.bloodColor();
      if (boss && !this.reducedGore && this.rnd() < 0.25) { kind = 'ecto'; color = '#8cff5a'; }
      this.addParticle({ x, y: y + (this.rnd() - 0.5) * 0.6, z, vx: Math.cos(a) * s, vy: 2 + this.rnd() * (boss ? 8 : 5), vz: Math.sin(a) * s * 0.7 - 0.6, life: 0, max: 2.2, color, size: 1 + Math.floor(this.rnd() * (boss ? 3 : 2)), kind });
    }
    if (!this.reducedGore) for (let i = 0; i < (boss ? 10 : 3); i++) this.addDecal({ x: x + (this.rnd() - 0.5) * (boss ? 4 : 1.4), z: z + (this.rnd() - 0.5) * (boss ? 3 : 1), size: 0.3 + this.rnd() * (boss ? 0.9 : 0.5), color: this.rnd() < 0.6 ? '#a8001c' : '#d40024', rot: this.rnd() * 6 });
  }

  private confetti(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, s = 2 + this.rnd() * 5;
      this.addParticle({ x, y, z, vx: Math.cos(a) * s, vy: 3 + this.rnd() * 5, vz: Math.sin(a) * s * 0.6, life: 0, max: 2, color: ['#ff2e9a', '#7dff4a', '#ffc83a', '#2ee6ff', '#ff2340'][Math.floor(this.rnd() * 5)], size: 2, kind: 'confetti' });
    }
  }

  private sparkle(x: number, y: number, z: number, color: string) {
    for (let i = 0; i < 8; i++) this.addParticle({ x, y, z, vx: (this.rnd() - 0.5) * 4, vy: (this.rnd() - 0.2) * 4, vz: (this.rnd() - 0.5) * 2, life: 0, max: 0.4, color, size: 2, kind: 'spark' });
  }

  private splash(x: number, z: number) {
    for (let i = 0; i < 20; i++) this.addParticle({ x: x + (this.rnd() - 0.5), y: 0.1, z, vx: (this.rnd() - 0.5) * 3, vy: 3 + this.rnd() * 3, vz: (this.rnd() - 0.5) * 2, life: 0, max: 1, color: this.rnd() < 0.5 ? '#2ee6ff' : '#bff6ff', size: 2, kind: 'water' });
    this.sfx('splash', x, z, 0.7);
  }

  private shatter(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) this.addParticle({ x: x + (this.rnd() - 0.5) * 1.2, y: y + this.rnd() * 0.8, z, vx: (this.rnd() - 0.5) * 4, vy: this.rnd() * 3, vz: -this.rnd() * 4, life: 0, max: 1.1, color: this.rnd() < 0.5 ? '#bfe8ff' : '#ffffff', size: 1 + (this.rnd() < 0.3 ? 1 : 0), kind: 'glass' });
    this.sfx('glass', x, z, 0.8);
  }

  private fling(z: Zombie, kind: Debris['kind'], side: number, power = 1) {
    if (this.reducedGore && kind !== 'wig') return;
    const sx = side || (this.rnd() - 0.5) * 2;
    this.addDebris({
      x: z.x + sx * 0.3, y: kind === 'head' || kind === 'bossHead' || kind === 'wig' ? 1.6 + z.y : kind === 'leg' ? 0.5 : 1.2 + z.y, z: z.z,
      vx: sx * (1 + this.rnd() * 2.5) * power, vy: (3 + this.rnd() * 3) * power, vz: (-this.rnd() * 3 + 0.5) * power,
      rot: this.rnd() * 6, vr: (this.rnd() - 0.5) * 18, kind, look: z.look, life: 0, side,
    });
  }

  private updateFx(dt: number) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (p.kind === 'smoke') { p.y += 0.6 * dt; continue; }
      p.vy -= (p.kind === 'confetti' ? 4 : 9.8) * dt; p.y += p.vy * dt;
      if (p.kind === 'confetti') { p.vx *= 0.98; p.vz *= 0.98; }
      if (p.y <= 0) {
        p.y = 0; p.vx *= 0.3; p.vz *= 0.3; p.vy = 0;
        if (p.kind === 'blood' && p.life < p.max && this.rnd() < 0.35) { this.addDecal({ x: p.x, z: p.z, size: 0.06 + p.size * 0.04, color: p.color, rot: 0 }); p.life = p.max; }
      }
    }
    this.particles = this.particles.filter((p) => p.life < p.max);
    for (const d of this.debris) {
      d.life += dt;
      if (d.kind === 'corpse') continue;
      d.vy -= 9.8 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rot += d.vr * dt;
      if (d.y <= 0) {
        d.y = 0;
        if (d.vy < -2.5) { d.vy = -d.vy * 0.35; if (!this.reducedGore && d.kind !== 'wig') this.addDecal({ x: d.x, z: d.z, size: 0.12, color: '#a8001c', rot: 0 }); }
        else d.vy = 0;
        const roll = d.kind === 'head' || d.kind === 'bossHead' || d.kind === 'nose';
        d.vx *= roll ? 0.97 : 0.85; d.vz *= roll ? 0.97 : 0.85; d.vr *= roll ? 0.99 : 0.8;
      }
    }
    for (const l of this.lens) l.life += dt;
    this.lens = this.lens.filter((l) => l.life < 3.2);
    for (const c of this.chimneys) c.t += dt;
    for (const a of this.ammoDrops) a.t += dt;
  }

  clearFx() { this.particles = []; this.debris = []; this.decals = []; this.lens = []; this.marks = []; this.ammoDrops = []; }

  private refreshScreenRects() {
    for (const t of this.tags) {
      const p = project(this.view, this.cam, t.x, t.y, t.z);
      if (!p) { t.rect = null; continue; }
      const w = Math.max(150, Math.min(260, 3 * p.sc)), h = Math.max(40, Math.min(64, 0.9 * p.sc));
      t.rect = { x: Math.round(p.sx - w / 2), y: Math.round(p.sy - h), w: Math.round(w), h: Math.round(h) };
    }
  }
}
