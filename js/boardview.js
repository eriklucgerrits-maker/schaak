/* MAT.boardView – kiest welk bord er getoond wordt: '3d' (schuin, zoals voorheen), 'top' (3D van bovenaf) of '2d' (plat).
   Geeft hetzelfde als MAT.board3d terug, zodat pages.js niets hoeft te weten over welke weergave er actief is.
   De keuze wordt onthouden (localStorage 'mat.board.view'). Lukt WebGL niet, dan valt het vanzelf terug op 2D. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var KEY = 'mat.board.view', KINDS = ['3d', 'top', '2d'];
  function pref() { try { var v = localStorage.getItem(KEY); return KINDS.indexOf(v) >= 0 ? v : '3d'; } catch (e) { return '3d'; } }
  function remember(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function make(kind, el, opt) {
    if (kind === '2d') return MAT.board2d.create(el, opt);
    return MAT.board3d.create(el, { onTap: opt.onTap, view: kind === 'top' ? 'top' : 'tilt' });
  }
  function BoardView(el, opt) {
    opt = opt || {}; this.el = el; this._opt = opt; this.kind = opt.kind && KINDS.indexOf(opt.kind) >= 0 ? opt.kind : pref();
    this.orientation = 'w'; this.design = 'obsidian'; this._open(this.kind);
  }
  BoardView.prototype._open = function (kind) {
    var inner = make(kind, this.el, this._opt);
    if (inner.failed && kind !== '2d') { inner.destroy(); kind = '2d'; this.fellBack = true; inner = make('2d', this.el, this._opt); }
    this.inner = inner; this.kind = kind;
    this.el.classList.toggle('is-2d', kind === '2d'); this.el.setAttribute('data-view', kind);
    if (inner.setOrientation) inner.setOrientation(this.orientation); if (inner.setDesign) inner.setDesign(this.design);
  };
  /* wissel van weergave; de stand, het gekozen veld, de tip en de laatste zet blijven staan */
  BoardView.prototype.setView = function (kind) {
    if (KINDS.indexOf(kind) < 0 || kind === this.kind) return false;
    var st = this.inner.state, cine = this.inner._cine;
    if (this.inner.skipAnimation) this.inner.skipAnimation();
    st = this.inner.state || st; this.inner.destroy(); this._open(kind); remember(kind);
    if (st) this.inner.set(st);
    return true;
  };
  BoardView.prototype.set = function (s) { this.inner.set(s); };
  BoardView.prototype.setOrientation = function (o) { this.orientation = o; this.inner.setOrientation(o); };
  BoardView.prototype.setDesign = function (d) { this.design = d; this.inner.setDesign(d); };
  BoardView.prototype.resetCamera = function () { this.inner.resetCamera(); };
  BoardView.prototype.animateMove = function (a, b, c, d) { return this.inner.animateMove(a, b, c, d); };
  BoardView.prototype.destroy = function () { this.inner.destroy(); };
  BoardView.prototype.resize = function () { if (this.inner.resize) this.inner.resize(); };
  BoardView.prototype.draw = function () { if (this.inner.draw) this.inner.draw(); };
  BoardView.prototype.pick = function (x, y) { return this.inner.pick(x, y); };
  BoardView.prototype.squareToClient = function (sq) { return this.inner.squareToClient(sq); };
  /* eigenschappen van het binnenste bord (cinematic.js en pages.js lezen en zetten die direct) */
  ['state', 'anim', 'fx', 'pieces', 'failed', 'skipAnimation', 'noCine', 'is2d', 'onTap', '_duel', '_victimAnim', 'labels', 'canvas'].forEach(function (k) {
    Object.defineProperty(BoardView.prototype, k, { get: function () { return this.inner[k]; }, set: function (v) { this.inner[k] = v; } });
  });
  Object.defineProperty(BoardView.prototype, '_cine', { get: function () { return this.inner._cine; }, set: function (v) { this.inner._cine = v; } });
  Object.defineProperty(BoardView.prototype, '_fixedDt', { get: function () { return this.inner._fixedDt; }, set: function (v) { this.inner._fixedDt = v; } });
  Object.defineProperty(BoardView.prototype, '_duelHold', { get: function () { return this.inner._duelHold; }, set: function (v) { this.inner._duelHold = v; } });
  Object.defineProperty(BoardView.prototype, '_startDuel', { get: function () { return this.inner._startDuel; }, set: function (v) { this.inner._startDuel = v; } });
  MAT.boardView = { create: function (el, opt) { return new BoardView(el, opt); }, pref: pref, kinds: KINDS, set: remember };
})();
