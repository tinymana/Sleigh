import { describe, it, expect } from 'vitest';
import { Sim, MAX_PARTICLES, MAX_DECALS, MAX_DEBRIS } from '../src/game/sim';
import { NO_INPUT, FrameInput, GameEvent } from '../src/game/types';
import { billboardRect } from '../src/game/proj';
import { TUNING, CHAD_LOOK } from '../src/config';
import { CHAPTER1, BARKS, CHAPTERS, chapterLooks, BOSS_LOOKALIKES } from '../src/game/chapters';
import { BANTER, RECOGNISE } from '../src/game/banter';
import { JESUS, JESUS_WHO, ELF, ELF_WHO } from '../src/game/lines';

const tick = (s: Sim, secs: number, input: Partial<FrameInput> = {}) => {
  const n = Math.round(secs * 60);
  for (let i = 0; i < n; i++) s.update(1 / 60, { ...NO_INPUT, ...input });
};

/** A competent bot: dodges telegraphed lanes, lobs gifts into chimneys, shoots projectiles, heads and weak points. */
function bot(s: Sim, until: () => boolean, max = 400) {
  let t = 0;
  while (!until() && t < max && !s.dead) {
    const inp: FrameInput = { ...NO_INPUT };
    const b = s.boss;
    const danger = new Set<number>();
    if (b && b.state === 'chargeWarn') danger.add(b.lane);
    if (b && b.state === 'specialWarn') for (const l of b.danger ?? []) danger.add(l);
    for (const p of s.projectiles) danger.add(p.lane);
    for (const m of s.marks) if (m.row === 0 && m.state !== 'down') danger.add(m.lane);
    if (danger.has(s.lane)) {
      const safe = [0, 1, 2].filter((l) => !danger.has(l)).sort((a, c) => Math.abs(a - s.lane) - Math.abs(c - s.lane))[0];
      if (safe !== undefined) { if (safe < s.lane) inp.left = true; else inp.right = true; }
    }
    const ch = s.chimneys.find((c) => c.state === 'open' && !c.pending && s.chimneyRect(c));
    if (ch && s.giftCd <= 0 && s.gifts > 0) {
      const r = s.chimneyRect(ch)!;
      inp.gift = true; inp.ax = r.x + r.w / 2; inp.ay = r.y + r.h / 2;
    } else {
      let aim: { x: number; y: number } | null = null;
      const live = s.zombies.filter((z) => z.state === 'walk' || z.state === 'attack' || z.state === 'emerge')
        .map((z) => ({ z, r: s.zombieRects(z) })).filter((q) => q.r)
        // a good player deals with whoever is grabbing a survivor first, then the nearest
        .sort((a, c) => (a.z.prey ? 0 : 1) - (c.z.prey ? 0 : 1) || a.r!.rz - c.r!.rz);
      // like a careful player, never take a shot that would go through a survivor
      const people = s.survivors.map((v) => s.survivorRect(v)).filter((r): r is NonNullable<typeof r> => !!r);
      const clear = (x: number, y: number) => !people.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      const pt = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
      const grid = (r: { x: number; y: number; w: number; h: number }) => [0.5, 0.2, 0.8].flatMap((fx) => [0.5, 0.2, 0.8].map((fy) => ({ x: r.x + r.w * fx, y: r.y + r.h * fy })));
      const target = live.map((q) => [pt(q.r!.head), ...grid(q.r!.head), ...grid(q.r!.armL), ...grid(q.r!.armR), ...grid(q.r!.body)]).flat().find((p) => clear(p.x, p.y));
      if (target) aim = target;
      else if (s.projectiles.length) {
        const p = s.projectiles[0];
        const r = billboardRect(s.view, s.cam, p.x, p.z, 0.9, 0.9, p.y - 0.45);
        if (r) aim = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      } else if (b && b.state !== 'dead' && b.state !== 'enter') {
        const br = s.bossRects(); if (br) aim = { x: br.weak.x + br.weak.w / 2, y: br.weak.y + br.weak.h / 2 };
      }
      if (s.tags[0]?.enabled) inp.interact = true;
      if (aim) {
        s.spare = Math.max(s.spare, 6);
        if (s.loaded === 0) inp.reload = true;
        else if (s.cooldown <= 0) { inp.fire = true; inp.ax = aim.x; inp.ay = aim.y; }
      }
    }
    s.update(1 / 30, inp);
    t += 1 / 30;
  }
  return until();
}

