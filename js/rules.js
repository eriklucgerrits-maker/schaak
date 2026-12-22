/* MAT.rules – schaakregels (FIDE). Eén bron van waarheid.
   Werkt in de browser (window.MAT.rules) én in Node/Appwrite Function (module.exports).
   Bord: 0x88, index 0 = a8, 119 = h1. Wit = hoofdletters. */
(function (root) {
  'use strict';
  var FILES = 'abcdefgh';
  var DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var WK = 1, WQ = 2, BK = 4, BQ = 8;
  var OFF = {
    n: [-18, -33, -31, -14, 18, 33, 31, 14],
    b: [-17, -15, 17, 15],
    r: [-16, 1, 16, -1],
    q: [-17, -16, -15, 1, 17, 16, 15, -1],
    k: [-17, -16, -15, 1, 17, 16, 15, -1]
  };
  var ROOK_CORNERS = { 0: BQ, 7: BK, 112: WQ, 119: WK };

  function alg(i) { return FILES[i & 15] + (8 - (i >> 4)); }
  function idx(s) {
    if (typeof s !== 'string' || !/^[a-h][1-8]$/.test(s)) return -1;
    return (8 - parseInt(s[1], 10)) * 16 + FILES.indexOf(s[0]);
  }
  function colorOf(p) { return p === p.toUpperCase() ? 'w' : 'b'; }
  function typeOf(p) { return p.toLowerCase(); }
  function opp(c) { return c === 'w' ? 'b' : 'w'; }

  function Game(fen) { this.load(fen || DEFAULT_FEN); }

  Game.prototype.load = function (fen) {
    var parts = String(fen).trim().split(/\s+/);
    if (parts.length < 4) throw new Error('Ongeldige FEN');
    var b = new Array(128).fill(null), sq = 0, kings = { w: -1, b: -1 };
    var rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Ongeldige FEN');
    for (var r = 0; r < 8; r++) {
      var f = 0;
      for (var k = 0; k < rows[r].length; k++) {
        var ch = rows[r][k];
        if (/[1-8]/.test(ch)) { f += parseInt(ch, 10); continue; }
        if (!/[pnbrqkPNBRQK]/.test(ch)) throw new Error('Ongeldige FEN');
        sq = r * 16 + f; b[sq] = ch;
        if (ch === 'K') kings.w = sq; if (ch === 'k') kings.b = sq;
        f++;
      }
      if (f !== 8) throw new Error('Ongeldige FEN');
    }
    if (kings.w < 0 || kings.b < 0) throw new Error('Ongeldige FEN: koning ontbreekt');
    this.b = b; this.kings = kings;
    this.t = parts[1] === 'b' ? 'b' : 'w';
    var c = 0, cs = parts[2] || '-';
    if (cs.indexOf('K') >= 0 && b[116] === 'K' && b[119] === 'R') c |= WK;
    if (cs.indexOf('Q') >= 0 && b[116] === 'K' && b[112] === 'R') c |= WQ;
    if (cs.indexOf('k') >= 0 && b[4] === 'k' && b[7] === 'r') c |= BK;
    if (cs.indexOf('q') >= 0 && b[4] === 'k' && b[0] === 'r') c |= BQ;
    this.c = c;
    this.ep = (parts[3] && parts[3] !== '-') ? idx(parts[3]) : -1;
    this.half = parseInt(parts[4] || '0', 10) || 0;
    this.full = parseInt(parts[5] || '1', 10) || 1;
    this.stack = []; this.hist = []; this.startFen = this.fen();
    this.keys = [this._key()];
  };

  Game.prototype.fen = function () {
    var s = '';
    for (var r = 0; r < 8; r++) {
      var e = 0;
      for (var f = 0; f < 8; f++) {
        var p = this.b[r * 16 + f];
        if (!p) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += p;
      }
      if (e) s += e;
      if (r < 7) s += '/';
    }
    var cs = (this.c & WK ? 'K' : '') + (this.c & WQ ? 'Q' : '') + (this.c & BK ? 'k' : '') + (this.c & BQ ? 'q' : '');
    return s + ' ' + this.t + ' ' + (cs || '-') + ' ' + (this.ep >= 0 ? alg(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  };

  /* Is veld sq aangevallen door kleur by? */
  Game.prototype.attacked = function (sq, by) {
    var b = this.b, i, t, p, d, j;
    if (by === 'w') {
      t = sq + 15; if (!(t & 0x88) && b[t] === 'P') return true;
      t = sq + 17; if (!(t & 0x88) && b[t] === 'P') return true;
    } else {
      t = sq - 15; if (!(t & 0x88) && b[t] === 'p') return true;
      t = sq - 17; if (!(t & 0x88) && b[t] === 'p') return true;
    }
    var N = by === 'w' ? 'N' : 'n', K = by === 'w' ? 'K' : 'k', Bp = by === 'w' ? 'B' : 'b', R = by === 'w' ? 'R' : 'r', Q = by === 'w' ? 'Q' : 'q';
    for (i = 0; i < 8; i++) { t = sq + OFF.n[i]; if (!(t & 0x88) && b[t] === N) return true; }
    for (i = 0; i < 8; i++) { t = sq + OFF.k[i]; if (!(t & 0x88) && b[t] === K) return true; }
    for (i = 0; i < 4; i++) {
      d = OFF.b[i]; j = sq + d;
      while (!(j & 0x88)) { p = b[j]; if (p) { if (p === Bp || p === Q) return true; break; } j += d; }
      d = OFF.r[i]; j = sq + d;
      while (!(j & 0x88)) { p = b[j]; if (p) { if (p === R || p === Q) return true; break; } j += d; }
    }
    return false;
  };

  Game.prototype._pseudo = function (onlyFrom) {
    var b = this.b, us = this.t, them = opp(us), out = [], from, p, ty, i, to, d;
    for (from = 0; from < 128; from++) {
      if (from & 0x88) { from += 7; continue; }
      p = b[from]; if (!p || colorOf(p) !== us) continue;
      if (onlyFrom !== undefined && onlyFrom !== from) continue;
      ty = typeOf(p);
      if (ty === 'p') {
        var dir = us === 'w' ? -16 : 16, startR = us === 'w' ? 6 : 1, lastR = us === 'w' ? 0 : 7;
        to = from + dir;
        if (!(to & 0x88) && !b[to]) {
          this._addPawn(out, from, to, p, null, 'n', lastR);
          var to2 = to + dir;
          if ((from >> 4) === startR && !b[to2]) out.push({ from: from, to: to2, piece: p, captured: null, promotion: null, flags: 'b' });
        }
        for (i = 0; i < 2; i++) {
          to = from + dir + (i ? 1 : -1);
          if (to & 0x88) continue;
          if (b[to] && colorOf(b[to]) === them) this._addPawn(out, from, to, p, b[to], 'c', lastR);
          else if (to === this.ep) out.push({ from: from, to: to, piece: p, captured: us === 'w' ? 'p' : 'P', promotion: null, flags: 'e' });
        }
      } else {
        var offs = OFF[ty], slide = (ty === 'b' || ty === 'r' || ty === 'q');
        for (i = 0; i < offs.length; i++) {
          d = offs[i]; to = from + d;
          while (!(to & 0x88)) {
            var q = b[to];
            if (q) { if (colorOf(q) === them) out.push({ from: from, to: to, piece: p, captured: q, promotion: null, flags: 'c' }); break; }
            out.push({ from: from, to: to, piece: p, captured: null, promotion: null, flags: 'n' });
            if (!slide) break;
            to += d;
          }
        }
        if (ty === 'k') {
          var ks = us === 'w' ? WK : BK, qs = us === 'w' ? WQ : BQ, e = us === 'w' ? 116 : 4;
          if (from === e && (this.c & ks) && !b[e + 1] && !b[e + 2] && !this.attacked(e, them) && !this.attacked(e + 1, them) && !this.attacked(e + 2, them))
            out.push({ from: e, to: e + 2, piece: p, captured: null, promotion: null, flags: 'k' });
          if (from === e && (this.c & qs) && !b[e - 1] && !b[e - 2] && !b[e - 3] && !this.attacked(e, them) && !this.attacked(e - 1, them) && !this.attacked(e - 2, them))
            out.push({ from: e, to: e - 2, piece: p, captured: null, promotion: null, flags: 'q' });
        }
      }
    }
    return out;
  };
  Game.prototype._addPawn = function (out, from, to, p, cap, flag, lastR) {
    if ((to >> 4) === lastR) {
      var promos = ['q', 'r', 'b', 'n'];
      for (var i = 0; i < 4; i++) out.push({ from: from, to: to, piece: p, captured: cap, promotion: promos[i], flags: flag + 'p' });
    } else out.push({ from: from, to: to, piece: p, captured: cap, promotion: null, flags: flag });
  };

  Game.prototype._make = function (m) {
    var b = this.b, us = this.t;
    this.stack.push({ c: this.c, ep: this.ep, half: this.half, full: this.full, cap: m.captured, kw: this.kings.w, kb: this.kings.b });
    b[m.to] = m.promotion ? (us === 'w' ? m.promotion.toUpperCase() : m.promotion) : m.piece;
    b[m.from] = null;
    if (m.flags === 'e') b[m.to + (us === 'w' ? 16 : -16)] = null;
    if (m.flags === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
    if (m.flags === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
    if (typeOf(m.piece) === 'k') { this.kings[us] = m.to; this.c &= us === 'w' ? ~(WK | WQ) : ~(BK | BQ); }
    if (ROOK_CORNERS[m.from] !== undefined) this.c &= ~ROOK_CORNERS[m.from];
    if (ROOK_CORNERS[m.to] !== undefined) this.c &= ~ROOK_CORNERS[m.to];
    this.ep = m.flags === 'b' ? (m.from + m.to) / 2 : -1;
    this.half = (typeOf(m.piece) === 'p' || m.captured) ? 0 : this.half + 1;
    if (us === 'b') this.full++;
    this.t = opp(us);
  };
  Game.prototype._unmake = function (m) {
    var s = this.stack.pop(), b = this.b;
    this.t = opp(this.t);
    var us = this.t;
    this.c = s.c; this.ep = s.ep; this.half = s.half; this.full = s.full; this.kings.w = s.kw; this.kings.b = s.kb;
    b[m.from] = m.piece;
    b[m.to] = null;
    if (m.flags === 'e') b[m.to + (us === 'w' ? 16 : -16)] = m.captured;
    else if (m.captured) b[m.to] = m.captured;
    if (m.flags === 'k') { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = null; }
    if (m.flags === 'q') { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = null; }
  };

  Game.prototype._legal = function (onlyFrom) {
    var ps = this._pseudo(onlyFrom), out = [], us = this.t;
    for (var i = 0; i < ps.length; i++) {
      this._make(ps[i]);
      if (!this.attacked(this.kings[us], this.t)) out.push(ps[i]);
      this._unmake(ps[i]);
    }
    return out;
  };

  Game.prototype._san = function (m, legal) {
    var s, ty = typeOf(m.piece);
    if (m.flags === 'k') s = 'O-O';
    else if (m.flags === 'q') s = 'O-O-O';
    else {
      if (ty === 'p') { s = m.captured ? FILES[m.from & 15] + 'x' : ''; s += alg(m.to); if (m.promotion) s += '=' + m.promotion.toUpperCase(); }
      else {
        s = ty.toUpperCase();
        var same = legal.filter(function (o) { return o.to === m.to && o.piece === m.piece && o.from !== m.from; });
        if (same.length) {
          var fileClash = same.some(function (o) { return (o.from & 15) === (m.from & 15); });
          var rankClash = same.some(function (o) { return (o.from >> 4) === (m.from >> 4); });
          if (!fileClash) s += FILES[m.from & 15];
          else if (!rankClash) s += (8 - (m.from >> 4));
          else s += alg(m.from);
        }
        if (m.captured) s += 'x';
        s += alg(m.to);
      }
    }
    this._make(m);
    if (this.attacked(this.kings[this.t], opp(this.t))) s += this._legal().length ? '+' : '#';
    this._unmake(m);
    return s;
  };

  function pub(m, san) {
    return { from: alg(m.from), to: alg(m.to), color: colorOf(m.piece), piece: typeOf(m.piece),
      captured: m.captured ? typeOf(m.captured) : null, promotion: m.promotion, flags: m.flags,
      uci: alg(m.from) + alg(m.to) + (m.promotion || ''), san: san };
  }

  /* moves({square:'e2', verbose:true}) */
  Game.prototype.moves = function (opt) {
    opt = opt || {};
    var from = opt.square ? idx(opt.square) : undefined;
    if (opt.square && from < 0) return [];
    var legal = this._legal(from);
    if (!opt.verbose) { var all = this._legal(); var self = this; return legal.map(function (m) { return self._san(m, all); }); }
    return legal.map(function (m) { return pub(m, null); });
  };

  /* move('e2e4' | {from,to,promotion}) -> zet of null bij illegaal */
  Game.prototype.move = function (mv) {
    var from, to, promo = null;
    if (typeof mv === 'string') {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(mv)) return null;
      from = idx(mv.slice(0, 2)); to = idx(mv.slice(2, 4)); promo = mv[4] || null;
    } else if (mv && typeof mv === 'object') {
      from = idx(mv.from); to = idx(mv.to); promo = mv.promotion ? String(mv.promotion).toLowerCase() : null;
    } else return null;
    if (from < 0 || to < 0) return null;
    var all = this._legal(), m = null;
    for (var i = 0; i < all.length; i++) {
      var o = all[i];
      if (o.from === from && o.to === to && (o.promotion || null) === (o.promotion ? promo : null)) {
        if (o.promotion && o.promotion !== promo) continue;
        m = o; break;
      }
    }
    if (!m) return null;
    var san = this._san(m, all);
    this._make(m);
    var rec = pub(m, san);
    this.hist.push({ m: m, pub: rec });
    this.keys.push(this._key());
    return rec;
  };

  Game.prototype.undo = function () {
    var h = this.hist.pop(); if (!h) return null;
    this._unmake(h.m); this.keys.pop(); return h.pub;
  };

  /* Sleutel voor herhaling: stelling, beurt, rokade, en-passant (alleen als legaal te slaan). */
  Game.prototype._key = function () {
    var f = this.fen().split(' ');
    var epPart = '-';
    if (this.ep >= 0) {
      var self = this;
      if (this._legal().some(function (m) { return m.flags === 'e'; })) epPart = f[3];
    }
    return f[0] + ' ' + f[1] + ' ' + f[2] + ' ' + epPart;
  };

  Game.prototype.turn = function () { return this.t; };
  Game.prototype.get = function (s) { var i = idx(s); if (i < 0) return null; var p = this.b[i]; return p ? { type: typeOf(p), color: colorOf(p) } : null; };
  Game.prototype.inCheck = function () { return this.attacked(this.kings[this.t], opp(this.t)); };
  Game.prototype.isCheckmate = function () { return this.inCheck() && this._legal().length === 0; };
  Game.prototype.isStalemate = function () { return !this.inCheck() && this._legal().length === 0; };
  Game.prototype.repetitionCount = function () {
    var k = this.keys[this.keys.length - 1], n = 0;
    for (var i = 0; i < this.keys.length; i++) if (this.keys[i] === k) n++;
    return n;
  };
  Game.prototype.isInsufficientMaterial = function () {
    var minors = [], bishops = [];
    for (var s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      var p = this.b[s]; if (!p) continue;
      var t = typeOf(p);
      if (t === 'k') continue;
      if (t === 'p' || t === 'r' || t === 'q') return false;
      minors.push(t);
      if (t === 'b') bishops.push(((s >> 4) + (s & 15)) % 2);
    }
    if (minors.length <= 1) return true;
    if (bishops.length === minors.length) return bishops.every(function (c) { return c === bishops[0]; });
    return false;
  };

  /* status(): automatische einden + mogelijke remise-hints */
  Game.prototype.status = function () {
    var legal = this._legal().length, chk = this.inCheck();
    var res = { over: false, result: null, reason: null, check: chk, hint: null };
    if (legal === 0 && chk) { res.over = true; res.reason = 'checkmate'; res.result = this.t === 'w' ? '0-1' : '1-0'; return res; }
    if (legal === 0) { res.over = true; res.reason = 'stalemate'; res.result = '1/2-1/2'; return res; }
    if (this.isInsufficientMaterial()) { res.over = true; res.reason = 'insufficient'; res.result = '1/2-1/2'; return res; }
    var rep = this.repetitionCount();
    if (rep >= 5) { res.over = true; res.reason = 'fivefold'; res.result = '1/2-1/2'; return res; }
    if (this.half >= 150) { res.over = true; res.reason = 'seventyfive'; res.result = '1/2-1/2'; return res; }
    if (rep >= 3) res.hint = 'threefold';
    else if (this.half >= 100) res.hint = 'fifty';
    return res;
  };

  Game.prototype.history = function (opt) { return this.hist.map(function (h) { return opt && opt.verbose ? h.pub : h.pub.san; }); };
  Game.prototype.board = function () {
    var out = [];
    for (var r = 0; r < 8; r++) { var row = []; for (var f = 0; f < 8; f++) { var p = this.b[r * 16 + f]; row.push(p ? { type: typeOf(p), color: colorOf(p), square: alg(r * 16 + f) } : null); } out.push(row); }
    return out;
  };
  Game.prototype.pgn = function (headers) {
    var h = headers || {}, lines = [];
    Object.keys(h).forEach(function (k) { lines.push('[' + k + ' "' + String(h[k]).replace(/"/g, "'") + '"]'); });
    var san = this.history(), body = [];
    for (var i = 0; i < san.length; i++) body.push((i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + san[i]);
    return (lines.length ? lines.join('\n') + '\n\n' : '') + body.join(' ') + (h.Result ? ' ' + h.Result : '');
  };

  Game.prototype.perft = function (depth) {
    if (depth === 0) return 1;
    var ms = this._legal(), n = 0;
    if (depth === 1) return ms.length;
    for (var i = 0; i < ms.length; i++) { this._make(ms[i]); n += this.perft(depth - 1); this._unmake(ms[i]); }
    return n;
  };

  /* Bouw partij opnieuw op uit zetten (zoals de server doet). Gooit bij een illegale zet. */
  function replay(fen, ucis) {
    var g = new Game(fen || DEFAULT_FEN);
    (ucis || []).forEach(function (u, i) { if (!g.move(u)) throw new Error('Illegale zet in historie op ply ' + (i + 1) + ': ' + u); });
    return g;
  }

  var api = { Game: Game, replay: replay, DEFAULT_FEN: DEFAULT_FEN, alg: alg, idx: idx, VERSION: '1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.MAT = root.MAT || {}; root.MAT.rules = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
