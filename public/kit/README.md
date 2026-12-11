# Tiny Mana Light Gun Kit

Turn phones into light guns for any game that runs in a browser on a TV or big screen. Players scan a QR code, point their phone at the TV to aim, and press a big trigger to fire. It supports up to 4 players, extra buttons such as cover, reload by flicking down, and start and high-score initials from the phone.

- **Try it:** [Test range demo](https://tinymana.github.io/ShootingGallery/kit/demo.html): a mini rail-shooter range with cover and reload
- **Used by:** Tumbleweed Gulch Shooting Gallery (`../index.html`)

## Files
| File | What it is |
| --- | --- |
| `lightgun.js` | The library your game loads. It handles room codes, the QR code, players, aim smoothing and messages. |
| `gun.html` | The phone controller. Players never need a different one: each game themes it. |
| `demo.html` | A small working example game to copy from. |
| `lib/` | supabase-js 2.119.2 and qrcode-generator 2.0.4 (MIT). They load on demand. |

## Quick start
```html
<script src="kit/lightgun.js"></script>
<canvas id="qr" width="240" height="240"></canvas> <b id="code"></b>
<script>
const gun = LightGun.host({
  maxPlayers: 2,                                  // 1 to 4
  title: 'My Game',
  buttons: [{id: 'cover', label: 'COVER', hold: true}],  // optional extra phone buttons (up to 4)
  reload: true,                                   // flick down or point below the TV sends onReload
  onJoin(p)  { console.log('Player', p.number, 'joined in', p.color); },
  onFire(p)  { const {x, y} = gun.screen(p, canvas.width, canvas.height); /* hit-test at x, y */ },
  onButton(p, id, down) { if (id === 'cover') p.data.cover = down; },
  onReload(p) { p.data.ammo = 6; },
  onStart()  { startRound(); },
});
document.getElementById('code').textContent = gun.room;
gun.drawQR(document.getElementById('qr'));

function loop(dt) {
  gun.tick(dt);                                   // call every frame: smooths each sight, drops silent phones
  for (const p of gun.active()) {
    const {x, y} = gun.screen(p, canvas.width, canvas.height);  // where to draw p's sight
  }
}
</script>
```

## Host API
`LightGun.host(options)` returns `gun`.

**Options**
- `maxPlayers` (1 to 4), `title` (shown on the phones)
- `buttons`: `[{id, label, hold}]`. `hold: true` sends both press and release, for cover or a charge shot.
- `reload`: turn on the flick-down and point-below-the-screen reload gestures
- `theme`: `{accent, bg1, bg2, button, text, font, logo, startImage, againImage}`. Colors are CSS colors. `font`, `logo` and the images are absolute URLs (use `new URL('art/x.webp', location.href).href`).
- `room`: force a 4-letter code (otherwise a random one is kept for the browser tab)
- `smoothing` (default 18) and `dropAfter` in ms (default 20000)
- Events: `onJoin(p)`, `onLeave(p)`, `onFire(p)`, `onButton(p, id, down)`, `onReload(p)`, `onStart(p)`, `onText(p, kind, value)`, `onStatus('connecting' | 'live' | 'offline')`

**Methods and fields**
- `gun.room`, `gun.joinUrl`, `gun.status`
- `gun.players`: every slot. `gun.active()`: just the connected ones.
- Each player has `p.index`, `p.number`, `p.color`, `p.connected`, `p.nx` and `p.ny` (aim from -1 to 1 across the screen), `p.buttons` (`{cover: true}` while held) and `p.data` (yours to store anything in).
- `gun.screen(p, width, height)`: the player's sight in your screen pixels
- `gun.tick(dt)`: call once per frame
- `gun.setState({phase, timeLeft, scores, winner, message})`: what the phones show. `phase` is `'title'`, `'play'` or `'results'`. `scores` is `{playerIndex: points}` and `winner` is a player index. The phones show the trigger during play, Start on the title screen, and Again on results.
- `gun.feedback(p, text, {bad})`: flashes text on that phone and buzzes it, such as `+100` or `RELOAD!`
- `gun.ask(p, 'initials')`: asks that phone to type 3 letters, and the answer arrives in `onText`. Use `gun.ask(p, null)` to cancel.
- `gun.drawQR(canvas, {dark, light})`: draws a QR code that opens the gun page already joined to this room

## How aiming works
The top edge of the phone is the barrel. When the player taps **Center** while pointing at the middle of the TV, the phone remembers that direction. Turning left and right (compass yaw) moves the sight across, and tipping up and down (pitch) moves it vertically. Twisting the phone (roll) is ignored. The phone does the math and sends `x` and `y` from -1 to 1 about 25 times a second, and `fire` carries the exact aim at the moment of the shot, so network delay doesn't move the shot.

- **Re-center** on the phone fixes slow gyro drift.
- **Aim speed** (1 to 9) changes how far you turn to cross the TV, from about 24° to about 6° to each edge.
- **Touchpad fallback:** phones without a motion sensor, or where motion access is denied, get a slide-to-aim pad.

## How the link works
Each room is a Supabase Realtime broadcast channel named `lg-<CODE>` on the **tiny-mana-jams** project. Messages are small JSON objects and nothing is stored. Add `?local` to the game URL to test with tabs in one browser and no internet: the QR link carries `?local` along.

**Phone to game:** `hello`, `aim {x,y}`, `fire {x,y}`, `btn {b, down}`, `reload`, `start`, `text {kind, v}`, `bye`

**Game to phone:** `slot {p, cfg}`, `state {s, left, pl, ask, win, msg}`, `fx {s, bad}`

## Tips for rail shooters (Time Crisis and House of the Dead style)
- Cover pedal: a `hold: true` button. While `p.buttons.cover` is true, the player can't shoot or be hit, and ammo refills.
- Reload: turn on `reload: true` and refill in `onReload`. Show **RELOAD!** with `gun.feedback`.
- Co-op: draw each sight in `p.color` and keep scores per player in `p.data`.
- Players can't see their phone while looking at the TV, so keep every phone message short and loud.