describe('Cast rules', () => {
  it('bosses and their look-alikes never show up as regular zombies', () => {
    for (const ch of Object.values(CHAPTERS)) {
      const looks = chapterLooks(ch);
      for (const l of BOSS_LOOKALIKES) expect(looks, `chapter ${ch.id}`).not.toContain(l);
      for (const l of [8, 9]) expect(looks, `chapter ${ch.id}`).not.toContain(l); // boss corpses
    }
  });
});

describe('Banter', () => {
  it('every zombie that can appear has trash talk with a Santa comeback', () => {
    for (const ch of Object.values(CHAPTERS)) for (const l of chapterLooks(ch)) {
      expect(BANTER[l], `look ${l}`).toBeDefined();
      for (const b of BANTER[l].lines) { expect(b.line.length).toBeGreaterThan(3); expect(b.reply.length).toBeGreaterThan(3); }
    }
  });

  it('zombies heckle during a run and Santa answers each one', () => {
    let total = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const s = new Sim(1, { seed });
      s.begin();
      bot(s, () => s.phase === 'boss', 300);
      const barks = (s.events as { t: string; text?: string; zombie?: boolean }[]).filter((e) => e.t === 'bark');
      const heckles = barks.filter((e) => e.zombie);
      total += heckles.length;
      for (const h of heckles.slice(0, -1)) { // the very last one may still be mid-beat when the run stops
        const v = Object.values(BANTER).flatMap((x) => x.lines).find((q) => q.line === h.text)!;
        expect(barks.slice(barks.indexOf(h) + 1).some((e) => e.text === v.reply), h.text).toBe(true);
      }
    }
    expect(total).toBeGreaterThan(2);
  });
});

