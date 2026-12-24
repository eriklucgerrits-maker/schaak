/* HEEO swipe.js (0.9.10) - veeg een kaart naar links en er verschijnen opties in dezelfde ruimte (zoals in de Mail- en Muziek-app van iOS).
   - Een stukje vegen en loslaten: de opties blijven staan (open). Tik ernaast, veeg terug of scroll: dicht.
   - Helemaal doorvegen: de laatste (meest ingrijpende) optie wordt uitgevoerd en de kaart verdwijnt.
   - Verticaal scrollen blijft gewoon werken: pas bij een duidelijk horizontale beweging pakt de kaart het gebaar op.
   Markup per kaart (maakt de pagina zelf):
     <div class="swp" data-g="..."><div class="swp-acts"><button class="swp-btn swp-<id>" data-a="<id>">...</button>...</div><div class="swp-front">...kaart...</div></div>
   De laatste knop is de "primaire" optie (wat een volledige veeg doet). Alles is ES5, zonder bibliotheken. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var GAP = 8, ARM_EXTRA = 56, FLICK = 0.7, HINT_KEY = 'mat.swp.hint';
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function num(v) { return parseFloat(v) || 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function attach(root, cfg) {
    cfg = cfg || {};
    var SEL = cfg.item || '.swp', open = null, st = null, suppressUntil = 0, dead = false, hintT = 0, hintT2 = 0;

    function parts(item) { return { front: item.querySelector('.swp-front'), acts: item.querySelector('.swp-acts') }; }
    /* breedte van de optierij: de knoppen naast elkaar plus tussenruimte */
    function actsWidth(item) {
      var acts = item.querySelector('.swp-acts'), btns = acts ? acts.querySelectorAll('.swp-btn') : [], w = 0, i;
      for (i = 0; i < btns.length; i++) w += (btns[i].offsetWidth || num(btns[i].getAttribute('data-w')) || 84) + (i ? GAP : 0);
      return Math.max(w, 84) + GAP;
    }
    function setOffset(item, x, anim) {
      var p = parts(item); if (!p.front) return;
      p.front.style.transition = anim ? 'transform .34s cubic-bezier(.2,.8,.2,1)' : 'none';
      p.front.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : '';
      if (p.acts) {
        var w = Math.max(0, -x); p.acts.style.width = w ? w + 'px' : '';
        p.acts.style.transition = anim ? 'width .34s cubic-bezier(.2,.8,.2,1)' : 'none';
      }
    }
    function setState(item, name, on) { item.classList[on ? 'add' : 'remove'](name); }
    function reveal(item, on) {
      var p = parts(item); if (!p.acts) return;
      p.acts.setAttribute('aria-hidden', on ? 'false' : 'true');
      var b = p.acts.querySelectorAll('.swp-btn'), i; for (i = 0; i < b.length; i++) b[i].tabIndex = on ? 0 : -1;
    }
    function close(item, anim) {
      if (!item) return; setOffset(item, 0, anim !== false && !reduced);
      setState(item, 'open', false); setState(item, 'armed', false); setState(item, 'drag', false); reveal(item, false);
      if (open === item) open = null;
    }
    function openIt(item) {
      if (open && open !== item) close(open);
      setOffset(item, -actsWidth(item), !reduced); setState(item, 'open', true); setState(item, 'armed', false); setState(item, 'drag', false); reveal(item, true); open = item;
    }
    function primary(item) { var b = item.querySelectorAll('.swp-btn'); return b.length ? b[b.length - 1] : null; }
    function commit(item) {
      var b = primary(item), id = b ? b.getAttribute('data-a') : null; if (!id) { close(item); return; }
      var p = parts(item), w = item.offsetWidth || 320;
      setState(item, 'armed', true); setState(item, 'drag', false);
      setOffset(item, -w, !reduced); if (open === item) open = null;
      setTimeout(function () { if (!dead && cfg.onCommit) cfg.onCommit(item, id); }, reduced ? 0 : 160);
    }

    /* ---------- aanraking ---------- */
    function down(e) {
      if (dead || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var front = e.target.closest ? e.target.closest('.swp-front') : null, item = front ? front.closest(SEL) : null;
      if (!item) { if (open && !(e.target.closest && e.target.closest('.swp-acts'))) close(open); return; }
      if (open && open !== item) close(open);
      st = { item: item, x0: e.clientX, y0: e.clientY, t0: e.timeStamp || Date.now(), mode: '', W: actsWidth(item), cw: item.offsetWidth || 320, base: item.classList.contains('open') ? -actsWidth(item) : 0, last: e.clientX, lt: e.timeStamp || Date.now(), v: 0, id: e.pointerId };
    }
    function move(e) {
      if (!st || e.pointerId !== st.id) return;
      var dx = e.clientX - st.x0, dy = e.clientY - st.y0, now = e.timeStamp || Date.now();
      if (!st.mode) {
        if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { st = null; return; }               /* verticaal: dat is scrollen */
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          if (st.base === 0 && dx > 0) { st = null; return; }                                      /* een gesloten kaart die naar rechts gaat doet niets */
          st.mode = 'drag'; setState(st.item, 'drag', true); reveal(st.item, true);
          try { root.setPointerCapture(e.pointerId); } catch (x) {}
        } else return;
      }
      var raw = st.base + dx, off;
      if (raw > 0) off = raw * 0.18;                                                                /* rechts voorbij dicht: licht meegeven */
      else if (raw < -st.W) off = -st.W + (raw + st.W) * 0.82;                                      /* voorbij de knoppen: iets weerstand */
      else off = raw;
      off = Math.max(off, -st.cw);
      var dt = Math.max(1, now - st.lt); st.v = (e.clientX - st.last) / dt; st.last = e.clientX; st.lt = now;
      var armed = -off >= Math.max(st.W + ARM_EXTRA, st.cw * 0.55);
      setState(st.item, 'armed', armed); st.armed = armed; st.off = off;
      setOffset(st.item, off, false);
      if (e.cancelable) e.preventDefault();
    }
    function up(e) {
      if (!st || (e && e.pointerId !== st.id)) return; var s = st; st = null;
      try { root.releasePointerCapture(s.id); } catch (x) {}
      if (s.mode !== 'drag') return;
      suppressUntil = Date.now() + 350;                                                              /* de tik na een veeg is geen tik op de kaart */
      var off = s.off == null ? s.base : s.off;
      if (s.armed) { commit(s.item); return; }
      if (s.v < -FLICK && -off > 24) { openIt(s.item); return; }                                    /* snelle veeg naar links: openen */
      if (s.v > FLICK) { close(s.item); return; }                                                    /* snelle veeg terug: sluiten */
      if (-off > s.W * 0.45) openIt(s.item); else close(s.item);
    }
    function click(e) {
      var item = e.target.closest ? e.target.closest(SEL) : null;
      /* de klik die een muis of trackpad na het loslaten van een veeg stuurt (naar het element dat het gebaar vasthield) is geen tik */
      if (Date.now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); return; }
      if (!item) { if (open) close(open); return; }
      var btn = e.target.closest('.swp-btn');
      if (btn && item.contains(btn)) {
        e.preventDefault(); e.stopPropagation();
        var id = btn.getAttribute('data-a');
        if (btn === primary(item)) { commit(item); } else { if (cfg.onAction) cfg.onAction(item, id); close(item); }
        return;
      }
      if (e.target.closest('.swp-front') && item.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); close(item); }   /* tik op een open kaart: dicht, niet openen */
    }
    function onScroll() { if (open && Math.abs((window.scrollY || 0) - (onScroll.y || 0)) > 12) close(open); onScroll.y = window.scrollY || 0; }
    function onKey(e) { if (e.key === 'Escape' && open) close(open); }

    /* een muis of trackpad (iPad, Mac) wil een link standaard "slepen": dat breekt het gebaar af. Op een veegbare kaart gebeurt dat niet. */
    function noDrag(e) { if (e.target.closest && e.target.closest('.swp-front')) e.preventDefault(); }
    root.addEventListener('dragstart', noDrag);
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('click', click, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', function outside(e) { if (dead) { document.removeEventListener('pointerdown', outside); return; } if (open && !root.contains(e.target)) close(open); }, true);

    /* ---------- een eerste keer een hint: de eerste kaart gluurt even naar links ---------- */
    function hint() {
      var first = root.querySelector(SEL + ':not(.open)'), seen = false;
      try { seen = localStorage.getItem(HINT_KEY) === '1'; } catch (e) {}
      if (seen || !first || reduced || dead) return;
      hintT = setTimeout(function () {
        if (dead || st || open || !root.contains(first) || (MAT.ui && MAT.ui.isSheetOpen && MAT.ui.isSheetOpen())) return;   /* niet terwijl er een blad open staat */
        try { localStorage.setItem(HINT_KEY, '1'); } catch (e) {}
        var w = Math.min(actsWidth(first), 76); reveal(first, true); setOffset(first, -w, true); setState(first, 'peek', true);
        hintT2 = setTimeout(function () { setState(first, 'peek', false); if (!st && !first.classList.contains('open')) { setOffset(first, 0, true); reveal(first, false); } }, 900);
      }, 1100);
    }
    if (cfg.hint) hint();

    return {
      close: function () { if (open) close(open); },
      isOpen: function () { return !!open; },
      destroy: function () {
        dead = true; clearTimeout(hintT); clearTimeout(hintT2); open = null; st = null;
        root.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move); root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', up);
        root.removeEventListener('dragstart', noDrag); root.removeEventListener('click', click, true); window.removeEventListener('scroll', onScroll); document.removeEventListener('keydown', onKey);
      }
    };
  }

  /* een kaart laten inklappen (na het uitvoeren van een optie): de hoogte gaat soepel naar 0, daarna volgt de callback */
  function collapse(item, cb) {
    if (!item || !item.parentNode) { if (cb) cb(); return; }
    if (reduced) { item.style.display = 'none'; if (cb) cb(); return; }
    var h = item.offsetHeight; item.style.height = h + 'px'; item.style.overflow = 'hidden'; item.style.transition = 'height .26s cubic-bezier(.2,.8,.2,1), margin .26s cubic-bezier(.2,.8,.2,1), opacity .2s ease';
    item.offsetHeight; item.style.height = '0px'; item.style.marginTop = '0'; item.style.marginBottom = '0'; item.style.opacity = '0';
    setTimeout(function () { if (cb) cb(); }, 280);
  }

  MAT.swipe = { attach: attach, collapse: collapse };
})();
