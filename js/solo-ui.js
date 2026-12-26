/* MAT 0.8 – alleen-spelen: gemeenschappelijk scherm, Snake en Tetris. Sudoku en Patience staan in solo-ui2.js. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {}; MAT.solo = MAT.solo || {};
  var L = function () { return MAT.solo.logic; }, t = function (k, p) { return MAT.t(k, p); }, esc = function (s) { return MAT.util.esc(s); }, S = function () { return MAT.store; };
  var games = {}, cur = null, root = null, gid = null;
  function theme() { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function cssv(n, d) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || d; } catch (e) { return d; } }
  function rgb(h) { h = String(h || '').trim(); var m = /^#?([0-9a-f]{6})$/i.exec(h); if (m) { var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } m = /rgba?\(([^)]+)\)/.exec(h); if (m) { var q = m[1].split(',').map(parseFloat); return [q[0] | 0, q[1] | 0, q[2] | 0]; } return [224, 161, 76]; }
  function hexA(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixW(h, f) { var c = rgb(h); return 'rgb(' + Math.round(c[0] + (255 - c[0]) * f) + ',' + Math.round(c[1] + (255 - c[1]) * f) + ',' + Math.round(c[2] + (255 - c[2]) * f) + ')'; }
  function rr(c, x, y, w, h, r) { if (c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); return; } r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function pal() {
    var l = theme() === 'light', acc = document.documentElement.getAttribute('data-accent') || 'amber';
    return { light: l, bg: l ? '#f3efe5' : '#101015', bg2: l ? '#e3ddcc' : '#08080b', grid: l ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.075)', text: l ? '#1a1917' : '#f5f2ec',
      amber: cssv('--amber', '#e0a14c'), amber2: cssv('--amber2', '#f2c07a'), ink: cssv('--amber-ink', '#1d1306'), food: acc === 'rose' ? '#ffd35a' : '#ff4d6d', dim: l ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.5)' };
  }
  function veil(ctx, w, h, label, P, fs) {
    var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.light ? 'rgba(243,239,229,.72)' : 'rgba(8,8,12,.62)'); g.addColorStop(1, P.light ? 'rgba(227,221,204,.82)' : 'rgba(8,8,12,.78)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.font = '700 ' + fs + 'px -apple-system,system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; var tw = ctx.measureText(label).width + fs * 1.6, ph = fs * 2.1;
    rr(ctx, w / 2 - tw / 2, h / 2 - ph / 2, tw, ph, ph / 2); ctx.fillStyle = P.amber; ctx.shadowColor = hexA(P.amber, .7); ctx.shadowBlur = fs; ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = P.ink; ctx.fillText(label, w / 2, h / 2 + 1); ctx.textBaseline = 'alphabetic';
  }
  function cfg() { var s = S().settings ? S().settings() : null, d = { snake: { speed: 1 }, tetris: { startLevel: 1, maxLevel: 15, linesPerLevel: 10 }, sudoku: { easy: 40, medium: 32, hard: 26, expert: 22 }, wordoku: { easy: 44, medium: 36, hard: 30, expert: 25 }, solitaire: { draw: 1 } }; return (s && s.solo) ? Object.assign(d, s.solo) : d; }
  function fmt(v, g) { return (g === 'sudoku' || g === 'wordoku' || g === 'murdoku' || g === 'solitaire') ? MAT.boardGames.fmtTime(v) : String(v); }
  var HIGH = { snake: true, tetris: true, sudoku: false, wordoku: false, murdoku: false, solitaire: false };

  /* ---------- score, ranglijst ---------- */
  function saveBest(g, mode, score) {
    var key = MAT.boardGames.bestKey(g), b = MAT.boardGames.localBest(g), old = b[mode], better = old == null || (HIGH[g] ? score > old : score < old);
    if (better) { b[mode] = score; try { localStorage.setItem(key, JSON.stringify(b)); } catch (e) {} }
    return { better: better, best: better ? score : old };
  }
  async function submitScore(g, mode, score, extra) { if (S().mode !== 'server' || !S().scores) return; try { await S().scores.submit(g, mode, score, extra); } catch (e) { /* offline: lokaal bewaard */ } }
  function over(g, mode, score, extra, win, title) {
    var r = saveBest(g, mode, score); submitScore(g, mode, score, extra);
    var sub = (r.better ? t('solo.newBest') : t('solo.best', { v: fmt(r.best, g) }));
    MAT.ui.sheet('<div class="over"><div class="over-mark ' + (win ? 'is-win' : r.better ? 'is-win' : 'is-draw') + '">' + MAT.icon('crown') + '</div><h2 class="sheet-title center">' + esc(title || t('solo.over')) + '</h2><p class="solo-final center">' + esc(fmt(score, g)) + '</p><p class="sheet-text center">' + esc(sub) + (extra ? ' · ' + esc(extra) : '') + '</p>' +
      '<div class="btn-stack"><button type="button" class="btn btn-primary" data-act="solo.again">' + t('solo.again') + '</button><button type="button" class="btn btn-ghost" data-act="solo.scores">' + t('solo.ranking') + '</button><a class="btn btn-ghost" href="#/play" data-act="ui.closeSheet">' + t('common.back') + '</a></div></div>');
  }
  MAT.act['solo.scores'] = async function () {
    var g = gid; if (!g) return; MAT.ui.closeSheet(true); await MAT.util.sleep(260);
    var sh = MAT.ui.sheet('<h2 class="sheet-title">' + esc(t('solo.ranking')) + ' · ' + esc(t('game.name.' + g)) + '</h2><div class="rank-list" id="rank-list"><p class="sheet-text">' + t('solo.loading') + '</p></div><button type="button" class="btn btn-ghost btn-block mt" data-act="ui.closeSheet">' + t('common.close') + '</button>'), box = sh.querySelector('#rank-list');
    var rows = [];
    if (S().mode === 'server' && S().scores) { try { rows = (await S().scores.top(g)).rows; } catch (e) { rows = null; } }
    else { var b = MAT.boardGames.localBest(g), me = S().me(); rows = Object.keys(b).map(function (m) { return { name: me ? me.name : '', mode: m, score: b[m] }; }); }
    if (rows === null) { box.innerHTML = '<p class="sheet-text">' + t('err.network') + '</p>'; return; }
    { var me2 = S().me(); if (me2) rows = rows.filter(function (r) { return r.user ? r.user === me2.id : r.name === me2.name; }); }   /* 0.9.9: een familie-app, geen competitie: alleen jouw eigen records */
    if (!rows.length) { box.innerHTML = '<p class="sheet-text">' + t('solo.noScores') + '</p>'; return; }
    var by = {}; rows.forEach(function (r) { (by[r.mode] = by[r.mode] || []).push(r); });
    box.innerHTML = Object.keys(by).map(function (m) { return '<h3 class="rank-mode">' + esc(modeLabel(g, m)) + '</h3><ol class="rank">' + by[m].slice(0, 5).map(function (r) { return '<li><span class="rank-n">' + esc(r.name) + '</span><b>' + esc(fmt(r.score, g)) + '</b></li>'; }).join('') + '</ol>'; }).join('');
  };
  function modeLabel(g, m) { var k = 'solo.mode.' + g + '.' + m, v = t(k); return v === k ? m : v; }

  /* ---------- scherm ---------- */
  function html(r) {
    var g = r.id, name = t('game.name.' + g);
    if (!games[g]) return '<header class="topbar"><a class="icon-btn" href="#/play">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(name) + '</h1><span class="icon-btn-sp"></span></header><div class="empty"><p>' + t('err.generic') + '</p></div>';
    if (S().gameOn && !S().gameOn(g)) return '<header class="topbar"><a class="icon-btn" href="#/play">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(name) + '</h1><span class="icon-btn-sp"></span></header><div class="empty"><p>' + t('err.game_disabled') + '</p></div>';
    return '<header class="topbar"><a class="icon-btn" href="#/play" aria-label="' + t('common.back') + '">' + MAT.icon('back') + '</a><h1 class="tb-title">' + esc(name) + '</h1><span class="tb-right"><button type="button" class="icon-btn" data-act="solo.scores" aria-label="' + t('solo.ranking') + '">' + MAT.icon('crown') + '</button></span></header>' +
      '<div class="solo-wrap solo-' + g + '"><div class="solo-hud" id="solo-hud"></div><div class="solo-area" id="solo-area"></div><div class="solo-controls" id="solo-controls"></div></div>';
  }
  function mount(rt, r) { root = rt; gid = r.id; if (!games[gid] || (S().gameOn && !S().gameOn(gid))) return; showModes(); offerResume(); if (MAT._autoResume === gid) { var ag = gid; MAT._autoResume = null; MAT.saves.get(ag).then(function (sv) { if (sv && gid === ag) start(sv.mode, sv.data); }); } }
  function leave() { if (cur && cur.destroy) cur.destroy(); cur = null; gid = null; root = null; }
  function showModes() {
    if (cur && cur.destroy) cur.destroy(); cur = null; var g = games[gid], area = root.querySelector('#solo-area');
    root.querySelector('#solo-hud').innerHTML = ''; root.querySelector('#solo-controls').innerHTML = '';
    var b = MAT.boardGames.localBest(gid);
    area.innerHTML = '<div class="solo-start"><div id="solo-resume"></div><div class="solo-start-ic">' + MAT.boardGames.icon(gid, 'solo-big') + '</div><p class="solo-how">' + esc(t('solo.how.' + gid)) + '</p><h2 class="h-section">' + esc(t(g.modesTitle || 'solo.choose')) + '</h2><div class="solo-modes">' +
      g.modes().map(function (m) { return '<button type="button" class="solo-mode" data-act="solo.start" data-m="' + esc(m.id) + '"><span class="solo-mode-n">' + esc(m.label) + '</span><span class="solo-mode-s">' + esc(m.sub || '') + '</span>' + (b[m.id] != null ? '<span class="solo-mode-b">' + esc(t('solo.best', { v: fmt(b[m.id], gid) })) + '</span>' : '') + '</button>'; }).join('') + '</div></div>';
  }
  function ago(ts) { var m = Math.round((Date.now() - ts) / 60000); if (m < 2) return t('solo.justNow'); if (m < 60) return t('adm.minAgo', { n: m }); if (m < 1440) return t('adm.hrAgo', { n: Math.round(m / 60) }); return t('adm.dayAgo', { n: Math.round(m / 1440) }); }
  /* bewaard spel? Dan staat er bovenaan een grote "Verder spelen"-kaart */
  function offerResume() {
    var g0 = gid; if (!root || !MAT.saves) return;
    MAT.saves.get(g0).then(function (sv) {
      var box = root && gid === g0 ? root.querySelector('#solo-resume') : null; if (!box || !sv) return;
      box.innerHTML = '<button type="button" class="solo-resume" data-act="solo.resume"><span class="rs-ic">' + MAT.icon('chevron') + '</span><span class="rs-t"><b>' + esc(t('solo.resume')) + '</b><small>' + esc(sv.sum || '') + ' · ' + esc(ago(sv.ts)) + '</small></span></button><button type="button" class="solo-discard" data-act="solo.discard">' + esc(t('solo.discard')) + '</button>';
    });
  }
  MAT.act['solo.resume'] = function () { var g0 = gid; MAT.saves.get(g0).then(function (sv) { if (sv && gid === g0) start(sv.mode, sv.data); }); };
  MAT.act['solo.discard'] = async function () {
    if (!(await MAT.ui.confirmDlg({ title: t('solo.discard'), text: t('solo.discardQ'), ok: t('solo.discard'), danger: true }))) return;
    await MAT.saves.del(gid); var b = root && root.querySelector('#solo-resume'); if (b) b.innerHTML = '';
  };
  MAT.act['solo.start'] = function (el) { start(el.getAttribute('data-m')); };
  MAT.act['solo.again'] = function () { MAT.ui.closeSheet(true); if (gid) { if (cur && cur.mode) start(cur.mode); else showModes(); } };
  MAT.act['solo.menu'] = function () { MAT.ui.closeSheet(true); showModes(); offerResume(); };
  function start(mode, resume) {
    if (!games[gid]) return; if (cur && cur.destroy) cur.destroy(); var myG = gid;
    if (MAT.last) MAT.last.set({ type: 'solo', game: myG, mode: mode });
    if (!resume && MAT.saves) MAT.saves.del(myG);
    var area = root.querySelector('#solo-area'); area.innerHTML = ''; area.className = 'solo-area solo-area-' + gid;
    cur = games[gid].create({ area: area, hud: root.querySelector('#solo-hud'), controls: root.querySelector('#solo-controls'), mode: mode, resume: resume || null, save: function (data, sum) { if (MAT.saves) MAT.saves.put(myG, mode, data, sum); }, cfg: cfg()[gid] || {}, pal: pal, over: function (score, extra, win, title) { if (MAT.saves) MAT.saves.del(myG); over(gid, mode, score, extra, win, title); } });
    cur.mode = mode;
  }
  function hudHtml(items) { return items.map(function (x) { return '<div class="hud-i"><span>' + esc(x[0]) + '</span><b data-hud="' + x[1] + '">' + esc(x[2]) + '</b></div>'; }).join(''); }
  function setHud(hud, k, v) { var e = hud.querySelector('[data-hud="' + k + '"]'); if (e) e.textContent = v; }
  function dpr() { return Math.min(window.devicePixelRatio || 1, 2.5); }
  function fitCanvas(cv, wcss, hcss) { var r = dpr(); cv.style.width = wcss + 'px'; cv.style.height = hcss + 'px'; cv.width = Math.round(wcss * r); cv.height = Math.round(hcss * r); var c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); return c; }
  function keyHandler(fn) { var h = function (e) { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (fn(e)) e.preventDefault(); }; document.addEventListener('keydown', h); return function () { document.removeEventListener('keydown', h); }; }
  function swipe(el, fn, tap) {
    var s = null; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (e) { s = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: Date.now(), moved: false }; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener('pointermove', function (e) { if (!s) return; var dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.hypot(dx, dy) > 24) { s.moved = true; fn(dx, dy, s); s.x = e.clientX; s.y = e.clientY; } });
    el.addEventListener('pointerup', function (e) { if (!s) return; var q = s; s = null; if (!q.moved && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 12 && tap) tap(e); else if (q.moved && fn.end) fn.end(e.clientX - q.x0, e.clientY - q.y0, Date.now() - q.t); });
    el.addEventListener('pointercancel', function () { s = null; });
  }

  /* =============== SNAKE =============== */
  games.snake = {
    modes: function () { return [{ id: 'slow', label: t('solo.mode.snake.slow'), sub: t('solo.snake.slowSub') }, { id: 'normal', label: t('solo.mode.snake.normal'), sub: t('solo.snake.normalSub') }, { id: 'fast', label: t('solo.mode.snake.fast'), sub: t('solo.snake.fastSub') }]; },
    create: function (o) {
      var N = 16, base = { slow: 190, normal: 130, fast: 85 }[o.mode] || 130, boost = 1 + ((o.cfg.speed || 1) - 1) * 0.35, rnd = Math.random, st = L().Snake.init(N, N, rnd), timer = 0, paused = false, started = false, dead = false, cv = document.createElement('canvas'), ctx, size, cell;
      if (o.resume && o.resume.st) { st = o.resume.st; started = true; paused = true; }
      function saveNow() { if (dead || !started || st.over) return; o.save({ st: st }, t('solo.sum.snake', { n: st.score })); }
      o.area.appendChild(cv); o.hud.innerHTML = hudHtml([[t('solo.score'), 'score', String(st.score)]]);
      o.controls.innerHTML = '<div class="dpad"><button type="button" data-d="up" aria-label="' + t('solo.up') + '">' + MAT.icon('back', 'rot90') + '</button><button type="button" data-d="left" aria-label="' + t('solo.left') + '">' + MAT.icon('back') + '</button><button type="button" class="dp-mid" data-act="snake.pause" aria-label="' + t('solo.pause') + '">' + MAT.icon('more') + '</button><button type="button" data-d="right" aria-label="' + t('solo.right') + '">' + MAT.icon('chevron') + '</button><button type="button" data-d="down" aria-label="' + t('solo.down') + '">' + MAT.icon('back', 'rot270') + '</button></div>';
      function layout() { var w = Math.max(220, Math.min(o.area.clientWidth || 320, 560, Math.floor(window.innerHeight * 0.6))); size = Math.floor(w / N) * N; cell = size / N; ctx = fitCanvas(cv, size, size); draw(); }
      function draw() {
        var P = o.pal(), g = ctx.createLinearGradient(0, 0, 0, size), x, y; g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2); ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = P.grid; for (x = 0; x < N; x++) for (y = 0; y < N; y++) { ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, Math.max(1, cell * .055), 0, 6.3); ctx.fill(); }
        if (st.food) { var fx = st.food.x * cell + cell / 2, fy = st.food.y * cell + cell / 2, rg = ctx.createRadialGradient(fx, fy, 0, fx, fy, cell * .62); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.28, P.food); rg.addColorStop(1, hexA(P.food, 0)); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(fx, fy, cell * .62, 0, 6.3); ctx.fill(); }
        var n = st.snake.length, i;
        for (i = n - 1; i >= 0; i--) {
          var p = st.snake[i], tail = n > 1 ? i / (n - 1) : 0, pad = i === 0 ? cell * .06 : cell * .1, col = i === 0 ? P.amber2 : hexA(P.amber, 1 - tail * .5);
          ctx.save(); ctx.shadowColor = hexA(P.amber, i === 0 ? .9 : .55); ctx.shadowBlur = cell * (i === 0 ? .75 : .45); ctx.fillStyle = col; rr(ctx, p.x * cell + pad, p.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * .34); ctx.fill(); ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,' + (i === 0 ? .32 : .14) + ')'; rr(ctx, p.x * cell + pad + cell * .08, p.y * cell + pad + cell * .06, cell - pad * 2 - cell * .16, (cell - pad * 2) * .3, cell * .14); ctx.fill();
        }
        var h = st.snake[0], dv = L().Snake.DV[st.dir], px = -dv[1], py = dv[0]; ctx.fillStyle = '#0c0c10'; [-1, 1].forEach(function (sg) { ctx.beginPath(); ctx.arc(h.x * cell + cell / 2 + dv[0] * cell * .14 + px * sg * cell * .19, h.y * cell + cell / 2 + dv[1] * cell * .14 + py * sg * cell * .19, cell * .08, 0, 6.3); ctx.fill(); });
        if (!started || paused) veil(ctx, size, size, started ? t('solo.tapContinue') : t('solo.tapStart'), P, Math.round(cell * .8));
      }
      function tick() { if (dead || paused) return; L().Snake.step(st, rnd); setHud(o.hud, 'score', String(st.score)); draw(); if (st.over) { dead = true; setTimeout(function () { o.over(st.score, '', st.won, st.won ? t('solo.snake.full') : t('solo.over')); }, 350); return; } timer = setTimeout(tick, Math.max(55, (base / boost) * Math.pow(0.985, st.score))); }
      function go(d) { if (dead) return; L().Snake.turn(st, d); if (!started) { started = true; draw(); timer = setTimeout(tick, 250); } else if (paused) pause(false); }
      function pause(v) { if (dead || !started) return; paused = v === undefined ? !paused : v; clearTimeout(timer); if (!paused) timer = setTimeout(tick, 200); else saveNow(); draw(); }
      o.controls.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-d')) go(b.getAttribute('data-d')); else pause(); });
      swipe(cv, function (dx, dy) { go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }, function () { if (!started) go(st.dir); else pause(); });
      var offKey = keyHandler(function (e) { var m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key]; if (m) { go(m); return true; } if (e.key === 'p' || e.key === ' ') { if (!started) go(st.dir); else pause(); return true; } return false; });
      var vis = function () { if (document.visibilityState === 'hidden') pause(true); }; document.addEventListener('visibilitychange', vis);
      var ro = new ResizeObserver(layout); ro.observe(o.area); layout();
      MAT.act['snake.pause'] = function () { if (!started) go(st.dir); else pause(); };
      return { destroy: function () { saveNow(); dead = true; clearTimeout(timer); offKey(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }, state: function () { return st; }, press: go };
    }
  };

  /* =============== TETRIS =============== */
  var COLORS = ['#37e2ff', '#ffd23f', '#b26bff', '#3dff9a', '#ff4d6d', '#5b86ff', '#ff9a3d'];
  games.tetris = {
    modes: function () { var mx = (cfg().tetris || {}).maxLevel || 15, out = []; [1, 4, 8].forEach(function (l) { if (l <= mx) out.push({ id: 'l' + l, label: t('solo.tetris.level', { n: l }), sub: l === 1 ? t('solo.tetris.l1') : t('solo.tetris.lN') }); }); return out; },
    create: function (o) {
      var T = L().Tetris, rnd = Math.random, startL = parseInt(String(o.mode).replace('l', ''), 10) || 1, st = T.init(rnd, { startLevel: Math.max(startL, o.cfg.startLevel || 1), maxLevel: o.cfg.maxLevel || 15, linesPerLevel: o.cfg.linesPerLevel || 10 }),
        cv = document.createElement('canvas'), nx = document.createElement('canvas'), ctx, nctx, cell, paused = false, started = false, dead = false, last = 0, acc = 0, raf = 0, flash = 0;
      if (o.resume && o.resume.st) { st = o.resume.st; started = true; paused = true; }
      function saveNow() { if (dead || !started || st.over) return; o.save({ st: st }, t('solo.sum.tetris', { l: st.level, s: st.score })); }
      o.area.appendChild(cv); o.hud.innerHTML = '<div class="hud-i"><span>' + esc(t('solo.score')) + '</span><b data-hud="score">0</b></div><div class="hud-i"><span>' + esc(t('solo.level')) + '</span><b data-hud="level">' + st.level + '</b></div><div class="hud-i"><span>' + esc(t('solo.lines')) + '</span><b data-hud="lines">0</b></div><div class="hud-next"><span>' + esc(t('solo.next')) + '</span></div>';
      o.hud.querySelector('.hud-next').appendChild(nx);
      o.controls.innerHTML = '<div class="tcontrols"><button type="button" data-k="left" aria-label="' + t('solo.left') + '">' + MAT.icon('back') + '</button><button type="button" data-k="rot" aria-label="' + t('solo.rotate') + '">' + MAT.icon('refresh') + '</button><button type="button" data-k="right" aria-label="' + t('solo.right') + '">' + MAT.icon('chevron') + '</button><button type="button" data-k="down" aria-label="' + t('solo.down') + '">' + MAT.icon('back', 'rot270') + '</button><button type="button" data-k="drop" aria-label="' + t('solo.drop') + '">' + MAT.icon('back', 'rot270 dbl') + '</button><button type="button" data-k="pause" aria-label="' + t('solo.pause') + '">' + MAT.icon('more') + '</button></div>';
      function layout() { var hmax = Math.max(260, Math.min(window.innerHeight * 0.62, 680)), wmax = Math.min(o.area.clientWidth || 300, 360); cell = Math.floor(Math.min(wmax / 10, hmax / 20)); ctx = fitCanvas(cv, cell * 10, cell * 20); var ns = Math.max(48, Math.round(cell * 3.6)); nctx = fitCanvas(nx, ns, ns); draw(); }
      function box(c, x, y, s, col, a, glow) {
        c.save(); c.globalAlpha = a == null ? 1 : a; if (glow) { c.shadowColor = hexA(col, .85); c.shadowBlur = s * .7; }
        var g = c.createLinearGradient(x, y, x, y + s); g.addColorStop(0, mixW(col, .42)); g.addColorStop(.5, col); g.addColorStop(1, hexA(col, .78)); c.fillStyle = g; rr(c, x + 1, y + 1, s - 2, s - 2, s * .24); c.fill(); c.shadowBlur = 0;
        c.fillStyle = 'rgba(255,255,255,.38)'; rr(c, x + 1 + s * .12, y + 1 + s * .09, s - 2 - s * .24, s * .15, s * .075); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; rr(c, x + 1.5, y + 1.5, s - 3, s - 3, s * .22); c.stroke(); c.restore();
      }
      function ghost(c, x, y, s, col) { c.save(); c.fillStyle = hexA(col, .1); rr(c, x + 1.5, y + 1.5, s - 3, s - 3, s * .22); c.fill(); c.strokeStyle = hexA(col, .6); c.lineWidth = 1.5; c.stroke(); c.restore(); }
      function draw() {
        var P = o.pal(), W = cell * 10, Hh = cell * 20, g = ctx.createLinearGradient(0, 0, 0, Hh), i, j, x, y; g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
        ctx.strokeStyle = P.grid; ctx.lineWidth = 1; ctx.beginPath(); for (i = 1; i < 10; i++) { ctx.moveTo(i * cell + .5, 0); ctx.lineTo(i * cell + .5, Hh); } for (j = 1; j < 20; j++) { ctx.moveTo(0, j * cell + .5); ctx.lineTo(W, j * cell + .5); } ctx.stroke();
        for (y = 0; y < 20; y++) for (x = 0; x < 10; x++) if (st.board[y][x]) box(ctx, x * cell, y * cell, cell, COLORS[st.board[y][x] - 1]);
        if (!st.over && st.cur) { var col = COLORS[T.TYPES.indexOf(st.cur.t)], gy = T.ghostY(st); T.cells({ t: st.cur.t, r: st.cur.r, x: st.cur.x, y: gy }).forEach(function (c) { if (c[1] >= 0) ghost(ctx, c[0] * cell, c[1] * cell, cell, col); }); T.cells(st.cur).forEach(function (c) { if (c[1] >= 0) box(ctx, c[0] * cell, c[1] * cell, cell, col, 1, true); }); }
        nctx.clearRect(0, 0, nx.width, nx.height); var ns = nx.width / (window.devicePixelRatio > 2.5 ? 2.5 : (window.devicePixelRatio || 1)), pc = T.cells({ t: st.next, r: 0, x: 0, y: 0 }), sz = ns / 4.2; pc.forEach(function (c) { box(nctx, c[0] * sz + sz * .1, c[1] * sz + (st.next === 'I' ? 0 : sz * .6), sz, COLORS[T.TYPES.indexOf(st.next)], 1, false); });
        if (!started || paused) veil(ctx, W, Hh, started ? t('solo.tapContinue') : t('solo.tapStart'), P, Math.round(cell * .72));
      }
      function hud() { setHud(o.hud, 'score', String(st.score)); setHud(o.hud, 'level', String(st.level)); setHud(o.hud, 'lines', String(st.lines)); }
      function after(res) { hud(); draw(); if (st.over && !dead) { dead = true; cancelAnimationFrame(raf); setTimeout(function () { o.over(st.score, t('solo.reached', { n: st.level, l: st.lines }), false); }, 450); } }
      function frame(ts) { if (dead) return; raf = requestAnimationFrame(frame); if (!started || paused) { last = ts; return; } acc += ts - last; last = ts; var g = T.gravityMs(st.level); if (acc >= g) { acc = 0; after(T.down(st, rnd, false)); } }
      function begin() { if (started) return; started = true; last = performance.now(); acc = 0; draw(); }
      function act(k) {
        if (dead) return; if (!started) { begin(); if (k === 'pause') return; }
        if (k === 'pause') { paused = !paused; draw(); if (paused) saveNow(); return; } if (paused) { paused = false; last = performance.now(); }
        if (k === 'left') T.shift(st, -1); else if (k === 'right') T.shift(st, 1); else if (k === 'rot') T.rotate(st, 1); else if (k === 'down') { acc = 0; T.down(st, rnd, true); } else if (k === 'drop') { after(T.hardDrop(st, rnd)); return; }
        after();
      }
      o.controls.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) act(b.getAttribute('data-k')); });
      var acx = 0, acy = 0; swipe(cv, function (dx, dy, s) { acx += dx; acy += dy; var step = cell * 0.9; while (Math.abs(acx) >= step && Math.abs(acx) > Math.abs(acy)) { act(acx > 0 ? 'right' : 'left'); acx += acx > 0 ? -step : step; } while (acy >= step && Math.abs(acy) > Math.abs(acx)) { act('down'); acy -= step; } }, function () { act(started ? (paused ? 'pause' : 'rot') : 'pause'); });
      cv.addEventListener('pointerup', function (e) { acx = 0; acy = 0; });
      var offKey = keyHandler(function (e) { var m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rot', x: 'rot', z: 'rot', ' ': 'drop', p: 'pause' }[e.key]; if (m) { act(m); return true; } return false; });
      var vis = function () { if (document.visibilityState === 'hidden' && started && !paused && !dead) { paused = true; draw(); saveNow(); } }; document.addEventListener('visibilitychange', vis);
      var ro = new ResizeObserver(layout); ro.observe(o.area); layout(); raf = requestAnimationFrame(frame);
      if (o.resume) hud();
      return { destroy: function () { saveNow(); dead = true; cancelAnimationFrame(raf); offKey(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); }, state: function () { return st; }, act: act };
    }
  };
  MAT.solo.games = games; MAT.solo.ui = { current: function () { return cur; }, html: html, mount: mount, leave: leave, helpers: { over: over, hudHtml: hudHtml, setHud: setHud, esc: esc, dpr: dpr, keyHandler: keyHandler, modeLabel: modeLabel, fmt: fmt } };
  MAT.solo.register = function (id, g) { games[id] = g; };
})();