describe('Recognition', () => {
  it('Santa sometimes recognises someone he shot, never the same line twice in a run', () => {
    const all = Object.values(RECOGNISE).flat();
    let seen = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = new Sim(1, { seed });
      s.begin();
      bot(s, () => s.phase === 'boss', 300);
      const said = (s.events as { t: string; text?: string }[]).filter((e) => e.t === 'bark' && all.includes(e.text!)).map((e) => e.text);
      expect(new Set(said).size, `seed ${seed}`).toBe(said.length);
      seen += said.length;
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('Chapter 1: The Boulevard', () => {
  it('holds the clock on the chapter card until begin()', () => {
    const s = new Sim(1);
    tick(s, 1);
    expect(s.time).toBe(0);
    s.begin(); tick(s, 1);
    expect(s.time).toBeGreaterThan(0.9);
  });

  it('a bot clears the rails, lands every chimney, saves survivors and beats Rudolph', () => {
    const s = new Sim(1, { seed: 4 });
    s.begin();
    const ok = bot(s, () => s.phase === 'done', 500);
    expect(s.dead).toBe(false);
    expect(ok).toBe(true);
    expect(s.outcome).toBe('clear');
    expect(s.events.some((e) => e.t === 'chapterClear')).toBe(true);
    expect(s.stats.chimneysTotal).toBe(CHAPTER1.shots.reduce((n, q) => n + q.chimneys.length, 0));
    expect(s.stats.chimneys).toBe(s.stats.chimneysTotal);
    expect(s.stats.saved).toBe(s.stats.survivorsTotal);
    expect(s.events.some((e) => e.t === 'bossIntro' && e.name === 'RUDOLPH')).toBe(true);
  });

  it('random casts: the bot finishes Chapter 1 on many different seeds', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = new Sim(1, { seed });
      s.begin();
      expect(bot(s, () => s.phase === 'done', 500), `seed ${seed}`).toBe(true);
      expect(s.stats.saved, `seed ${seed} saves`).toBe(s.stats.survivorsTotal);
    }
  });

  it('a gift that kills a zombie earns the Timmy line, once', () => {
    const s = new Sim(1, { seed: 2 });
    s.begin(); tick(s, 3);
    const z = s.zombies.find((q) => q.state === 'walk' || q.state === 'emerge')!;
    z.state = 'walk';
    const r = s.zombieRects(z)!;
    s.fireGift(r.body.x + r.body.w / 2, r.body.y + r.body.h / 2);
    tick(s, 1);
    expect(z.state).toBe('dead');
    expect(s.events.filter((e) => e.t === 'bark' && e.text === BARKS.timmy)).toHaveLength(1);
  });

  it('a survivor gets bitten if you dawdle, and turns', () => {
    const s = new Sim(1, { seed: 3 });
    s.begin();
    let t = 0;
    while (!s.survivors.length && t < 30) { s.hp = 99; tick(s, 0.1); t += 0.1; }
    const sv = s.survivors[0];
    const before = s.zombies.length;
    for (let i = 0; i < 90 && sv.state === 'danger'; i++) { s.hp = 99; tick(s, 0.1); }
    expect(sv.state).toBe('bitten');
    expect(s.zombies.length).toBeGreaterThan(before);
  });

  it('shooting a survivor costs a heart', () => {
    const s = new Sim(1, { seed: 3 });
    s.begin();
    let t = 0;
    while (!s.survivors.length && t < 30) { s.hp = 5; s.invuln = 99; tick(s, 0.1); t += 0.1; }
    s.invuln = 0; s.hp = 5;
    const sv = s.survivors[0];
    for (const z of s.zombies) if (z.id !== sv.attackerId) z.state = 'dead'; else { z.x = sv.x + 3; z.z = sv.z + 6; }
    const r = s.survivorRect(sv)!;
    s.loaded = 2; s.cooldown = 0;
    s.fire(r.x + r.w / 2, r.y + r.h * 0.15);
    expect(s.hp).toBe(4);
  });

  it('caps gore', () => {
    const s = new Sim(1);
    s.begin();
    for (let i = 0; i < 60; i++) { const z = s.spawn(0, 6, 'walk'); z.state = 'walk'; s.killZombie(z, true); }
    tick(s, 0.5);
    expect(s.particles.length).toBeLessThanOrEqual(MAX_PARTICLES);
    expect(s.decals.length).toBeLessThanOrEqual(MAX_DECALS);
    expect(s.debris.length).toBeLessThanOrEqual(MAX_DEBRIS);
  });

  it('checkpoint retry starts at the boss with a clean encounter', () => {
    const s = new Sim(1, { atBoss: true });
    s.begin();
    expect(s.phase).toBe('boss');
    expect(s.boss!.hp).toBe(TUNING.rudolphHp);
    expect(s.hp).toBe(TUNING.playerHp);
    expect(s.particles.length + s.decals.length + s.debris.length).toBe(0);
  });

  it('Rudolph phase 2 fires once', () => {
    const s = new Sim(1, { atBoss: true });
    s.begin(); tick(s, 4);
    s.damageBoss(TUNING.rudolphHp * 0.6); s.damageBoss(1); s.damageBoss(1);
    expect(s.events.filter((e) => e.t === 'bossPhase' && e.phase === 2)).toHaveLength(1);
  });
});

describe("Two players: Santa's Little Helper", () => {
  it('the elf only shoots once a second phone has joined', () => {
    const s = new Sim(1, { seed: 3 }); s.begin(); tick(s, 3.5);
    const z = s.zombies.find((q) => q.state === 'walk' || q.state === 'emerge')!;
    const r = s.zombieRects(z)!;
    s.update(1 / 60, { ...NO_INPUT, fire2: true, ax2: r.head.x + r.head.w / 2, ay2: r.head.y + r.head.h / 2 });
    expect(s.elf.loaded).toBe(TUNING.elfCylinder);
  });

  it('one revolver headshot drops a zombie; six shots empty the cylinder and it reloads itself', () => {
    const s = new Sim(1, { seed: 3 }); s.begin(); tick(s, 3.5);
    s.elf.on = true;
    const kills = s.stats.kills;
    const z = s.zombies.find((q) => (q.state === 'walk' || q.state === 'emerge') && s.zombieRects(q))!;
    z.speed = 0;
    const r = s.zombieRects(z)!;
    s.update(1 / 60, { ...NO_INPUT, fire2: true, ax2: r.head.x + r.head.w / 2, ay2: r.head.y + r.head.h / 2 });
    expect(z.state).toBe('dead');
    expect(s.stats.kills).toBe(kills + 1);
    for (let i = 0; i < 8; i++) { s.elf.cd = 0; s.update(1 / 60, { ...NO_INPUT, fire2: true, ax2: 5, ay2: 5 }); }
    expect(s.elf.loaded).toBe(0);
    expect(s.elf.reloadT).toBeGreaterThan(0);
    tick(s, TUNING.elfReload + 0.1);
    expect(s.elf.loaded).toBe(TUNING.elfCylinder);
    expect(s.loaded).toBe(TUNING.shellsLoadedMax); // Santa's shells untouched
  });
});

describe('Chapter 2: Swole Night', () => {
  it('a bot clears the gym, the rooftop pool and beats Chad on many seeds', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = new Sim(2, { seed });
      s.begin();
      expect(bot(s, () => s.phase === 'done', 500), `seed ${seed}`).toBe(true);
      expect(s.outcome).toBe('clear');
      expect(s.events.some((e) => e.t === 'bossIntro' && e.name === 'CHAD THUNDERCALVES')).toBe(true);
      expect(s.events.some((e) => e.t === 'chapterClear')).toBe(true);
    }
  });

  it('halfway, Chad loses his pink-shaker arm once and fights one-armed', () => {
    const s = new Sim(2, { atBoss: true, seed: 3 });
    s.begin(); tick(s, 4.5);
    const b = s.boss!;
    expect(b.kind).toBe('chad');
    s.damageBoss(b.maxHp * 0.55);
    expect(b.phase).toBe(2);
    const arms = () => s.debris.filter((d) => d.kind === 'arm' && d.look === CHAD_LOOK).length;
    expect(arms()).toBe(1);
    s.damageBoss(1); s.damageBoss(1);
    expect(arms()).toBe(1);
    tick(s, 1.5);
    expect(s.chadPose(b)).toBe(b.state === 'stunned' ? 'hurt' : 'walk_r');
  });

  it('shooting the raised dumbbell drops it on his head', () => {
    const s = new Sim(2, { atBoss: true, seed: 5 });
    s.begin(); tick(s, 4.5);
    const b = s.boss!;
    b.state = 'throw'; b.t = 0; b.weakHits = 0;
    const hp = b.hp;
    for (let i = 0; i < 4 && b.state === 'throw'; i++) {
      const w = s.bossRects()!.weaks[0];
      s.loaded = 2; s.cooldown = 0;
      s.update(1 / 60, { ...NO_INPUT, fire: true, ax: w.x + w.w / 2, ay: w.y + w.h / 2 });
      b.t = Math.min(b.t, 0.3);
    }
    expect(b.state).toBe('stunned');
    expect(b.hp).toBeLessThan(hp - 8);
    expect(s.projectiles.length).toBe(0);
  });
});

