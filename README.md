# SLEIGH: West Hollyweird

*One night. Every chimney. Even the ones with zombies.*

Santa's sleigh crash-lands on the Boulevard in West Hollyweird in the middle of a zombie outbreak on Christmas Eve. **SLEIGH** is an on-rails light-gun shooter in the spirit of arcade zombie shooters, played for Naked Gun / Leisure Suit Larry–style comedy with a queer camp heart and a bleeped, foul-mouthed Santa.

The look is colorful comic-book noir: heavy black ink, hard two-tone shadows, halftone and grain, neon purple/teal nights with pink and cyan signage, gold Christmas lights, green zombies and very red blood. Pop-up comic panels for headshots, narration boxes for Santa's lines.

Everything (code, characters, venues, signage, music, SFX) is original and generated in code. All venues and performers are fictional.

## Play it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build at http://localhost:4173
npm test           # simulation tests (Vitest)
```

The build uses a relative base, so `dist/` works from any GitHub Pages subpath. `.github/workflows/pages.yml` tests, builds and deploys on every push to `main` once Pages is set to **Source: GitHub Actions** in the repo settings.

## Controls

| | Desktop | Touch (landscape phone / tablet) |
|---|---|---|
| Aim + fire | Mouse + left click | Tap where you want to shoot |
| Swap shotgun / gift cannon | Right click, Q, Tab or mouse wheel | GIFT button (toggles) |
| Reload | R or Space (or just keep shooting) | RELOAD button |
| Dodge (boss fights) | A / D or arrow keys | ◀ ▶ buttons |
| Deliver the final present | E / Enter, or click the tag | Tap the tag |
| Pause | Esc / P / pause button | Pause button |

The gift cannon lobs presents. Land one in a chimney and it counts as delivered; land it anywhere else and it explodes festively, killing whatever's nearby, Timmy's PS6 included.

## What's in this slice

**Chapter 1: The Boulevard** (rails: crash site → boulevard → rooftops → pool party)
- Zombies emerge from doors, bushes, roof edges and the pool. Holds wait for each wave.
- Survivors (drag queens, drawn in full color so you know not to shoot them) are grabbed by zombies. Save them for shells or a heart; dawdle and they turn; shoot them and it costs you a heart.
- Three chimneys for the gift cannon (Perfect Christmas needs all of them).
- **Boss: RUDOLPH, the Red-Nosed Roadkill.** Lane telegraphs before he charges (dodge, then punish the stun), flaming ornaments you can shoot out of the air, phase 2 at half health. The nose is the weak point.

**Chapter 4: Midnight Massacre** (hill approach → churchyard)
- **Boss: ZOMBIE JESUS.** The bell swings and pulses green, then every defeated graveyard zombie gets back up (tracked by encounter ID, once per ring, capped horde). At two-thirds health, grave tiles flash before hands burst through the snow, and one lane always stays safe. Below 30% he interleaves both with recovery windows. The halo is the weak point; the final hit shatters it. Then deliver the last present to the tree.
- Checkpoint at the arena: dying in a boss fight restarts just the fight with baseline health, ammo and present.

**Run flow:** title → chapter card (real loading progress) → chapter → results (rank, kills, headshots, accuracy, chimneys, queens saved, time) → Midnight Mass → final results with Perfect Christmas. Fastest times are saved locally.

**Roadmap:** Chapter 2, *Club Tinsel* (boss: Lady Gangrene), and Chapter 3, *The Mall*, where Santa restocks the gifts and the gym is inside the mall (boss: Chad Thundercalves). See `src/game/chapters.ts`.

## Soundtrack

The score is adaptive. Each chapter has a cruise layer and a combat layer; combat swells in when a wave hits and fades on the move, bosses get a heavier mix, and chimney hits / headshots / saves fire musical stingers on the beat. With no files present, the game plays a procedural score (disco-house for the Boulevard, organ and choir for Midnight Mass).

To use your own (e.g. Suno) tracks, drop MP3s into `public/assets/music/`. Each chapter's cruise and combat tracks should share BPM and key so the crossfade lands cleanly:

| File | Used for |
|---|---|
| `title.mp3` | Title screen |
| `ch1-cruise.mp3`, `ch1-combat.mp3` | Chapter 1 (crossfaded) |
| `boss-rudolph.mp3` | Rudolph |
| `ch4-cruise.mp3`, `ch4-combat.mp3` | Midnight Mass (crossfaded) |
| `boss-jesus.mp3` | Zombie Jesus |
| `victory.mp3` | Results |
| `gameover.mp3` | Santa Down |

## Art slots

Optional 16:9 PNGs in `public/assets/`. When missing, the game draws its own comic-style cards.

| File | Shown |
|---|---|
| `sleigh-title.png` | Title screen (menu buttons sit lower-left) |
| `load-ch1.png` | Chapter 1 loading card |
| `load-midnight-massacre.png` | Chapter 4 loading card |
| `load-ch2.png` / `load-ch3.png` | Club Tinsel / The Mall loading cards (chapters 2–3, stored for later) |
| `boss-rudolph.png`, `boss-jesus.png` | Freeze-frame boss intro cards (name is set in the purple band) |
| `boss-gangrene.png`, `boss-chad.png` | Boss cards for chapters 2–3 (stored for later) |

If a loader PNG has a baked empty progress track, it's auto-detected at runtime and the fill is drawn inside it; the detected rect is logged to the console so you can pin it in `src/config.ts`.

## Options

Volume, music volume, screen shake, and **reduced gore** (visual only: blood becomes snow and confetti, no dismemberment; gameplay is identical).

## Code map

- `src/game/sim.ts`: DOM-free simulation: rails, holds, light-gun hit tests (heads, arms, weak points), gift cannon, survivors, gore, both bosses.
- `src/game/chapters.ts`: chapter scripts, bark lines (`{beep}` = bleep), arena data.
- `src/render/view.ts`: projected walls/ground + depth-sorted inked billboards and neon glow.
- `src/render/ink.ts`: character, boss and prop painters.
- `src/render/hud.ts`, `screens.ts`: HUD, captions, comic panels, cards, first-person weapons.
- `src/core/audio.ts`: generated SFX + adaptive score + MP3 crossfades.

Dev shortcuts: `?chapter=1` or `?chapter=4` opens a chapter card directly; add `&boss` to start at the boss.

## Website

The public site lives in `site/` (plain HTML/CSS, web-sized art in `site/assets/`).
`npm run build:pages` builds the game into `dist-pages/play/` and copies the site to `dist-pages/`,
which is what the GitHub Pages workflow deploys: the site at https://tinymana.github.io/Sleigh/ and the game at `/play/`.

## Sprites

Painted characters live in `public/assets/sprites/<character>/` (zombies: clubkid, queen, leather, santa, church, gym — looks 0-5; bosses: rudolph, jesus; survivors: holly, mary, anita). The churchgoer also has `crawl` for climbing out of graves: five poses
(`walk`, `walk_l`, `walk_r`, `lunge`, `death`, all on one canvas with a bottom-centre pivot) plus gore
pieces (`arm_l`, `arm_r`, `head`). `walk_l` / `walk_r` mean the character's own left / right arm is gone.
They are made from the art packs with `python3 scripts/prep_sprites.py <unzipped-packs-dir>`, which adds the
outer ink line, the queen's neon grade, and resizes to WebP. Hit boxes for each character are in
`SPRITES` in `src/config.ts`; if new art is added, measure its head and arms on the walk pose and add a row.
If a sprite is missing the game falls back to the old ink drawings.

## Painted plates

A shot can swap its drawn set for a painting (`plate` in `src/game/chapters.ts`). The painting is lined up with the
3D camera: its vanishing point sits on the horizon (the shot's camera keys set `hz` to the painting's horizon height),
and spawn positions are read off the painting (ground pixel → world: x = 1.6·(px − vpx)/(py − vpy),
z = zRef + 1.6·0.95·plateHeight/(py − vpy)). When the camera moves up the street the plate zooms so the
ground `match` units ahead stays lined up, and the transparent foreground frame rushes past and fades.
Painted so far: the boulevard, pool and graveyard hill shots, and both boss arenas (parking lot, church). `roof-fg.webp` is waiting for its rooftops plate. Chimneys on a painting are marked with a gold ring instead of drawn; the church bell is still drawn in code, placed in the painted tower arch; the finale tree is `sprites/tree/{unlit,lit}.webp`.

## Phone light gun

House of the Dead style: run SLEIGH on a TV or laptop, pick **PHONE LIGHT GUN** on the title screen and scan the code.
The phone becomes Santa's shotgun (point to aim, candy-cane trigger, flick down to reload, GIFT CANNON / RELOAD / DODGE buttons,
START to begin and to get back up). It uses the Tiny Mana Light Gun Kit (`public/kit/`, copied from tinymana/ShootingGallery);
`public/kit/gun.html` is SLEIGH's own Santa-themed copy of the phone page. Glue code: `src/core/phonegun.ts`.
Add `?local` to the game URL to test with two tabs on one computer.
