/* MAT.board2d – platte 2D-weergave van het schaakbord (SVG), van bovenaf gezien.
   Zelfde functies als MAT.board3d (set, setOrientation, animateMove, onTap, ...), zodat pages.js beide kan gebruiken.
   Alle stukken zijn eigen tekeningen (vlak, afgerond, met een zachte schaduw). Geen WebGL nodig: ook de lichtste weergave.
   Bij een slag is er een korte, simpele animatie; de 3D-vechtscène hoort bij het 3D-bord (noCine = true). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var FILES = 'abcdefgh', NS = 'http://www.w3.org/2000/svg';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- de stukken: tekeningen in een vak van 100 × 100 (grondlijn op y = 90) ---------- */
  var BASE_W = 'M24 90 Q24 81 33 79 L67 79 Q76 81 76 90 Z';
  var ART = {
    /* pion: klein en rond, korte steel met kraag */
    p: '<path class="b" d="M27 90 Q27 82 36 80 L64 80 Q73 82 73 90 Z"/>' +
       '<path class="b" d="M37 80 Q40 66 43 55 L57 55 Q60 66 63 80 Z"/>' +
       '<rect class="b" x="35" y="49" width="30" height="8" rx="4"/>' +
       '<circle class="b" cx="50" cy="35" r="14"/>',
    /* toren: stevige romp met een kantelen-kroon */
    r: '<path class="b" d="' + BASE_W + '"/>' +
       '<path class="b" d="M34 79 L37.5 44 L62.5 44 L66 79 Z"/>' +
       '<path class="b" d="M30 44 L30 18 L41 18 L41 27 L45.5 27 L45.5 18 L54.5 18 L54.5 27 L59 27 L59 18 L70 18 L70 44 Z"/>' +
       '<line class="d" x1="31" y1="44" x2="69" y2="44"/>',
    /* paard: paardenhoofd met manen, oog en neus */
    n: '<path class="b" d="' + BASE_W + '"/>' +
       '<path class="b" d="M33 79 Q33 62 40 52 Q31 49 27 41 Q25 36 28 32 L38 20 L37 9 L46 16 Q58 12 67 22 Q76 33 73 52 Q71 66 71 79 Z"/>' +
       '<path class="d" d="M60 22 Q66 34 62 52" fill="none"/>' +
       '<circle class="e" cx="47" cy="29" r="3.2"/><circle class="e" cx="30.5" cy="37" r="1.7"/>',
    /* loper: slanke mijter met een schuine spleet en een knopje */
    b: '<path class="b" d="' + BASE_W + '"/>' +
       '<path class="b" d="M38 79 Q40 66 44 56 L56 56 Q60 66 62 79 Z"/>' +
       '<rect class="b" x="36" y="51" width="28" height="7" rx="3.5"/>' +
       '<path class="b" d="M50 15 Q69 30 62.5 45 Q59 52 50 52 Q41 52 37.5 45 Q31 30 50 15 Z"/>' +
       '<circle class="b" cx="50" cy="12" r="4.6"/>' +
       '<line class="d" x1="45.5" y1="39" x2="56" y2="27"/>',
    /* dame: kroon met vijf punten en kralen */
    q: '<path class="b" d="M22 90 Q22 81 32 79 L68 79 Q78 81 78 90 Z"/>' +
       '<path class="b" d="M35 79 Q39 62 34 42 L66 42 Q61 62 65 79 Z"/>' +
       '<path class="b" d="M30 44 L22 20 L37 33 L43 14 L50 32 L57 14 L63 33 L78 20 L70 44 Z"/>' +
       '<circle class="b" cx="22" cy="17" r="4.4"/><circle class="b" cx="43" cy="11" r="4.4"/><circle class="b" cx="57" cy="11" r="4.4"/><circle class="b" cx="78" cy="17" r="4.4"/>' +
       '<line class="d" x1="31" y1="49" x2="69" y2="49"/>',
    /* koning: brede kroon met een kruis erboven */
    k: '<path class="b" d="M22 90 Q22 81 32 79 L68 79 Q78 81 78 90 Z"/>' +
       '<path class="b" d="M35 79 Q39 62 33 44 L67 44 Q61 62 65 79 Z"/>' +
       '<path class="b" d="M29 46 Q27 30 50 28 Q73 30 71 46 Z"/>' +
       '<rect class="b" x="46.5" y="6" width="7" height="25" rx="2.5"/><rect class="b" x="38.5" y="13" width="23" height="7" rx="2.5"/>' +
       '<line class="d" x1="32" y1="52" x2="68" y2="52"/>'
  };
  var CSS_ID = 'mat-b2d-style';

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function sqIdx(sq) { return { f: FILES.indexOf(sq[0]), r: 8 - parseInt(sq[1], 10) }; }   /* f: 0..7 (a..h), r: 0..7 (8..1) */
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function Board(container, opt) {
    opt = opt || {};
    this.el = container; this.onTap = opt.onTap || function () {};
    this.noCine = true; this.is2d = true; this.failed = false;
    this.orientation = 'w'; this.design = 'obsidian';
    this.state = { pieces: [], targets: [], selected: null, last: null, check: null, hint: null };
    this.items = []; this.fx = []; this.anim = null; this._victimAnim = null; this._duel = null; this._cine = null; this._timers = []; this._destroyed = false; this.skipAnimation = null;
    var self = this;
    var svg = this.svg = el('svg', { 'class': 'b2d', viewBox: '0 0 80 80', role: 'grid', 'aria-label': 'Schaakbord' });
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    this.gSq = el('g', null, svg); this.gHi = el('g', null, svg); this.gCoord = el('g', { 'class': 'co' }, svg); this.gPcs = el('g', null, svg); this.gTg = el('g', { 'class': 'tg' }, svg); this.gFx = el('g', null, svg);
    var h = el('rect', { 'class': 'hit', x: 0, y: 0, width: 80, height: 80, fill: 'transparent' }, svg);
    container.appendChild(svg);
    svg.addEventListener('click', function (e) { var r = svg.getBoundingClientRect(), s = Math.min(r.width, r.height); if (!s) return; var ox = r.left + (r.width - s) / 2, oy = r.top + (r.height - s) / 2, fx = Math.floor((e.clientX - ox) / s * 8), fy = Math.floor((e.clientY - oy) / s * 8); var sq = self._sqAt(fx, fy); if (sq) self.onTap(sq); });
    this._buildSquares(); this._buildCoords();
  }
  /* kolom/rij op het scherm -> veld (rekening houdend met omdraaien voor zwart) */
  Board.prototype._sqAt = function (fx, fy) {
    if (fx < 0 || fx > 7 || fy < 0 || fy > 7) return null;
    var white = this.orientation === 'w', f = white ? fx : 7 - fx, r = white ? fy : 7 - fy;
    return FILES[f] + (8 - r);
  };
  Board.prototype._xy = function (sq) { var p = sqIdx(sq), white = this.orientation === 'w'; return { x: (white ? p.f : 7 - p.f) * 10, y: (white ? p.r : 7 - p.r) * 10 }; };
  Board.prototype._buildSquares = function () {
    var g = this.gSq; g.innerHTML = '';
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) el('rect', { x: f * 10, y: r * 10, width: 10, height: 10, 'class': (r + f) % 2 === 0 ? 'sl' : 'sd' }, g);
  };
  Board.prototype._buildCoords = function () {
    var g = this.gCoord; g.innerHTML = ''; var white = this.orientation === 'w';
    for (var i = 0; i < 8; i++) {
      var fl = white ? i : 7 - i, rk = white ? 8 - i : i + 1;
      var tf = el('text', { x: i * 10 + 9.2, y: 79, 'text-anchor': 'end', 'class': 'cf' }, g); tf.textContent = FILES[fl];
      var tr = el('text', { x: 0.9, y: i * 10 + 3.3, 'class': 'cr' }, g); tr.textContent = String(rk);
    }
  };
  Board.prototype.setDesign = function (d) { this.design = d || 'obsidian'; };
  Board.prototype.resetCamera = function () {};
  Board.prototype.resize = function () {};
  Board.prototype.draw = function () {};
  Board.prototype.setOrientation = function (o) { if (o !== this.orientation) { this.orientation = o; this._buildCoords(); this.set(this.state); } };
  Board.prototype._piece = function (p) {
    var g = el('g', { 'class': 'pc pc-' + p.color, 'data-sq': p.sq, 'data-t': p.type });
    el('ellipse', { 'class': 'sh', cx: 50, cy: 90, rx: 29, ry: 5.2 }, g);
    var inner = el('g', { 'class': 'art' }, g); inner.innerHTML = ART[p.type] || ''; return g;
  };
  Board.prototype._place = function (it) {
    var xy = this._xy(it.sq), x = it.x != null ? it.x : xy.x, y = it.y != null ? it.y : xy.y, s = (it.s == null ? 1 : it.s) * 0.112;
    it.g.setAttribute('transform', 'translate(' + (x + 5 - 50 * s).toFixed(2) + ',' + (y + 5 - 50 * s).toFixed(2) + ') scale(' + s.toFixed(4) + ')');
    it.g.style.opacity = it.o == null ? 1 : it.o;
  };
  /* state: {pieces:[{sq,type,color}], targets:[{sq,capture}], selected, last:{from,to}, check, hint:{from,to}} */
  Board.prototype.set = function (state) {
    this.state = state; var self = this, st = state;
    this.gPcs.innerHTML = ''; this.items = (st.pieces || []).map(function (p) { var it = { sq: p.sq, type: p.type, color: p.color, g: self._piece(p), x: null, y: null, s: 1, o: 1, hidden: false }; self.gPcs.appendChild(it.g); self._place(it); return it; });
    var hi = this.gHi; hi.innerHTML = '';
    function sqRect(sq, cls) { var p = self._xy(sq); el('rect', { x: p.x, y: p.y, width: 10, height: 10, 'class': cls }, hi); }
    if (st.last) { sqRect(st.last.from, 'hl-last'); sqRect(st.last.to, 'hl-last'); }
    if (st.hint) { sqRect(st.hint.from, 'hl-hint'); sqRect(st.hint.to, 'hl-hint'); var h = this._xy(st.hint.to); el('circle', { cx: h.x + 5, cy: h.y + 5, r: 4.4, 'class': 'hl-hint-ring' }, hi); }
    if (st.selected) sqRect(st.selected, 'hl-sel');
    if (st.check) { var c = this._xy(st.check); el('circle', { cx: c.x + 5, cy: c.y + 5, r: 6.4, 'class': 'hl-check' }, hi); }
    var tg = this.gTg; tg.innerHTML = '';
    (st.targets || []).forEach(function (t) {
      var p = self._xy(t.sq);
      if (t.capture) el('circle', { cx: p.x + 5, cy: p.y + 5, r: 4.5, 'class': 'tg-cap' }, tg); else el('circle', { cx: p.x + 5, cy: p.y + 5, r: 1.7, 'class': 'tg-dot' }, tg);
    });
  };
  Board.prototype.squareToClient = function (sq) { var r = this.svg.getBoundingClientRect(), s = Math.min(r.width, r.height), p = this._xy(sq); return { x: r.left + (r.width - s) / 2 + (p.x + 5) / 80 * s, y: r.top + (r.height - s) / 2 + (p.y + 5) / 80 * s }; };
  Board.prototype.pick = function (cx, cy) { var r = this.svg.getBoundingClientRect(), s = Math.min(r.width, r.height); if (!s) return null; return this._sqAt(Math.floor((cx - (r.left + (r.width - s) / 2)) / s * 8), Math.floor((cy - (r.top + (r.height - s) / 2)) / s * 8)); };

  /* ---------- animatie: schuiven; bij een slag krimpt en vervaagt het geslagen stuk met een paar vonken ---------- */
  Board.prototype.animateMove = function (mv, next, seed, speed) {
    var self = this; speed = speed || 1;
    return new Promise(function (resolve) {
      if (self._destroyed) return resolve();
      var finished = false, raf = 0;
      function done() { if (finished) return; finished = true; if (raf) cancelAnimationFrame(raf); self.skipAnimation = null; self.anim = null; self.fx = []; self.gFx.innerHTML = ''; if (!self._destroyed) self.set(next); resolve(); }
      var mover = self.items.filter(function (p) { return p.sq === mv.from; })[0];
      if (!mover || reduced) return done();
      var capSq = mv.flags === 'e' ? mv.to[0] + mv.from[1] : (mv.captured ? mv.to : null);
      var victim = capSq ? self.items.filter(function (p) { return p.sq === capSq && p !== mover; })[0] : null;
      var a = self._xy(mv.from), b = self._xy(mv.to), moves = [{ it: mover, x0: a.x, y0: a.y, x1: b.x, y1: b.y, hop: victim ? 0.22 : 0.06 }];
      if (mv.flags === 'k' || mv.flags === 'q') {
        var rank = mv.from[1], rf = (mv.flags === 'k' ? 'h' : 'a') + rank, rt = (mv.flags === 'k' ? 'f' : 'd') + rank, rook = self.items.filter(function (p) { return p.sq === rf; })[0];
        if (rook) { var c = self._xy(rf), d = self._xy(rt); moves.push({ it: rook, x0: c.x, y0: c.y, x1: d.x, y1: d.y, hop: 0 }); }
      }
      self.gPcs.appendChild(mover.g);                 /* het bewegende stuk boven de andere */
      self.anim = { moves: moves, victim: victim }; self.skipAnimation = done;
      var dur = (victim ? 460 : 300) * speed, t0 = performance.now(), hit = false, burst = [];
      function frame(now) {
        if (finished) return;
        var k = Math.min(1, (now - t0) / dur), e = ease(k);
        moves.forEach(function (m) { m.it.x = m.x0 + (m.x1 - m.x0) * e; m.it.y = m.y0 + (m.y1 - m.y0) * e - Math.sin(Math.PI * k) * m.hop * 10; m.it.s = 1 + Math.sin(Math.PI * k) * 0.08; self._place(m.it); });
        if (victim && k >= 0.72) {
          if (!hit) {
            hit = true; var vp = self._xy(victim.sq);
            for (var i = 0; i < 9; i++) { var an = i / 9 * Math.PI * 2 + (seed || 0) * 0.37, c2 = el('circle', { cx: vp.x + 5, cy: vp.y + 5, r: 0.9 + (i % 3) * 0.35, 'class': 'spark' }, self.gFx); burst.push({ c: c2, ax: Math.cos(an), ay: Math.sin(an), cx: vp.x + 5, cy: vp.y + 5 }); }
          }
          var q = (k - 0.72) / 0.28; victim.s = 1 - ease(q) * 0.6; victim.o = 1 - ease(q); self._place(victim);
          burst.forEach(function (s) { var d = ease(q) * 8; s.c.setAttribute('cx', (s.cx + s.ax * d).toFixed(2)); s.c.setAttribute('cy', (s.cy + s.ay * d).toFixed(2)); s.c.style.opacity = String(1 - q); });
        }
        if (k >= 1) { setTimeout(done, 40); return; }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      self._timers.push(setTimeout(done, (victim ? 1400 : 900) * speed));   /* vangnet */
    });
  };
  Board.prototype.destroy = function () {
    this._destroyed = true; this._timers.forEach(clearTimeout); this._timers = [];
    if (this.skipAnimation) this.skipAnimation();
    this.el.innerHTML = '';
  };
  MAT.board2d = { create: function (el, opt) { return new Board(el, opt); }, art: ART };
})();
