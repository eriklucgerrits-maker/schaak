/* MAT basis: util, iconen, ui (sheet/toast/confirm), router, acties, update-banner. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var t = function (k, p) { return MAT.t(k, p); };

  MAT.util = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    now: function () { return Date.now(); },
    uid: function (p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },
    initials: function (n) { return String(n || '?').trim().slice(0, 1).toUpperCase(); },
    sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
    hash: function (str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  };

  /* Eigen SVG-iconen (geen emoji) */
  var P = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
    half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    del: '<path d="M14 7l-5 5 5 5M20 5H9l-6 7 6 7h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5L13 3h3v3l-3.5 3.5M5 14l-2 2M7 19l-3 3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'
  };
  MAT.icon = function (name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
  /* Kleine stuk-silhouetten voor lijsten (2D) */
  var PIECE2D = {
    p: '<circle cx="12" cy="7" r="3.2"/><path d="M9 11h6l1.5 7h-9z"/><rect x="6.5" y="18" width="11" height="2.6" rx="1"/>',
    n: '<path d="M8 20h10l-1-6c0-4-2-8-7-9l-1 2-3 3 1 2 3-1-2 4z"/><rect x="6.5" y="18.5" width="12" height="2.4" rx="1"/>',
    b: '<ellipse cx="12" cy="9" rx="3.6" ry="4.6"/><circle cx="12" cy="3.6" r="1.3"/><path d="M9.5 13h5l1.5 5.5h-8z"/><rect x="6.5" y="18" width="11" height="2.6" rx="1"/>',
    r: '<path d="M7 4h2v2h2V4h2v2h2V4h2v4l-2 2v8H9v-8L7 8z"/><rect x="6" y="18" width="12" height="2.8" rx="1"/>',
    q: '<path d="M5 7l3 6 4-8 4 8 3-6-1 11H6z"/><circle cx="5" cy="6" r="1.4"/><circle cx="12" cy="4" r="1.4"/><circle cx="19" cy="6" r="1.4"/><rect x="6" y="18" width="12" height="2.8" rx="1"/>',
    k: '<path d="M11 2h2v2h2v2h-2v2h-2V6H9V4h2z"/><path d="M7 10c0-1.6 2.2-2.4 5-2.4s5 .8 5 2.4l-1.5 8h-7z"/><rect x="6" y="18" width="12" height="2.8" rx="1"/>'
  };
  MAT.pieceIcon = function (type, color) {
    return '<svg class="pc pc-' + color + '" viewBox="0 0 24 24" aria-hidden="true">' + (PIECE2D[type] || '') + '</svg>';
  };

  /* ---------- UI: sheet, toast, confirm ---------- */
  var sheetHost, toastHost, lastFocus;
  function hosts() {
    if (!sheetHost) { sheetHost = document.getElementById('sheet-host'); toastHost = document.getElementById('toast-host'); }
  }
  MAT.ui = {
    sheet: function (html, opt) {
      hosts(); opt = opt || {};
      lastFocus = document.activeElement;
      sheetHost.innerHTML = '<div class="sheet-backdrop" data-act="ui.closeSheet"></div><div class="sheet' + (opt.cls ? ' ' + opt.cls : '') + '" role="dialog" aria-modal="true"><div class="sheet-grab" aria-hidden="true"></div>' + html + '</div>';
      sheetHost.hidden = false;
      requestAnimationFrame(function () { sheetHost.classList.add('open'); var f = sheetHost.querySelector('[autofocus],button'); if (f && !opt.noFocus) try { f.focus({ preventScroll: true }); } catch (e) {} });
      MAT.ui._onClose = opt.onClose || null;
      MAT.ui._locked = !!opt.locked;
      return sheetHost.querySelector('.sheet');
    },
    closeSheet: function (force) {
      hosts();
      if (MAT.ui._locked && force !== true) return;
      if (sheetHost.hidden) return;
      sheetHost.classList.remove('open');
      var cb = MAT.ui._onClose; MAT.ui._onClose = null; MAT.ui._locked = false;
      setTimeout(function () { if (!sheetHost.classList.contains('open')) { sheetHost.hidden = true; sheetHost.innerHTML = ''; } }, 220);
      if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      if (cb) cb();
    },
    isSheetOpen: function () { hosts(); return !sheetHost.hidden; },
    toast: function (msg, kind) {
      hosts();
      var el = document.createElement('div');
      el.className = 'toast' + (kind ? ' toast-' + kind : '');
      el.setAttribute('role', 'status');
      el.textContent = msg;
      toastHost.appendChild(el);
      requestAnimationFrame(function () { el.classList.add('in'); });
      setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 250); }, 2600);
    },
    confirmDlg: function (opt) {
      return new Promise(function (resolve) {
        var done = false;
        function fin(v) { if (done) return; done = true; MAT.ui.closeSheet(true); resolve(v); }
        MAT.ui.sheet(
          '<h2 class="sheet-title">' + MAT.util.esc(opt.title) + '</h2>' +
          (opt.text ? '<p class="sheet-text">' + MAT.util.esc(opt.text) + '</p>' : '') +
          '<div class="btn-stack"><button type="button" class="btn ' + (opt.danger ? 'btn-danger' : 'btn-primary') + '" data-r="1">' + MAT.util.esc(opt.ok) + '</button>' +
          '<button type="button" class="btn btn-ghost" data-r="0">' + t('common.cancel') + '</button></div>',
          { onClose: function () { fin(false); } });
        sheetHost.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { fin(b.getAttribute('data-r') === '1'); }); });
      });
    }
  };

  /* ---------- Router + render ---------- */
  var renderHooks = [];
  MAT.routes = {};
  MAT.act = MAT.act || {};
  MAT.act['ui.closeSheet'] = function () { MAT.ui.closeSheet(); };
  MAT.onRender = function (fn) { renderHooks.push(fn); };
  MAT.route = function () {
    var h = location.hash.replace(/^#\/?/, '') || 'home';
    var q = h.split('?'), parts = q[0].split('/');
    return { name: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : null, query: new URLSearchParams(q[1] || '') };
  };
  MAT.go = function (path) { if (location.hash === '#/' + path) MAT.render(); else location.hash = '#/' + path; };
  var current = null;
  MAT.render = function (opt) {
    var view = document.getElementById('view');
    var r = MAT.route();
    if (!MAT.store.me() && r.name !== 'login') { r = { name: 'login', id: null, query: new URLSearchParams() }; }
    if (MAT.store.me() && r.name === 'login') { r = { name: 'home', id: null, query: new URLSearchParams() }; }
    var page = MAT.routes[r.name] || MAT.routes.home;
    if (current && current.leave && (current.name !== r.name || current.id !== r.id)) { try { current.leave(); } catch (e) { console.error(e); } }
    var same = current && current.name === r.name && current.id === r.id;
    var scroll = (opt && opt.keepScroll) ? window.scrollY : 0;
    document.body.dataset.route = r.name;
    if (same && page.update) { page.update(r); }
    else {
      view.innerHTML = '<div class="page page-' + r.name + '">' + page.html(r) + '</div>';
      if (page.mount) page.mount(view.firstChild, r);
      current = { name: r.name, id: r.id, leave: page.leave };
      window.scrollTo(0, scroll);
    }
    renderHooks.forEach(function (fn) { try { fn(r); } catch (e) { console.error(e); } });
  };

  /* Klikken via data-act */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var name = el.getAttribute('data-act');
    var fn = MAT.act[name];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && MAT.ui.isSheetOpen()) MAT.ui.closeSheet(); });

  /* ---------- Service worker + update-banner ---------- */
  MAT.fullReload = function () {
    var jobs = [];
    if ('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    Promise.all(jobs).catch(function () {}).then(function () { location.replace(location.pathname + location.search + '#/home'); location.reload(); });
  };
  function showUpdate(reg) {
    var bar = document.getElementById('update-bar');
    if (!bar) return;
    bar.innerHTML = '<span>' + t('update.available') + '</span><button type="button" class="btn btn-sm btn-primary" id="upd-btn">' + t('update.reload') + '</button>';
    bar.hidden = false;
    document.getElementById('upd-btn').addEventListener('click', function () {
      if (reg && reg.waiting) reg.waiting.postMessage('skipWaiting'); else location.reload();
    });
  }
  MAT.registerSW = function () {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    var v = MAT.VERSION.version;
    navigator.serviceWorker.register('sw.js?v=' + v).then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg);
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdate(reg); });
      });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () {}); });
    }).catch(function (e) { console.warn('SW niet geregistreerd', e); });
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloading) return; reloading = true; location.reload(); });
  };
})();