describe('Chapter 3: Club Tinsel', () => {
  it('a bot clears the dance floor, the VIP lounge and beats Lady Gangrene on many seeds', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = new Sim(3, { seed });
      s.begin();
      expect(bot(s, () => s.phase === 'done', 500), `seed ${seed}`).toBe(true);
      expect(s.events.some((e) => e.t === 'bossIntro' && e.name === 'LADY GANGRENE')).toBe(true);
    }
  });

  it('the death drop always leaves one safe lane and hits the lanes it warned about', () => {
    const s = new Sim(3, { atBoss: true, seed: 2 });
    s.begin(); tick(s, 4.5);
    const b = s.boss!;
    for (let i = 0; i < 6; i++) {
      b.state = 'stalk'; b.t = 99; b.step = 2; // next in the cycle: the special
      tick(s, 1 / 30);
      expect(b.state).toBe('specialWarn');
      expect(b.danger!.length).toBe(2);
      expect(b.danger).toContain(s.lane);
      const safe = [0, 1, 2].find((l) => !b.danger!.includes(l))!;
      s.lane = safe; s.cam.x = TUNING.laneX[safe];
      const hp = s.hp;
      tick(s, 1.5);
      expect(s.hp).toBe(hp);
    }
  });
});

describe('Chapter 4: The Mall', () => {
  it('a bot clears the concourse, the food court and beats Mall Santa on many seeds', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = new Sim(4, { seed });
      s.begin();
      expect(bot(s, () => s.phase === 'done', 500), `seed ${seed}`).toBe(true);
      expect(s.events.some((e) => e.t === 'bossIntro' && e.name === 'MALL SANTA')).toBe(true);
    }
  });

  it("the bell calls in shoppers, and standing in a rung lane hurts", () => {
    const s = new Sim(4, { atBoss: true, seed: 6 });
    s.begin(); tick(s, 4.5);
    const b = s.boss!;
    b.state = 'stalk'; b.t = 99; b.step = 1;
    tick(s, 1 / 30);
    expect(b.state).toBe('specialWarn');
    const before = s.zombies.length, hp = s.hp;
    tick(s, 1.3);
    expect(s.zombies.length).toBeGreaterThan(before);
    expect(s.hp).toBeLessThan(hp);
  });
});

