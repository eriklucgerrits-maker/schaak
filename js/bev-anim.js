/* HEEO bev-anim.js (0.9.16) - de animaties van Beverbende: je ziet wie een kaart pakt, wie wat ruilt, wie spiekt en wie klopt.
   Werkwijze: het spelscherm (bev-ui.js) tekent de stand zoals altijd. Voor een gebeurtenis zet deze motor een "vliegende kaart" (een kopie van de echte kaart) op
   een laag boven het spel en laat die met de Web Animations API van A naar B bewegen; de echte kaarten blijven op hun plek en het bord toont de stand van voor de beurt
   tot de laatste beweging klaar is. Een afspeler speelt de gebeurtenissen van een beurt achter elkaar af. Tik je op het scherm, dan gaat alles meteen naar de eindstand.
   Met "Beperk beweging" aan op je iPhone staat alles uit. Een fout in een stap legt de beurt nooit stil: de afspeler gaat dan gewoon door.
   Alleen ES5, geen bibliotheken, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var EASE = 'cubic-bezier(.22,.9,.28,1)', EASE_IN = 'cubic-bezier(.4,0,.6,1)';
  var SPEED = 1;                                   /* 1 = normaal; groter = trager (voor tests) */
  function ms(n) { return Math.round(n * SPEED); }
  function wait(n) { return new Promise(function (r) { setTimeout(r, ms(n)); }); }
  function rectOf(el) { if (!el) return null; var r = el.getBoundingClientRect(); if (!r.width || !r.height) return null; return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }

  /* ---------- de laag ---------- */
  var layer = null, skip = false;
  function ensureLayer() {
    if (layer && document.body.contains(layer)) return layer;
    layer = document.createElement('div'); layer.id = 'bv-fly'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); return layer;
  }
  function clearLayer() { if (layer) layer.innerHTML = ''; }

  /* ---------- een vliegende kaart ---------- */
  function makeFly(html, rect, extra) {
    if (!rect) rect = { x: -200, y: -200, w: 60, h: 84, cx: -170, cy: -158 };
    var el = document.createElement('div'); el.className = 'bv-flycard' + (extra ? ' ' + extra : '');
    el.style.cssText = 'left:' + rect.x + 'px;top:' + rect.y + 'px;width:' + rect.w + 'px;height:' + rect.h + 'px;--fw:' + rect.w + 'px;';
    el.innerHTML = '<div class="bv-flip3d"><div class="bv-side-f">' + html.front + '</div><div class="bv-side-b">' + html.back + '</div></div>';
    ensureLayer().appendChild(el); return el;
  }
  /* een kaart die al verplaatst is wordt eerst vastgezet: left/top/width/height worden zijn echte plek en de transform wordt gewist.
     Daarna rekent elke volgende beweging weer vanaf nul. Zonder dit springt zo'n kaart (hij start dan op zijn oude plek). */
  function settle(el) {
    if (!el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect(), as = el.getAnimations ? el.getAnimations() : [], i;
    for (i = 0; i < as.length; i++) { try { if (as[i].commitStyles) as[i].commitStyles(); as[i].cancel(); } catch (e) {} }
    el.style.transform = ''; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
  }
  function anim(el, kf, opt) {
    if (!el || !el.animate) { if (el && el.style && kf.length) el.style.transform = kf[kf.length - 1].transform || ''; return Promise.resolve(); }
    var a = el.animate(kf, opt); el.__a = (el.__a || []); el.__a.push(a);
    return new Promise(function (res) { var done = function () { res(); }; a.onfinish = done; a.oncancel = done; if (skip) { try { a.finish(); } catch (e) { done(); } } });
  }
  /* bewegen van A naar B (translate + schaal), met een kleine boog en draai */
  function move(el, from, to, o) {
    o = o || {}; if (!el) return Promise.resolve();
    if (el.__moved) { settle(el); from = rectOf(el) || from; } el.__moved = true;
    if (!from || !to) { if (el.parentNode) el.parentNode.removeChild(el); return Promise.resolve(); }   /* een plek is er niet (het scherm is opnieuw getekend): deze beweging overslaan */
    var dx = to.cx - from.cx, dy = to.cy - from.cy, sc = to.w / from.w, dur = ms(o.dur || 520), arc = o.arc == null ? -26 : o.arc;
    var kf = [{ transform: 'translate(0,0) scale(1) rotate(0deg)', offset: 0 },
      { transform: 'translate(' + (dx * 0.5) + 'px,' + (dy * 0.5 + arc) + 'px) scale(' + (1 + (sc - 1) * 0.5 + 0.06) + ') rotate(' + ((o.rot || 0) * 0.5) + 'deg)', offset: 0.5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ') rotate(' + (o.rot || 0) + 'deg)', offset: 1 }];
    return anim(el, kf, { duration: dur, easing: o.ease || EASE, fill: 'forwards', delay: ms(o.delay || 0) });
  }
  /* omdraaien: voor- en achterkant wisselen via rotateY op de binnenste laag */
  function flip(el, toFace, dur, delay) {
    var f = el && el.querySelector ? el.querySelector('.bv-flip3d') : null; if (!f) return Promise.resolve();
    var from = el.__face === 'front' ? 180 : 0, to = toFace === 'front' ? 180 : 0; el.__face = toFace;
    if (from === to) return Promise.resolve();
    return anim(f, [{ transform: 'rotateY(' + from + 'deg)' }, { transform: 'rotateY(' + to + 'deg)' }], { duration: ms(dur || 420), easing: EASE_IN, fill: 'forwards', delay: ms(delay || 0) });
  }
  function setFace(el, face) { var f = el && el.querySelector ? el.querySelector('.bv-flip3d') : null; if (f) f.style.transform = face === 'front' ? 'rotateY(180deg)' : 'rotateY(0deg)'; if (el) el.__face = face; }
  function pulse(rect, cls, dur) {
    if (!rect) return Promise.resolve();
    var el = document.createElement('div'); el.className = 'bv-ring ' + (cls || ''); el.style.cssText = 'left:' + (rect.x - 5) + 'px;top:' + (rect.y - 5) + 'px;width:' + (rect.w + 10) + 'px;height:' + (rect.h + 10) + 'px;';
    ensureLayer().appendChild(el);
    return anim(el, [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)', offset: 0.3 }, { opacity: 1, transform: 'scale(1)', offset: 0.75 }, { opacity: 0, transform: 'scale(1.04)' }], { duration: ms(dur || 800), easing: 'ease-out', fill: 'forwards' }).then(function () { if (el.parentNode) el.parentNode.removeChild(el); });
  }
  function toast(text, rect, ms0) {
    if (!rect) return Promise.resolve();
    var el = document.createElement('div'); el.className = 'bv-says'; el.textContent = text; ensureLayer().appendChild(el);
    var r = el.getBoundingClientRect(), x = Math.max(8, Math.min(window.innerWidth - r.width - 8, rect.cx - r.width / 2)), y = Math.max(8, rect.y - r.height - 10); el.style.left = x + 'px'; el.style.top = y + 'px';
    return anim(el, [{ opacity: 0, transform: 'translateY(8px) scale(.94)' }, { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.2 }, { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.8 }, { opacity: 0, transform: 'translateY(-4px) scale(.98)' }], { duration: ms(ms0 || 1100), easing: 'ease-out', fill: 'forwards' }).then(function () { if (el.parentNode) el.parentNode.removeChild(el); });
  }
  function eye(r) {
    if (!r) return Promise.resolve();
    var el = document.createElement('div'); el.className = 'bv-eye'; el.style.cssText = 'left:' + (r.cx - 16) + 'px;top:' + (r.cy - 16) + 'px;';
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'; ensureLayer().appendChild(el);
    return anim(el, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.8 }, { opacity: 0, transform: 'scale(.8)' }], { duration: ms(1400), easing: 'ease-out', fill: 'forwards' }).then(function () { if (el.parentNode) el.parentNode.removeChild(el); });
  }
  /* de kaart die bekeken wordt tilt even op en zakt weer: je ziet welke het is */
  function lift(ctx, who, i) {
    var el = ctx.find('.bv-' + (who === 'me' ? 'mine' : 'opp') + ' .bv-slot:nth-child(' + (i + 1) + ')'); if (!el || !el.animate) return Promise.resolve();
    return anim(el, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14px) scale(1.07)', offset: 0.35 }, { transform: 'translateY(-14px) scale(1.07)', offset: 0.7 }, { transform: 'translateY(0) scale(1)' }], { duration: ms(1400), easing: EASE });
  }
  function shake(row) { if (!row || !row.animate) return Promise.resolve(); return anim(row, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: ms(420), easing: 'ease-out' }); }

  /* ---------- de regie: een gebeurtenis omzetten naar beweging ---------- */
  function slotRect(ctx, who, i) { var sel = '.bv-' + (who === 'me' ? 'mine' : 'opp') + ' .bv-slot:nth-child(' + (i + 1) + ')'; return rectOf(ctx.find(sel + ' .bv-card')) || rectOf(ctx.find(sel)); }
  function pileRect(ctx, which) { return rectOf(ctx.find('.bv-' + which + ' .bv-card')) || rectOf(ctx.find('.bv-' + which)); }
  function handRect(ctx) { return rectOf(ctx.find('.bv-hd .bv-lift')) || rectOf(ctx.find('.bv-hd .bv-empty')) || rectOf(ctx.find('.bv-hd')); }
  function mk(ctx, c, r) { return makeFly({ front: ctx.cardHtml(c, { cls: 'bv-fc' }), back: ctx.cardHtml('?', { cls: 'bv-fc' }) }, r); }
  /* de oude kaart draait open op de aflegstapel. Is zijn waarde nog niet bekend (eigen zet: de server moet eerst antwoorden), dan draait hij zodra het antwoord er is. */
  function flipOld(ctx, el, old, dur, delay) {
    if (old && old !== '?') return flip(el, 'front', dur, delay);
    if (!ctx.after$) return flip(el, 'front', dur, delay);
    return ctx.after$.then(function (a) { var c = a && a.dc; if (c && c !== '?') { var f = el.querySelector('.bv-side-f'); if (f) f.innerHTML = ctx.cardHtml(c, { cls: 'bv-fc' }); } return flip(el, 'front', dur, delay); });
  }
  var STEP = {
    /* pakken van de trekstapel: de kaart gaat naar de plek "In je hand". Bij jou draait hij open zodra hij binnen is, bij de ander blijft hij dicht. */
    dr: function (ctx) {
      var from = pileRect(ctx, 'dk'), to = handRect(ctx) || from; if (!from) return Promise.resolve();
      var el = mk(ctx, '?', from); setFace(el, 'back'); ctx.held = ctx.held || []; ctx.held.push(el);
      return move(el, from, to, { dur: 560, arc: -34, rot: ctx.mine ? -3 : 3 }).then(function () {
        if (!ctx.mine || !ctx.after$) return wait(120);
        return ctx.after$.then(function (a) { var h = a && a.hd; if (!h || h === '?') return wait(120); el.querySelector('.bv-side-f').innerHTML = ctx.cardHtml(h, { cls: 'bv-fc' }); return flip(el, 'front', 380).then(function () { return wait(100); }); });
      });
    },
    /* weggooien: de kaart uit je hand gaat naar de aflegstapel en draait open */
    d: function (ctx, e) {
      var el = ctx.held && ctx.held.pop(), to = pileRect(ctx, 'dc'), v = e.q[1]; if (!to) return Promise.resolve();
      if (!el) { var hr = handRect(ctx) || to; el = mk(ctx, v, hr); setFace(el, 'front'); } else { el.querySelector('.bv-side-f').innerHTML = ctx.cardHtml(v, { cls: 'bv-fc' }); }
      return Promise.all([flip(el, 'front', 360), move(el, rectOf(el), to, { dur: 520, arc: -20 })]).then(function () { return wait(100); });
    },
    /* de open kaart nemen en met een eigen kaart ruilen: beide kaarten wisselen zichtbaar van plek */
    b: function (ctx, e) {
      var i = +e.q[1], old = e.q[2], slot = slotRect(ctx, ctx.actor, i), dc = pileRect(ctx, 'dc'); if (!slot || !dc) return Promise.resolve();
      var inc = mk(ctx, ctx.top, dc), out = mk(ctx, old, slot); setFace(inc, 'front'); setFace(out, 'back');
      return Promise.all([pulse(slot, 'bv-ring-a', 700), move(inc, dc, slot, { dur: 760, arc: -26, delay: 160 }), move(out, slot, dc, { dur: 760, arc: 24, delay: 200 }), flipOld(ctx, out, old, 460, 320)]).then(function () { return wait(180); });
    },
    /* ruilen met de kaart uit je hand: de nieuwe komt van de hand naar de plek, de oude gaat open naar de aflegstapel */
    sw: function (ctx, e) {
      var i = +e.q[1], old = e.q[2], slot = slotRect(ctx, ctx.actor, i), dc = pileRect(ctx, 'dc'), held = ctx.held && ctx.held.pop(), hr = handRect(ctx) || dc; if (!slot || !dc) return Promise.resolve();
      var inc = held || mk(ctx, '?', hr), out = mk(ctx, old, slot); setFace(out, 'back');
      return Promise.all([move(inc, rectOf(inc) || hr, slot, { dur: 600, arc: -20 }), move(out, slot, dc, { dur: 600, arc: 22, delay: 40 }), flipOld(ctx, out, old, 380, 150)]).then(function () { return wait(120); });
    },
    /* Ruilen-kaart: twee kaarten lichten op en wisselen kruislings van plek, zonder dat iemand ze ziet */
    R: function (ctx, e) {
      var i = +e.q[1], j = +e.q[2], a = slotRect(ctx, ctx.actor, i), b = slotRect(ctx, ctx.actor === 'me' ? 'opp' : 'me', j), held = ctx.held && ctx.held.pop(), dc = pileRect(ctx, 'dc'); if (!a || !b) return Promise.resolve();
      var steps = [pulse(a, 'bv-ring-a', 900), pulse(b, 'bv-ring-b', 900)];
      if (held && dc) { setFace(held, 'front'); steps.push(move(held, rectOf(held), dc, { dur: 480, arc: -16 })); }
      return Promise.all(steps).then(function () {
        var x = mk(ctx, '?', a), y = mk(ctx, '?', b);
        return Promise.all([move(x, a, b, { dur: 640, arc: -42, rot: 6 }), move(y, b, a, { dur: 640, arc: 42, rot: -6 })]).then(function () { return wait(140); });
      });
    },
    /* Spieken: de kaart tilt op, een oogje en een lichtgevende rand; jij ziet de waarde in je eigen scherm, de ander ziet alleen dat er gekeken wordt */
    S: function (ctx, e) {
      var i = +e.q[1], a = slotRect(ctx, ctx.actor, i), held = ctx.held && ctx.held.pop(), dc = pileRect(ctx, 'dc'); if (!a) return Promise.resolve();
      var steps = [];
      if (held && dc) { setFace(held, 'front'); steps.push(move(held, rectOf(held), dc, { dur: 460, arc: -14 })); }
      return Promise.all(steps).then(function () { return Promise.all([pulse(a, 'bv-ring-eye', 1500), eye(a), lift(ctx, ctx.actor, i)]); }).then(function () { return wait(120); });
    },
    /* Twee keer trekken: de kaart gaat open naar de aflegstapel */
    T: function (ctx) {
      var held = ctx.held && ctx.held.pop(), dc = pileRect(ctx, 'dc'); if (!held || !dc) return Promise.resolve();
      setFace(held, 'front'); return move(held, rectOf(held), dc, { dur: 480, arc: -14 }).then(function () { return wait(100); });
    },
    /* kloppen */
    k: function (ctx) {
      var row = ctx.find('.bv-' + (ctx.actor === 'me' ? 'mine' : 'opp') + ' .bv-row'), a = rectOf(row); if (!a) return Promise.resolve();
      return Promise.all([pulse(a, 'bv-ring-knock', 1000), toast(ctx.say('knock'), a, 1000), shake(row)]);
    }
  };

  /* ---------- de afspeler ---------- */
  /* speelt de gebeurtenissen af. Geeft { done: belofte, stop: functie } terug. */
  function play(ctx) {
    if (REDUCED || ctx.off) return { done: Promise.resolve(false), stop: function () {} };
    var stopped = false, evs = ctx.events.slice(), i = 0;
    skip = false; ctx.held = [];
    function next() {
      if (stopped || i >= evs.length) return Promise.resolve();
      var e = evs[i++], fn = STEP[e.q[0]], run;
      try { run = fn ? fn(ctx, e) : Promise.resolve(); } catch (err) { run = Promise.resolve(); if (window.console) console.warn('bev-anim:', err); }
      return Promise.resolve(run).then(function () { return next(); }, function () { return next(); });
    }
    function cleanup() { (ctx.held || []).forEach(function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); }); ctx.held = []; clearLayer(); }
    var done = next().then(function () { cleanup(); return true; });
    return { done: done, stop: function () { stopped = true; skip = true; var els = layer ? layer.querySelectorAll('*') : [], k, z, as; for (k = 0; k < els.length; k++) { as = els[k].__a || []; for (z = 0; z < as.length; z++) { try { as[z].finish(); } catch (x) {} } } cleanup(); } };
  }

  /* ---------- uitdelen en omdraaien (begin en einde van een ronde) ---------- */
  function deal(ctx) {
    if (REDUCED || ctx.off) return Promise.resolve(false);
    var from = pileRect(ctx, 'dk'); if (!from) return Promise.resolve(false); var ps = [], n = 0;
    ['opp', 'me'].forEach(function (who) { for (var i = 0; i < 4; i++) (function (who, i, k) { var to = slotRect(ctx, who, i); if (!to) return; var el = mk(ctx, '?', from); setFace(el, 'back'); ps.push(move(el, from, to, { dur: 460, arc: -18, delay: k * 70 })); })(who, i, n++); });
    return Promise.all(ps).then(function () { clearLayer(); return true; });
  }
  function reveal(ctx) {
    if (REDUCED || ctx.off) return Promise.resolve(false);
    var els = ctx.find('.bv-opp .bv-card, .bv-mine .bv-card', true) || [], ps = [], i;
    for (i = 0; i < els.length; i++) (function (el, k) { if (!el.animate) return; ps.push(anim(el, [{ transform: 'rotateY(90deg) scale(.94)', opacity: 0.1 }, { transform: 'rotateY(0deg) scale(1)', opacity: 1 }], { duration: ms(480), easing: EASE, delay: ms(k * 90), fill: 'both' })); })(els[i], i);
    return Promise.all(ps).then(function () { return true; });
  }

  MAT.bevAnim = { play: play, deal: deal, reveal: reveal, clear: function () { skip = true; clearLayer(); }, speed: function (v) { if (v != null) SPEED = v; return SPEED; }, reduced: function () { return REDUCED; }, _step: STEP };
})();
