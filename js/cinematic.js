/* MAT Cinematic: visual layer, never modifies a move or the server.
   Bij een slag legt dit een filmscherm over het bord (balken boven en onder, vignet, naam van de slag, flits bij de klap).
   De scene zelf (de twee stukken, het zwaard, het doorsnijden) wordt door board3d.js getekend.
   0.9.4: instelling "scope" (alle slagen, alleen bij schaak, alleen bij de dame) en overlay(board, move, san, force) voor "nog eens kijken". */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var KEY = 'mat.cinematic.settings';
  var defaults = { effects: 'all', speed: 'normal', sound: false, scope: 'all' };
  function read() { try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, defaults); } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  var labels = { dwars: 'DWARSSLAG', kloof: 'KLOOF', schuin: 'SCHUINE HOUW', opwaarts: 'OPWAARTSE HOUW', kruis: 'KRUISSLAG', kop: 'ONTHOOFDING', schouder: 'SCHOUDERHOUW' };
  var ctx = null;
  function audio() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!ctx || ctx.state === 'closed') ctx = new C(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; } }
  /* korte "sjing" van staal bij de klap: ruis door een hoogdoorlaatfilter plus een hoge toon */
  function hit() {
    if (!read().sound) return;
    try {
      var c = audio(); if (!c) return; var t = c.currentTime, n = c.createBufferSource(), len = Math.floor(c.sampleRate * 0.35), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0), i;
      for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      n.buffer = buf; var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200; var g = c.createGain(); g.gain.value = 0.06; n.connect(hp); hp.connect(g); g.connect(c.destination); n.start(t);
      var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.4); og.gain.setValueAtTime(0.03, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.5);
    } catch (e) {}
  }
  function sound() {
    if (!read().sound) return;
    try { var c = audio(); if (!c) return; var o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 140; g.gain.value = 0.025; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.12); } catch (e) {}
  }
  /* mag er bij deze zet een vechtscene komen? Alleen bij een slag, en alleen als de instellingen het toestaan. */
  function allowed(move, san, s) {
    s = s || read();
    if (!move || !move.captured) return false;
    if (s.effects === 'off') return false;
    if (s.effects === 'special' && move.flags !== 'e' && !move.promotion) return false;
    var sc = s.scope || 'all';
    if (sc === 'check') return /[+#]$/.test(String(san || ''));
    if (sc === 'queen') return move.piece === 'q' || move.captured === 'q';
    return true;
  }
  var current = null, styled = false;
  function style() {
    if (styled) return; styled = true;
    var css = '.cine2{position:absolute;inset:0;z-index:6;overflow:hidden;pointer-events:auto;opacity:0;transition:opacity .25s ease;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}' +
      '.cine2.visible{opacity:1}.cine2.out{opacity:0;transition:opacity .32s ease}' +
      '.cine2-vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 38%,rgba(0,0,0,.55) 78%,rgba(0,0,0,.88) 100%)}' +
      '.cine2-bar{position:absolute;left:0;right:0;height:11%;background:#000;display:flex;align-items:center;justify-content:center;padding:0 14px;transition:transform .5s cubic-bezier(.2,.8,.2,1)}' +
      '.cine2-top{top:0;transform:translateY(-100%)}.cine2-bot{bottom:0;transform:translateY(100%);justify-content:space-between;gap:10px}' +
      '.cine2.visible .cine2-top,.cine2.visible .cine2-bot{transform:none}' +
      '.cine2-kick{font-size:10px;letter-spacing:.32em;color:rgba(255,255,255,.55);font-weight:600}' +
      '.cine2-name{font-size:clamp(12px,3.4vw,17px);letter-spacing:.3em;color:#f2c07a;font-weight:800;text-shadow:0 0 18px rgba(242,192,122,.55)}' +
      '.cine2-skip{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12px;font-weight:650;cursor:pointer}' +
      '.cine2-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,#fff,rgba(255,236,200,.85) 45%,rgba(255,200,120,.0) 80%);opacity:0;pointer-events:none}' +
      '.cine2.flash .cine2-flash{opacity:.55;transition:none}.cine2:not(.flash) .cine2-flash{transition:opacity .22s ease-out}' +
      '.cine2-cover{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .3s ease}.cine2.end .cine2-cover{opacity:1}' +
      '@media (prefers-reduced-motion:reduce){.cine2,.cine2-bar,.cine2-cover{transition:none}}';
    var st = document.createElement('style'); st.setAttribute('data-mat', 'cinematic'); st.textContent = css; document.head.appendChild(st);
  }
  function close() {
    if (!current) return; var el = current; current = null;
    el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 360);
  }
  /* san: de notatie van de zet (voor "alleen bij schaak"); force: toon de scene ook als de instelling dat normaal niet zou doen (voor "nog eens kijken") */
  function overlay(board, move, san, force) {
    close(); board._cine = null;   /* geen oude vlag van een eerdere zet laten hangen */
    if (board.noCine) return null;   /* het 2D-bord heeft geen vechtscène (die hoort bij het 3D-bord) */
    var s = read();
    if (force) { if (!move || !move.captured) return null; }
    else if (!allowed(move, san, s)) return null;
    style();
    try { if (window.getComputedStyle(board.el).position === 'static') board.el.style.position = 'relative'; } catch (e) {}
    var el = document.createElement('div'); el.className = 'cine2'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="cine2-vig"></div><div class="cine2-bar cine2-top"><span class="cine2-kick">MAT / CINEMATIC</span></div>' +
      '<div class="cine2-bar cine2-bot"><strong class="cine2-name">SLAG</strong><button type="button" class="cine2-skip">Overslaan</button></div><div class="cine2-flash"></div><div class="cine2-cover"></div>';
    board.el.appendChild(el); current = el; board._cine = el;
    el.querySelector('.cine2-skip').addEventListener('click', function () { if (board.skipAnimation) board.skipAnimation(); close(); });
    requestAnimationFrame(function () { el.classList.add('visible'); });
    return el;
  }
  MAT.cinematic = { read: read, save: save, sound: sound, hit: hit, close: close, overlay: overlay, allowed: allowed, labels: labels };
})();