describe('Chapter 5: Midnight Massacre', () => {
  it('the bell revives each defeated graveyard zombie once per ring with no duplicates', () => {
    const s = new Sim(5, { atBoss: true });
    s.begin();
    for (let i = 0; i < 10; i++) { s.hp = 99; tick(s, 1); }
    const grave = s.zombies.filter((z) => z.enc);
    for (const z of grave) { if (z.state === 'pending') z.state = 'walk'; s.killZombie(z, false); }
    expect(grave.every((z) => z.state === 'dead')).toBe(true);
    expect(s.reviveRing()).toBe(Math.min(grave.length, TUNING.hordeCap));
    const encs = s.zombies.filter((z) => z.state !== 'dead' && z.state !== 'pending').map((z) => z.enc);
    expect(new Set(encs).size).toBe(encs.length);
    expect(s.reviveRing()).toBe(0);
  });

  it('phase gates fire once; defeat stops spawning and collapses the horde', () => {
    const s = new Sim(5, { atBoss: true });
    s.begin(); tick(s, 5); s.hp = 99;
    const b = s.boss!;
    b.state = 'stalk';
    s.damageBoss(b.maxHp * 0.4); s.damageBoss(1); s.damageBoss(1);
    expect(s.events.filter((e) => e.t === 'bossPhase' && e.phase === 2)).toHaveLength(1);
    s.damageBoss(b.maxHp); s.damageBoss(5);
    expect(s.events.filter((e) => e.t === 'bossDefeated')).toHaveLength(1);
    expect(s.spawningStopped).toBe(true);
    tick(s, 3);
    expect(s.activeHorde()).toBe(0);
  });

  it('grave rush always leaves a safe lane', () => {
    for (let seed = 1; seed < 30; seed++) {
      const s = new Sim(5, { seed, atBoss: true });
      s.begin();
      s.lane = seed % 3;
      s.markGraves();
      const row0 = s.marks.filter((m) => m.row === 0).map((m) => m.lane);
      expect(row0).toContain(s.lane);
      expect(new Set(row0).size).toBeLessThan(3);
    }
  });

  it('full chapter: hill, Zombie Jesus, final present, finale done', () => {
    const s = new Sim(5, { seed: 11 });
    s.begin();
    const ok = bot(s, () => s.phase === 'done', 500);
    expect(s.dead).toBe(false);
    expect(ok).toBe(true);
    expect(s.treeLit).toBe(true);
    expect(s.events.some((e) => e.t === 'finaleDone')).toBe(true);
  });

  it('random casts: the bot finishes Chapter 4 on many different seeds', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = new Sim(5, { seed });
      s.begin();
      expect(bot(s, () => s.phase === 'done', 500), `seed ${seed}`).toBe(true);
      expect(s.stats.saved, `seed ${seed} saves`).toBe(s.stats.survivorsTotal);
    }
  });

  it('the church tree refuses the present while the boss lives', () => {
    const s = new Sim(5, { atBoss: true });
    s.begin(); tick(s, 2);
    s.update(1 / 60, { ...NO_INPUT, interact: true });
    expect(s.treeLit).toBe(false);
    expect(s.present).toBe(true);
  });
});

