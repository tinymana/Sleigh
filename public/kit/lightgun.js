/*!
 * Tiny Mana Light Gun Kit v1.0.0
 * Turn phones into light guns for a game running on a TV or big screen.
 *
 *   <script src="kit/lightgun.js"></script>
 *   const gun = LightGun.host({ maxPlayers: 2, title: 'My Game', onFire(p) { ... } });
 *
 * Phones open kit/gun.html (the QR code from gun.drawQR points there), aim by pointing,
 * and send fire / button / reload / start / text events. See kit/README.md for the full API.
 * Transport: Supabase Realtime broadcast, one channel per 4-letter room code.
 * Add ?local to the game URL (and the QR link carries it) to test with tabs on one computer.
 */
(function () {
  'use strict';
  const VERSION = '1.0.0';
  const SB_URL = 'https://epvpekylasvxoipxyvku.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVwdnBla3lsYXN2eG9pcHh5dmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NjI2NjcsImV4cCI6MjExMTAzODY2N30.nlAMfLhBpIDZEyjGAinOpav4gvtY4oklumw3eGT_qAw';
  const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const COLORS = ['#ffb21c', '#2fd4d0', '#ff5d8f', '#8be04e'];
  const KIT_BASE = (() => { try { return new URL('.', document.currentScript.src).href; } catch (e) { return new URL('kit/', location.href).href; } })();

  /* ------------------------------------------------------------ helpers */
  const loaded = {};
  function loadScript(src) {
    if (!loaded[src]) loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return loaded[src];
  }
  function newCode() { let s = ''; for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return s; }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  function isLocal() { return new URLSearchParams(location.search).has('local'); }
  function clamp(v, a, b) { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; }

  /* ------------------------------------------------------------ transport */
  let client = null;
  async function openChannel(room, onMsg, onStatus) {
    const name = 'lg-' + room;
    if (isLocal() || !('WebSocket' in window)) {
      if (!window.BroadcastChannel) { onStatus('offline'); return {send() {}, close() {}}; }
      const bc = new BroadcastChannel(name);
      bc.onmessage = e => { try { onMsg(e.data); } catch (err) { console.error(err); } };
      setTimeout(() => onStatus('live'), 0);
      return {send: m => bc.postMessage(m), close: () => bc.close()};
    }
    if (!window.supabase) { try { await loadScript(KIT_BASE + 'lib/supabase.js'); } catch (e) { onStatus('offline'); return {send() {}, close() {}}; } }
    if (!client) client = window.supabase.createClient(SB_URL, SB_KEY, {auth: {persistSession: false, autoRefreshToken: false}});
    let ch = null, closed = false, retry = 0;
    function connect() {
      onStatus('connecting');
      ch = client.channel(name, {config: {broadcast: {self: false, ack: false}}});
      ch.on('broadcast', {event: 'm'}, ({payload}) => { try { onMsg(payload); } catch (err) { console.error(err); } });
      ch.subscribe(st => {
        if (st === 'SUBSCRIBED') { retry = 0; onStatus('live'); }
        else if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') && !closed) {
          onStatus('offline'); try { client.removeChannel(ch); } catch (e) {}
          setTimeout(() => { if (!closed) connect(); }, Math.min(8000, 1000 * (++retry)));
        }
      });
    }
    connect();
    return {send: m => { if (ch) ch.send({type: 'broadcast', event: 'm', payload: m}).catch(() => {}); }, close: () => { closed = true; if (ch) client.removeChannel(ch); }};
  }

  /* ------------------------------------------------------------ host (the TV / game side) */
  function host(opts = {}) {
    const o = Object.assign({
      maxPlayers: 2, title: document.title, room: null, gunPage: KIT_BASE + 'gun.html',
      theme: {}, buttons: [], reload: false, smoothing: 18, dropAfter: 20000,
      onJoin() {}, onLeave() {}, onFire() {}, onButton() {}, onReload() {}, onStart() {}, onText() {}, onStatus() {}
    }, opts);
    o.maxPlayers = clamp(o.maxPlayers, 1, 4);

    let room = cleanCode(o.room);
    if (room.length !== 4) { try { room = cleanCode(sessionStorage.getItem('lg_room')); } catch (e) {} }
    if (room.length !== 4) room = newCode();
    try { sessionStorage.setItem('lg_room', room); } catch (e) {}

    const joinUrl = (() => { const u = new URL(o.gunPage, location.href); u.searchParams.set('r', room); if (isLocal()) u.searchParams.set('local', ''); return u.href.replace('local=', 'local'); })();
    const players = Array.from({length: o.maxPlayers}, (_, i) => ({
      index: i, number: i + 1, color: COLORS[i], id: null, connected: false, last: 0,
      nx: 0, ny: 0, tx: 0, ty: 0, buttons: {}, data: {}
    }));
    let status = 'connecting', link = null, phase = 'title', state = {};
    const api = {
      version: VERSION, room, joinUrl, players, get status() { return status; },
      active: () => players.filter(p => p.connected),
      player: id => players.find(p => p.id === id),
      screen(p, w, h) { return {x: (p.nx + 1) / 2 * w, y: (p.ny + 1) / 2 * h}; },
      tick, setState, feedback, ask, drawQR, close
    };

    function send(m) { if (link) link.send(m); }
    function config(p) {
      return {title: o.title, theme: o.theme, buttons: o.buttons, reload: !!o.reload, color: p.color, number: p.number};
    }
    /* call every frame with dt in seconds: eases each sight toward its latest aim and drops silent phones */
    function tick(dt) {
      const k = Math.min(1, dt * o.smoothing), now = performance.now();
      for (const p of players) {
        p.nx += (p.tx - p.nx) * k; p.ny += (p.ty - p.ny) * k;
        if (p.connected && now - p.last > o.dropAfter) { p.connected = false; o.onLeave(p); pushState(); }
      }
    }
    /* phase: 'title' | 'play' | 'results' (anything else is treated like title); timeLeft in seconds;
       scores: {playerIndex: number}; winner: playerIndex or null */
    function setState(s) { state = Object.assign({}, state, s); if (s.phase) phase = s.phase; pushState(); }
    function pushState() {
      send({t: 'state', s: phase, left: state.timeLeft != null ? +(+state.timeLeft).toFixed(1) : null,
        win: state.winner != null && players[state.winner] ? players[state.winner].id : null,
        msg: state.message || null,
        pl: players.filter(p => p.connected).map(p => ({id: p.id, p: p.index, score: (state.scores || {})[p.index] ?? 0})),
        ask: players.filter(p => p.connected && p.data.ask).map(p => ({id: p.id, kind: p.data.ask.kind, label: p.data.ask.label, max: p.data.ask.max}))});
    }
    function feedback(p, text, f = {}) { if (p && p.connected) send({t: 'fx', id: p.id, s: String(text), bad: !!f.bad}); }
    /* ask a phone to type something: kind 'initials' (3 letters) or 'text'. Answer arrives in onText(p, kind, value). */
    function ask(p, kind = 'initials', label = '', max = 3) { if (!p) return; p.data.ask = kind ? {kind, label, max} : null; pushState(); }
    function drawQR(canvas, c = {}) {
      const draw = () => {
        try { const q = window.qrcode(0, 'M'); q.addData(joinUrl); q.make();
          const n = q.getModuleCount(), g = canvas.getContext('2d'), m = 2, sz = canvas.width / (n + m * 2);
          g.fillStyle = c.light || '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = c.dark || '#111';
          for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(Math.floor((k + m) * sz), Math.floor((r + m) * sz), Math.ceil(sz), Math.ceil(sz));
        } catch (e) { console.error(e); }
      };
      if (window.qrcode) draw(); else loadScript(KIT_BASE + 'lib/qrcode.js').then(draw).catch(() => {});
    }
    async function onMsg(m) {
      if (!m || typeof m.id !== 'string' || !m.t || m.t === 'state' || m.t === 'slot' || m.t === 'fx') return;
      const now = performance.now();
      let p = players.find(q => q.connected && q.id === m.id);
      if (m.t === 'hello') {
        if (!p) p = players.find(q => q.id === m.id) || players.find(q => !q.connected);
        if (!p) { send({t: 'slot', id: m.id, p: -1}); return; }
        const fresh = !p.connected;
        if (p.id !== m.id) { p.id = m.id; p.data = {}; p.buttons = {}; p.nx = p.tx = 0; p.ny = p.ty = 0; }
        p.connected = true; p.last = now;
        send({t: 'slot', id: m.id, p: p.index, cfg: config(p)});
        if (fresh) o.onJoin(p);
        pushState(); return;
      }
      if (!p) return;
      p.last = now;
      if (m.t === 'aim' || m.t === 'fire') { p.tx = clamp(m.x, -1.2, 1.2); p.ty = clamp(m.y, -1.2, 1.2); }
      if (m.t === 'fire') { p.nx = p.tx; p.ny = p.ty; o.onFire(p); }
      else if (m.t === 'btn') { const b = String(m.b); p.buttons[b] = !!m.down; o.onButton(p, b, !!m.down); }
      else if (m.t === 'reload') o.onReload(p);
      else if (m.t === 'start') o.onStart(p);
      else if (m.t === 'text') { const kind = p.data.ask ? p.data.ask.kind : String(m.kind); p.data.ask = null; pushState(); o.onText(p, kind, String(m.v || '').slice(0, 40)); }
      else if (m.t === 'bye') { p.connected = false; o.onLeave(p); pushState(); }
    }
    function close() { if (link) link.close(); clearInterval(beat); }
    openChannel(room, onMsg, st => { status = st; o.onStatus(st); if (st === 'live') pushState(); }).then(l => { link = l; });
    const beat = setInterval(pushState, 600);
    return api;
  }

  window.LightGun = {version: VERSION, host, newCode, cleanCode, isLocal, colors: COLORS, _open: openChannel, _base: KIT_BASE};
})();