describe('Voices: Zombie Jesus and the elf', () => {
  type Bark = { t: string; text?: string; who?: string };
  it('Zombie Jesus taunts on entry, at both phase changes and gets the last word before Santa', () => {
    const s = new Sim(5, { seed: 11 });
    s.begin();
    bot(s, () => s.phase === 'done', 500);
    const barks = (s.events as Bark[]).filter((e) => e.t === 'bark');
    const his = barks.filter((e) => e.who === JESUS_WHO).map((e) => e.text!);
    const all = [...JESUS.enter, ...JESUS.bell, ...JESUS.grave, ...JESUS.hit, ...JESUS.hurt, JESUS.p2, JESUS.p3, JESUS.dead];
    expect(his.every((t) => all.includes(t))).toBe(true);
    expect(his.some((t) => JESUS.enter.includes(t))).toBe(true);
    for (const t of [JESUS.p2, JESUS.p3, JESUS.dead]) expect(his.filter((x) => x === t)).toHaveLength(1);
    const i = barks.findIndex((e) => e.text === JESUS.dead);
    expect(barks.slice(i + 1).some((e) => e.text === CHAPTERS[5].bossOutro && !e.who)).toBe(true);
  });

  it('the elf says hello once when the second phone joins, quips, and banters with Santa', () => {
    const s = new Sim(1, { seed: 4 });
    s.begin();
    s.elf.on = true; tick(s, 0.1); s.elf.on = false; tick(s, 0.1); // clear any earlier greeting
    s.elf.on = true;
    let t = 0;
    while (s.phase !== 'done' && !s.dead && t < 300) {
      // the elf plinks at whatever is closest while the bot plays Santa
      const z = s.zombies.filter((q) => q.state === 'walk' || q.state === 'attack').map((q) => s.zombieRects(q)).filter((r) => r).sort((a, b) => a!.rz - b!.rz)[0];
      const inp = z ? { fire2: true, ax2: z.head.x + z.head.w / 2, ay2: z.head.y + z.head.h / 2 } : {};
      bot(s, () => true, 0); s.update(1 / 60, { ...NO_INPUT, ...inp }); t += 1 / 60;
    }
    const barks = (s.events as Bark[]).filter((e) => e.t === 'bark');
    const elf = barks.filter((e) => e.who === ELF_WHO).map((e) => e.text!);
    expect(elf.filter((x) => ELF.join.includes(x))).toHaveLength(1);
    const known = [...ELF.join, ...ELF.reload, ELF.dry, ELF.headshot, ...ELF.kill, ...ELF.santaHurt, ...ELF.boss, ELF.clear, ...ELF.banter.map((b) => b.line)];
    expect(elf.every((x) => known.includes(x))).toBe(true);
    expect(elf.length).toBeGreaterThan(2);
    for (const b of ELF.banter) {
      const i = barks.findIndex((e) => e.text === b.line);
      if (i >= 0) expect(barks.slice(i + 1, i + 3).some((e) => e.text === b.reply)).toBe(true);
    }
  });
});

describe('Speedloader pickups', () => {
  it('only drop with a second player; shooting one reloads the elf with six double-damage rounds', () => {
    const solo = new Sim(1, { seed: 3 }); solo.begin();
    bot(solo, () => solo.phase === 'done', 300);
    expect(solo.ammoDrops.some((a) => a.kind === 'speedloader')).toBe(false);

    const s = new Sim(1, { seed: 3 }); s.begin(); s.elf.on = true;
    let found: Sim['ammoDrops'][number] | undefined, t = 0;
    while (!found && t < 200 && !s.dead && s.phase !== 'done') { bot(s, () => true, 0); s.update(1 / 60, { ...NO_INPUT }); t += 1 / 60;
      // keep the bot playing Santa
      bot(s, () => s.ammoDrops.some((a) => a.kind === 'speedloader') || s.phase === 'done', 2);
      found = s.ammoDrops.find((a) => a.kind === 'speedloader'); }
    expect(found).toBeTruthy();
    s.elf.loaded = 1;
    const r = billboardRect(s.view, s.cam, found!.x, found!.z, 0.9, 0.7, 0)!;
    s.update(1 / 60, { ...NO_INPUT, fire2: true, ax2: r.x + r.w / 2, ay2: r.y + r.h / 2 });
    expect(s.elf.hot).toBe(TUNING.elfCylinder);
    expect(s.elf.loaded).toBe(TUNING.elfCylinder);
  });
});

describe('Fair attacks', () => {
  const setup = () => {
    const s = new Sim(1, { seed: 2 }); s.begin();
    tick(s, 0.5);
    s.zombies = []; (s as any).survivors = []; (s as any).spawningStopped = true;
    return s;
  };
  it('a zombie the rail carries Santa past (even mid-attack) never hurts him and is cleared', () => {
    const s = setup();
    const z = (s as any).spawn(s.cam.x, s.cam.z + 1.2, 'walk', 0, 1); z.state = 'attack'; z.cooldown = 0; z.attackT = 0;
    const hp = s.hp;
    s.cam.z += 2.5; // the camera moves on past it
    for (let i = 0; i < 60 * 6; i++) { s.cam.z = Math.max(s.cam.z, z.z + 1.0); (s as any).updateZombies(1 / 60); }
    expect(s.hp).toBe(hp);
    expect(z.state).toBe('dead');
  });
  it('a zombie just off the edge of the screen cannot attack; once it walks into view it can', () => {
    const s = setup();
    const z = (s as any).spawn(s.cam.x + 1.25, s.cam.z + 0.9, 'walk', 0, 1); z.state = 'walk'; z.speed = 0;
    expect((s as any).onScreen(z)).toBe(false);
    const hp = s.hp;
    for (let i = 0; i < 60 * 4; i++) (s as any).updateZombies(1 / 60);
    expect(s.hp).toBe(hp);
    z.x = s.cam.x; z.z = s.cam.z + 1.3; z.speed = 0;
    expect((s as any).onScreen(z)).toBe(true);
    for (let i = 0; i < 60 * 4; i++) (s as any).updateZombies(1 / 60);
    expect(s.hp).toBeLessThan(hp);
  });
});

describe('Combos', () => {
  const setup = () => {
    const s = new Sim(1, { seed: 2 }); s.begin();
    tick(s, 0.5);
    s.zombies = []; (s as any).survivors = []; (s as any).spawningStopped = true; s.events = [];
    return s;
  };
  const pack = (s: Sim, n: number, dz = 3.2) => {
    const zs = [];
    for (let i = 0; i < n; i++) {
      const z = (s as any).spawn(s.cam.x + (i - (n - 1) / 2) * 0.45, s.cam.z + dz + i * 0.05, 'walk', 0, 1);
      z.state = 'walk'; z.speed = 0; z.t = 5; z.hp = 1; zs.push(z);
    }
    return zs;
  };
  const fireAt = (s: Sim, x: number, z: number) => {
    const r = billboardRect(s.view, s.cam, x, z, 0.9, 1.9, 0)!;
    s.update(1 / 60, { ...NO_INPUT, fire: true, ax: r.x + r.w / 2, ay: r.y + r.h * 0.55 });
  };

  it('one blast that drops several zombies calls out a multi-kill with points, not a pile of HEADSHOT panels', () => {
    const s = setup();
    const zs = pack(s, 3);
    fireAt(s, s.cam.x, zs[1].z);
    const kills = zs.filter((z) => z.state === 'dead').length;
    expect(kills).toBeGreaterThanOrEqual(2);
    const m = s.events.find((e) => e.t === 'multi') as Extract<GameEvent, { t: 'multi' }> | undefined;
    expect(m?.n).toBe(kills);
    expect(m!.pts).toBe(kills * (kills - 1) * 50);
    expect(s.events.some((e) => e.t === 'panel')).toBe(false);
    expect(s.stats.bestMulti).toBe(kills);
    expect(s.combo).toBe(kills);
  });

  it('a kill chain grows while kills keep coming and lapses after the window', () => {
    const s = setup();
    for (let i = 0; i < 4; i++) {
      const [z] = pack(s, 1); (s as any).killZombie(z, false);
      tick(s, 1);
    }
    expect(s.combo).toBe(4);
    expect(s.stats.bestCombo).toBe(4);
    tick(s, TUNING.comboWindow + 0.2);
    expect(s.combo).toBe(0);
    expect(s.stats.bestCombo).toBe(4);
  });

  it('getting hurt, or a shotgun blast that hits nothing with zombies about, breaks the chain', () => {
    const s = setup();
    for (let i = 0; i < 6; i++) { const [z] = pack(s, 1); (s as any).killZombie(z, false); }
    expect(s.combo).toBe(6);
    s.events = [];
    s.hurt(s.cam.x, s.cam.z + 1);
    expect(s.combo).toBe(0);
    expect(s.events.some((e) => e.t === 'toast' && e.text.includes('BROKEN'))).toBe(true);

    for (let i = 0; i < 3; i++) { const [z] = pack(s, 1); (s as any).killZombie(z, false); }
    pack(s, 1, 6);          // one still standing, off to the side of where we shoot
    s.update(1 / 60, { ...NO_INPUT, fire: true, ax: 4, ay: 4 });
    expect(s.combo).toBe(0);
  });
});
