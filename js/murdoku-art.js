/* MAT murdoku-art.js (0.9.26) - het tekenwerk van Murdoku: de gezichten van de verdachten, de vloeren, de meubels, de muren, de deuren en de kamerlabels.
   Alles is SVG en wordt met code getekend (geen plaatjes). Een vakje is 40 eenheden breed. Alleen ES5, alleen ASCII. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var U = 40;
  function f(n) { return Math.round(n * 10) / 10; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  /* ---------- de verdachten ---------- */
  var ROSTER = [
    { n: 'Bram', bg: '#e0463f', skin: '#e9b88a', hair: '#b5522b', style: 'short', x: 'mustache' },
    { n: 'Clara', bg: '#f08a3c', skin: '#8d5a3a', hair: '#241a17', style: 'curly' },
    { n: 'Daan', bg: '#3b82d6', skin: '#f0c8a0', hair: '#b8bcc2', style: 'short', x: 'glasses' },
    { n: 'Eva', bg: '#f2c92e', skin: '#f2c9a3', hair: '#6b3f22', style: 'long' },
    { n: 'Fleur', bg: '#ef7fb0', skin: '#f0c8a0', hair: '#5b2a86', style: 'bun' },
    { n: 'Gijs', bg: '#4fb36b', skin: '#d9a074', hair: '#8a4b1c', style: 'short', x: 'beard' },
    { n: 'Hanna', bg: '#9b59c8', skin: '#f6d3b3', hair: '#f2d15c', style: 'pigtails' },
    { n: 'Oscar', bg: '#2aa7a0', skin: '#e7b58a', hair: '#2c3e50', style: 'cap' },
    { n: 'Erik', bg: '#5b5bd6', skin: '#f0c8a0', hair: '#3b2a1e', style: 'short', x: 'glasses' },
    { n: 'Noor', bg: '#8a99a8', skin: '#b9825a', hair: '#1c1c1c', style: 'long', x: 'band' }
  ];
  function face(p) {
    var s = '', h = p.hair, k = p.skin, st = p.style;
    s += '<rect width="34" height="34" rx="5" fill="' + p.bg + '"/>';
    if (st === 'long') s += '<rect x="8" y="7" width="18" height="21" rx="8" fill="' + h + '"/>';
    if (st === 'pigtails') s += '<circle cx="7" cy="18" r="3.6" fill="' + h + '"/><circle cx="27" cy="18" r="3.6" fill="' + h + '"/>';
    s += '<path d="M3 34q0-10 14-10q14 0 14 10z" fill="' + shade(p.bg, -38) + '"/><rect x="14.5" y="20" width="5" height="6" fill="' + k + '"/>';
    s += '<ellipse cx="17" cy="15" rx="7.6" ry="8.4" fill="' + k + '"/>';
    if (st === 'curly') s += '<circle cx="10" cy="12" r="3.8" fill="' + h + '"/><circle cx="13.5" cy="7.6" r="4" fill="' + h + '"/><circle cx="20.5" cy="7.6" r="4" fill="' + h + '"/><circle cx="24" cy="12" r="3.8" fill="' + h + '"/><circle cx="17" cy="6" r="3.6" fill="' + h + '"/>';
    else if (st === 'cap') s += '<path d="M9 13q0-8.4 8-8.4q8 0 8 8.4z" fill="' + h + '"/><rect x="15" y="11.6" width="14" height="2.8" rx="1.4" fill="' + shade(h, 24) + '"/>';
    else s += '<path d="M9.2 14q0-9.4 7.8-9.4q7.8 0 7.8 9.4q-3-5-7.8-5q-4.8 0-7.8 5z" fill="' + h + '"/>';
    if (st === 'bun') s += '<circle cx="17" cy="4.6" r="3.4" fill="' + h + '"/>';
    if (p.x === 'band') s += '<rect x="9.4" y="9.6" width="15.2" height="2.2" fill="#e74c3c"/>';
    s += '<circle cx="14" cy="15.4" r="1" fill="#222"/><circle cx="20" cy="15.4" r="1" fill="#222"/>';
    if (p.x === 'glasses') s += '<circle cx="14" cy="15.4" r="2.7" fill="none" stroke="#222" stroke-width=".9"/><circle cx="20" cy="15.4" r="2.7" fill="none" stroke="#222" stroke-width=".9"/><path d="M16.7 15.4h.6" stroke="#222" stroke-width=".9"/>';
    if (p.x === 'beard') s += '<path d="M10.2 17q0 9 6.8 9q6.8 0 6.8-9q-3 4-6.8 4q-3.8 0-6.8-4z" fill="' + h + '"/>';
    if (p.x === 'mustache') s += '<path d="M12.6 18.4q2.2-1.8 4.4 0q2.2-1.8 4.4 0q-2.2 2.6-4.4 1q-2.2 1.6-4.4-1z" fill="' + h + '"/>';
    else s += '<path d="M14.6 19.2q2.4 2 4.8 0" stroke="#7a3b2e" fill="none" stroke-width=".9" stroke-linecap="round"/>';
    return s;
  }
  function victimFace() {
    var s = '<rect width="34" height="34" rx="5" fill="#cfd6dd"/><path d="M3 34q0-10 14-10q14 0 14 10z" fill="#8a96a3"/><rect x="14.5" y="20" width="5" height="6" fill="#aab4be"/><ellipse cx="17" cy="15" rx="7.6" ry="8.4" fill="#dfe5ea"/>';
    s += '<path d="M9.2 14q0-9.4 7.8-9.4q7.8 0 7.8 9.4q-3-5-7.8-5q-4.8 0-7.8 5z" fill="#6f7b88"/>';
    s += '<path d="M12.2 13.6l3.2 3.2M15.4 13.6l-3.2 3.2M18.6 13.6l3.2 3.2M21.8 13.6l-3.2 3.2" stroke="#444" stroke-width="1.1" stroke-linecap="round"/><path d="M14.4 20h5.2" stroke="#666" stroke-width="1" stroke-linecap="round"/>';
    return s;
  }

  /* ---------- de vloeren ---------- */
  var FLOORS = {
    wood: '<rect width="40" height="40" fill="#efc291"/><path d="M0 .5H40M0 13.8H40M0 27.1H40" stroke="#d29b63" stroke-width=".9"/><path d="M13 0V13.3M31 13.3V26.6M7 26.6V40" stroke="#d29b63" stroke-width=".9"/>',
    parquet: '<rect width="40" height="40" fill="#e6ab6c"/><path d="M0 .5H40M0 20H40M20 0V40M0 10H20M20 30H40M10 0V20M30 20V40M0 30H10M30 10H40" stroke="#c98d4e" stroke-width=".9"/>',
    tilepink: '<rect width="40" height="40" fill="#f6d9d3"/><rect width="20" height="20" fill="#e8a8a0"/><rect x="20" y="20" width="20" height="20" fill="#e8a8a0"/><path d="M20 0V40M0 20H40" stroke="#d98b84" stroke-width=".6"/>',
    tilered: '<rect width="40" height="40" fill="#f3dcc8"/><rect width="20" height="20" fill="#d9776c"/><rect x="20" y="20" width="20" height="20" fill="#d9776c"/><path d="M20 0V40M0 20H40" stroke="#b95f55" stroke-width=".6"/>',
    tileblue: '<rect width="40" height="40" fill="#d8eef9"/><rect width="20" height="20" fill="#9fd0ec"/><rect x="20" y="20" width="20" height="20" fill="#9fd0ec"/><path d="M20 0V40M0 20H40" stroke="#7fb6d6" stroke-width=".6"/>',
    grass: '<rect width="40" height="40" fill="#86d08f"/><path d="M6 12l1-4M9 11l2-3M26 30l1-4M30 29l2-3M14 34l1-3M33 10l1-4M20 20l1-4" stroke="#5fb36d" stroke-width="1" stroke-linecap="round"/><circle cx="12" cy="26" r="1.2" fill="#fff"/><circle cx="31" cy="18" r="1.2" fill="#ffe27a"/><circle cx="22" cy="6" r="1.1" fill="#fff"/>',
    stone: '<rect width="40" height="40" fill="#b9bec6"/><path d="M0 10H40M0 20H40M0 30H40M0 40H40M10 0V10M30 10V20M10 20V30M30 30V40" stroke="#9aa0a9" stroke-width=".9"/>',
    carpet: '<rect width="40" height="40" fill="#cfbae8"/><circle cx="10" cy="10" r="1.5" fill="#b69bd9"/><circle cx="30" cy="10" r="1.5" fill="#b69bd9"/><circle cx="10" cy="30" r="1.5" fill="#b69bd9"/><circle cx="30" cy="30" r="1.5" fill="#b69bd9"/><circle cx="20" cy="20" r="1.5" fill="#b69bd9"/>',
    marble: '<rect width="40" height="40" fill="#f4eedd"/><path d="M0 20H40M20 0V40" stroke="#e3d9bd" stroke-width=".8"/><circle cx="10" cy="10" r="1.3" fill="#d9cfb4"/><circle cx="30" cy="30" r="1.3" fill="#d9cfb4"/><circle cx="30" cy="10" r="1.3" fill="#d9cfb4"/><circle cx="10" cy="30" r="1.3" fill="#d9cfb4"/>',
    hay: '<rect width="40" height="40" fill="#e9cf7d"/><path d="M4 8l12 2M22 14l14-2M6 26l14-2M24 32l12 2M12 38l10-1" stroke="#c9a94c" stroke-width="1" stroke-linecap="round"/>',
    cobble: '<rect width="40" height="40" fill="#cdbfae"/><circle cx="10" cy="10" r="6.5" fill="#bfae98" stroke="#a89680" stroke-width=".8"/><circle cx="30" cy="10" r="6.5" fill="#bfae98" stroke="#a89680" stroke-width=".8"/><circle cx="10" cy="30" r="6.5" fill="#bfae98" stroke="#a89680" stroke-width=".8"/><circle cx="30" cy="30" r="6.5" fill="#bfae98" stroke="#a89680" stroke-width=".8"/><circle cx="20" cy="20" r="5" fill="#c4b39e" stroke="#a89680" stroke-width=".8"/>'
  };
  function defs() {
    var s = '<svg class="md-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>', k, i;
    for (k in FLOORS) if (FLOORS.hasOwnProperty(k)) s += '<pattern id="md-fl-' + k + '" width="40" height="40" patternUnits="userSpaceOnUse">' + FLOORS[k] + '</pattern>';
    for (i = 0; i < ROSTER.length; i++) s += '<symbol id="mdav-' + i + '" viewBox="0 0 34 34">' + face(ROSTER[i]) + '</symbol>';
    s += '<symbol id="mdav-v" viewBox="0 0 34 34">' + victimFace() + '</symbol>';
    return s + '</defs></svg>';
  }
  function avatar(i, size, cls) { return '<svg class="md-av ' + (cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 34 34" aria-hidden="true"><use href="#mdav-' + i + '"/></svg>'; }

  /* ---------- de meubels ---------- */
  function R(x, y, w, h, fill, stroke, rx, sw) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + (rx || 0) + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1.2) + '"' : '') + '/>'; }
  function C(cx, cy, r, fill, stroke) { return '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + r + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1"' : '') + '/>'; }
  function back(x, y, w, h, b, t) { return b === 's' ? [x, y + h - t, w, t] : b === 'w' ? [x, y, t, h] : b === 'e' ? [x + w - t, y, t, h] : [x, y, w, t]; }
  var RUGS = ['#d86a6a', '#6a9ad8', '#e0b04f', '#7dc08a', '#b07fd1'];
  var DRAW = {
    plant: function (x, y, w, h) {
      var cx = x + w / 2, by = y + h - 13, s = '<ellipse cx="' + f(cx) + '" cy="' + f(y + h - 2) + '" rx="10" ry="2.8" fill="#000" opacity=".16"/>', a = [-72, -36, 0, 36, 72], i;
      s += '<path d="M' + f(cx - 6.5) + ' ' + f(by) + 'h13l-2 11h-9z" fill="#b8652b" stroke="#7a3f17" stroke-width="1"/>';
      s += '<g class="md-sway">';
      for (i = 0; i < a.length; i++) s += '<path d="M' + f(cx) + ' ' + f(by) + 'q-7.5-11 0-19q7.5 8 0 19z" transform="rotate(' + a[i] + ' ' + f(cx) + ' ' + f(by) + ')" fill="' + (i % 2 ? '#2f9a4d' : '#44b562') + '" stroke="#1f6e36" stroke-width=".8"/>';
      return s + '</g>';
    },
    table: function (x, y, w, h) {
      var s = R(x, y, w, h, '#e2a851', '#8a5a1e', 6, 1.6) + R(x + 3, y + 3, w - 6, h - 6, '#efc271', '', 4), i, j;
      for (i = 0; i < Math.round(w / 36); i++) for (j = 0; j < Math.round(h / 36); j++) s += C(x + 18 + i * 36, y + 18 + j * 36, 5, '#fff', '#c9b79a') + C(x + 18 + i * 36, y + 18 + j * 36, 2, '#e8dcc4');
      return s;
    },
    bookcase: function (x, y, w, h) {
      var s = R(x, y, w, h, '#7b4a22', '#4a2a0f', 3, 1.4), cols = ['#d9534f', '#f0ad4e', '#5bc0de', '#5cb85c', '#9b59b6', '#f7e08a'], i, r;
      for (r = 0; r < 2; r++) { s += R(x + 2.5, y + 3 + r * (h - 6) / 2, w - 5, (h - 6) / 2 - 2, '#5e3516', '', 1); for (i = 0; i * 4.6 + 6 < w - 3; i++) s += R(x + 4 + i * 4.6, y + 5 + r * (h - 6) / 2, 3.6, (h - 6) / 2 - 6, cols[(i + r * 2) % cols.length], '', 0.8); }
      return s;
    },
    tv: function (x, y, w, h) {
      var cx = x + w / 2, cy = y + h / 2 - 2;
      return R(x, y, w, h, '#43386b', '#2a2147', 5, 1.4) + R(x + 3.5, y + 3.5, w - 7, h - 12, '#a9d8f5', '#2a2147', 2, 0.8) + C(x + 8, y + h - 5, 1.8, '#ffd24a') + C(x + 14, y + h - 5, 1.8, '#ff7a5c') +
        '<g class="md-bob"><circle cx="' + f(cx - 2) + '" cy="' + f(cy + 3) + '" r="2.4" fill="#2a2147"/><path d="M' + f(cx + 0.2) + ' ' + f(cy + 3) + 'v-9q4 0.4 4.6 4" stroke="#2a2147" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>';
    },
    stove: function (x, y, w, h) {
      return R(x, y, w, h, '#70777f', '#3e444b', 4, 1.4) + C(x + w * 0.3, y + h * 0.3, 5.2, '#2d3238', '#1b1f23') + C(x + w * 0.7, y + h * 0.3, 5.2, '#2d3238', '#1b1f23') + C(x + w * 0.3, y + h * 0.66, 5.2, '#2d3238', '#1b1f23') + C(x + w * 0.7, y + h * 0.66, 5.2, '#2d3238', '#1b1f23') +
        '<circle class="md-hot" cx="' + f(x + w * 0.3) + '" cy="' + f(y + h * 0.3) + '" r="2.4" fill="#ff7043"/>' + R(x + 6, y + h - 6, w - 12, 2.4, '#cfd4d9', '', 1.2);
    },
    counter: function (x, y, w, h) {
      return R(x, y, w, h, '#dcd3c8', '#a69a8b', 4, 1.4) + R(x + w * 0.25, y + h * 0.3, w * 0.5, h * 0.4, '#b9d6e8', '#7aa3bd', 3, 1) + C(x + w * 0.5, y + h * 0.18, 1.6, '#8896a3');
    },
    fridge: function (x, y, w, h) {
      return R(x, y, w, h, '#eaf0f4', '#8fa2b0', 4, 1.4) + '<path d="M' + f(x + 2) + ' ' + f(y + h * 0.4) + 'H' + f(x + w - 2) + '" stroke="#8fa2b0" stroke-width="1.2"/>' + R(x + w - 7, y + h * 0.14, 2.4, h * 0.18, '#8fa2b0', '', 1) + R(x + w - 7, y + h * 0.5, 2.4, h * 0.3, '#8fa2b0', '', 1);
    },
    desk: function (x, y, w, h) {
      return R(x, y, w, h, '#c9985a', '#7a5226', 4, 1.4) + R(x + w / 2 - 7, y + 4, 14, 9, '#2b2f36', '#111', 1.5, 1) + R(x + w / 2 - 6, y + 17, 12, 5, '#e8e4dc', '#9a968c', 1.5, 0.8) + C(x + w - 8, y + h - 8, 3, '#fff', '#c9b79a');
    },
    car: function (x, y, w, h) {
      return R(x + 3, y, w - 6, h, '#d94a4a', '#8f2a2a', 12, 1.6) + R(x + 9, y + h * 0.2, w - 18, h * 0.24, '#bfe3f2', '#6c9bb0', 4, 1) + R(x + 9, y + h * 0.62, w - 18, h * 0.18, '#bfe3f2', '#6c9bb0', 3, 1) + R(x, y + h * 0.15, 5, h * 0.22, '#2b2b2b', '', 2) + R(x + w - 5, y + h * 0.15, 5, h * 0.22, '#2b2b2b', '', 2) + R(x, y + h * 0.65, 5, h * 0.22, '#2b2b2b', '', 2) + R(x + w - 5, y + h * 0.65, 5, h * 0.22, '#2b2b2b', '', 2) + C(x + 12, y + 4, 2.2, '#fff6b0') + C(x + w - 12, y + 4, 2.2, '#fff6b0');
    },
    piano: function (x, y, w, h) {
      var s = R(x, y, w, h, '#22232b', '#000', 4, 1.4) + R(x + 3, y + h - 15, w - 6, 11, '#f5f5f0', '#999', 1.5, 0.8), i;
      for (i = 1; i < 5; i++) s += R(x + 3 + i * (w - 6) / 5 - 1.4, y + h - 15, 2.8, 6.5, '#22232b', '', 0.6);
      return s;
    },
    pond: function (x, y, w, h) {
      var s = R(x, y, w, h, '#5ab8ea', '#2f86b5', 12, 1.6) + C(x + w * 0.3, y + h * 0.35, 4.4, '#4caf67', '#2f7d45') + C(x + w * 0.68, y + h * 0.62, 3.6, '#4caf67', '#2f7d45');
      return s + '<ellipse class="md-rip" cx="' + f(x + w * 0.55) + '" cy="' + f(y + h * 0.4) + '" rx="6" ry="3.2" fill="none" stroke="#fff" stroke-width="1.1"/>';
    },
    statue: function (x, y, w, h) {
      var cx = x + w / 2;
      return R(x + 5, y + h - 13, w - 10, 11, '#b5bcc6', '#7d8794', 2, 1.2) + '<path d="M' + f(cx - 5.5) + ' ' + f(y + h - 13) + 'q0-14 5.5-14q5.5 0 5.5 14z" fill="#d6dce2" stroke="#8e97a3" stroke-width="1.2"/>' + C(cx, y + 6, 4.6, '#d6dce2', '#8e97a3');
    },
    display: function (x, y, w, h) {
      var cx = x + w / 2, cy = y + h / 2 - 1;
      return R(x + 1, y + 2, w - 2, h - 4, '#cfeaf7', '#6aa6c4', 4, 1.4) + R(x + 3, y + h - 9, w - 6, 5, '#6b7d8c', '', 1.5) + '<polygon class="md-glint" points="' + f(cx) + ',' + f(cy - 7) + ' ' + f(cx + 6) + ',' + f(cy) + ' ' + f(cx) + ',' + f(cy + 7) + ' ' + f(cx - 6) + ',' + f(cy) + '" fill="#e74c8c" stroke="#a3265f" stroke-width="1"/>';
    },
    bath: function (x, y, w, h) {
      return R(x, y + 2, w, h - 4, '#f4f7fa', '#9fb3c2', 9, 1.6) + R(x + 4, y + 6, w - 8, h - 12, '#8fd3f4', '#5aa9cc', 7, 1) + C(x + 10, y + 13, 2.2, '#fff') + C(x + 16, y + 20, 1.6, '#fff') + R(x + w - 6, y + h / 2 - 3, 4, 6, '#9aa7b2', '', 2);
    },
    hay: function (x, y, w, h) {
      var s = R(x, y, w, h, '#e5c458', '#a98a22', 7, 1.5), i;
      for (i = 0; i < 5; i++) s += '<path d="M' + f(x + 4 + i * (w - 8) / 4) + ' ' + f(y + 5) + 'l-4 ' + f(h - 10) + '" stroke="#c79f2e" stroke-width="1.2" stroke-linecap="round"/>';
      return s + R(x + 2, y + h * 0.46, w - 4, 3, '#b8862b', '', 1.4);
    },
    bar: function (x, y, w, h) {
      var s = R(x, y, w, h, '#6b3f22', '#3d2312', 4, 1.4) + R(x + 2.5, y + 2.5, w - 5, h - 5, '#8a5630', '', 3), cols = ['#2e7d32', '#c62828', '#f9a825', '#1565c0'], i, v = h > w;
      for (i = 0; i < Math.min(4, Math.floor((v ? h : w) / 12)); i++) s += v ? R(x + w / 2 - 2, y + 6 + i * 11, 4.4, 7, cols[i], '#333', 1, 0.6) : R(x + 6 + i * 11, y + h / 2 - 3.5, 4.4, 7, cols[i], '#333', 1, 0.6);
      return s;
    },
    chair: function (x, y, w, h, it) {
      var b = back(x + 3, y + 3, w - 6, h - 6, it.b || 'n', 7);
      return R(x + 3, y + 3, w - 6, h - 6, '#d3a876', '#8a6334', 7, 1.4) + R(b[0], b[1], b[2], b[3], '#a97f4c', '#6f4f26', 3, 1.2);
    },
    sofa: function (x, y, w, h, it) {
      var bs = it.b || 'n', b = back(x + 2, y + 2, w - 4, h - 4, bs, 9), s = R(x + 2, y + 2, w - 4, h - 4, '#8fa3d9', '#566aa6', 9, 1.5);
      s += R(b[0], b[1], b[2], b[3], '#6d82c4', '#4a5d99', 4, 1.2);
      if (w >= h) { s += R(x + 2, y + 2, 7, h - 4, '#7b90d0', '#4a5d99', 4, 1); s += R(x + w - 9, y + 2, 7, h - 4, '#7b90d0', '#4a5d99', 4, 1); } else { s += R(x + 2, y + 2, w - 4, 7, '#7b90d0', '#4a5d99', 4, 1); s += R(x + 2, y + h - 9, w - 4, 7, '#7b90d0', '#4a5d99', 4, 1); }
      return s;
    },
    bed: function (x, y, w, h, it) {
      var hd = it.b || 'n', horiz = w >= h, s = R(x + 1, y + 1, w - 2, h - 2, '#fdfdfd', '#9aa6b0', 6, 1.5);
      if (hd === 'n') s += R(x + 5, y + 4, (w - 14) / (horiz ? 2 : 1), 8, '#e4ebf3', '#9aa6b0', 3, 0.9) + (horiz ? R(x + 9 + (w - 14) / 2, y + 4, (w - 14) / 2, 8, '#e4ebf3', '#9aa6b0', 3, 0.9) : '') + R(x + 3, y + 15, w - 6, h - 18, '#6fa8dc', '#3f78ad', 4, 1.2);
      else if (hd === 's') s += R(x + 5, y + h - 12, (w - 14) / (horiz ? 2 : 1), 8, '#e4ebf3', '#9aa6b0', 3, 0.9) + (horiz ? R(x + 9 + (w - 14) / 2, y + h - 12, (w - 14) / 2, 8, '#e4ebf3', '#9aa6b0', 3, 0.9) : '') + R(x + 3, y + 3, w - 6, h - 18, '#6fa8dc', '#3f78ad', 4, 1.2);
      else if (hd === 'w') s += R(x + 4, y + 5, 8, (h - 14) / (horiz ? 1 : 2), '#e4ebf3', '#9aa6b0', 3, 0.9) + (horiz ? '' : R(x + 4, y + 9 + (h - 14) / 2, 8, (h - 14) / 2, '#e4ebf3', '#9aa6b0', 3, 0.9)) + R(x + 15, y + 3, w - 18, h - 6, '#6fa8dc', '#3f78ad', 4, 1.2);
      else s += R(x + w - 12, y + 5, 8, (h - 14) / (horiz ? 1 : 2), '#e4ebf3', '#9aa6b0', 3, 0.9) + (horiz ? '' : R(x + w - 12, y + 9 + (h - 14) / 2, 8, (h - 14) / 2, '#e4ebf3', '#9aa6b0', 3, 0.9)) + R(x + 3, y + 3, w - 18, h - 6, '#6fa8dc', '#3f78ad', 4, 1.2);
      return s;
    },
    rug: function (x, y, w, h, it, idx) {
      var c = RUGS[idx % RUGS.length];
      return R(x + 1, y + 1, w - 2, h - 2, c, shade(c, -40), 6, 1.3) + '<rect x="' + f(x + 5) + '" y="' + f(y + 5) + '" width="' + f(w - 10) + '" height="' + f(h - 10) + '" rx="3" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="3 2.4" opacity=".85"/>';
    },
    bench: function (x, y, w, h) {
      var s = R(x + 1, y + 4, w - 2, h - 8, '#c99a5b', '#7a5226', 4, 1.3), i, n = w >= h ? Math.floor(w / 9) : Math.floor(h / 9);
      for (i = 1; i < n; i++) s += w >= h ? '<path d="M' + f(x + 1 + i * (w - 2) / n) + ' ' + f(y + 5) + 'v' + f(h - 10) + '" stroke="#7a5226" stroke-width=".9"/>' : '<path d="M' + f(x + 2) + ' ' + f(y + 1 + i * (h - 2) / n) + 'h' + f(w - 4) + '" stroke="#7a5226" stroke-width=".9"/>';
      return s;
    }
  };
  var DRAWN_LAST = { rug: 1 };
  function items(map) {
    var s = '', i, it, ord = [];
    for (i = 0; i < map.items.length; i++) if (map.items[i].k === 'rug') ord.push(i);
    for (i = 0; i < map.items.length; i++) if (map.items[i].k !== 'rug') ord.push(i);
    for (i = 0; i < ord.length; i++) {
      it = map.items[ord[i]];
      s += '<g class="md-it md-k-' + it.k + '" data-k="' + it.k + '" style="--i:' + i + '">' + DRAW[it.k](it.c * U + 2, it.r * U + 2, (it.w || 1) * U - 4, (it.h || 1) * U - 4, it, ord[i]) + '</g>';
    }
    return s;
  }

  /* ---------- de plattegrond ---------- */
  function labelCell(M, j) {
    var cs = M.roomCells[j], best = -1, bs = -1e9, i, x, sc, r, c;
    for (i = 0; i < cs.length; i++) { x = cs[i]; r = (x / M.n) | 0; c = x % M.n; sc = (M.kind[x] === '' ? 100 : (M.blocked[x] ? 0 : 40)) + r * 3 - c * 0.5; if (sc > bs) { bs = sc; best = x; } }
    return best;
  }
  /* geeft de SVG van de plattegrond (zonder spelers) terug */
  function board(map, M, lang) {
    var n = M.n, W = n * U, s = '', r, c, j, k, x, d = '', rooms, doors = {}, key, a, b, lab, txt, tw, cx, cy;
    s += '<svg class="md-svg" viewBox="-4 -4 ' + (W + 8) + ' ' + (W + 8) + '" role="img" aria-label="' + esc(map.name[lang] || map.name.nl) + '">';
    // vloeren per kamer
    for (j = 0; j < M.nrooms; j++) {
      s += '<g class="md-room" style="--i:' + j + '">';
      for (k = 0; k < M.roomCells[j].length; k++) { x = M.roomCells[j][k]; s += '<rect x="' + (x % n) * U + '" y="' + ((x / n) | 0) * U + '" width="' + U + '" height="' + U + '" fill="url(#md-fl-' + map.rooms[M.keys[j]].floor + ')"/>'; }
      s += '</g>';
    }
    s += '<g class="md-grid" stroke="#000" stroke-opacity=".07" stroke-width=".8">';
    for (r = 1; r < n; r++) s += '<path d="M0 ' + r * U + 'H' + W + 'M' + r * U + ' 0V' + W + '"/>';
    s += '</g>' + items(map);
    // muren en deuren
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      x = r * n + c;
      if (c + 1 < n && M.room[x] !== M.room[x + 1]) { d += 'M' + (c + 1) * U + ' ' + r * U + 'v' + U; a = Math.min(M.room[x], M.room[x + 1]); b = Math.max(M.room[x], M.room[x + 1]); key = a + '-' + b; (doors[key] = doors[key] || []).push([(c + 1) * U, r * U + U / 2, 'v']); }
      if (r + 1 < n && M.room[x] !== M.room[x + n]) { d += 'M' + c * U + ' ' + (r + 1) * U + 'h' + U; a = Math.min(M.room[x], M.room[x + n]); b = Math.max(M.room[x], M.room[x + n]); key = a + '-' + b; (doors[key] = doors[key] || []).push([c * U + U / 2, (r + 1) * U, 'h']); }
    }
    s += '<g class="md-walls"><path d="' + d + '" pathLength="1" fill="none" stroke="#1d1b24" stroke-width="3.4" stroke-linecap="square"/><rect x="0" y="0" width="' + W + '" height="' + W + '" fill="none" stroke="#1d1b24" stroke-width="5.2"/></g><g class="md-doors">';
    for (key in doors) if (doors.hasOwnProperty(key)) { x = doors[key][Math.floor(doors[key].length / 2)]; s += x[2] === 'v' ? '<rect x="' + (x[0] - 2.8) + '" y="' + (x[1] - 7) + '" width="5.6" height="14" rx="1.6" fill="#f6efe0" stroke="#5b4630" stroke-width="1"/>' : '<rect x="' + (x[0] - 7) + '" y="' + (x[1] - 2.8) + '" width="14" height="5.6" rx="1.6" fill="#f6efe0" stroke="#5b4630" stroke-width="1"/>'; }
    s += '</g><g class="md-labels">';
    for (j = 0; j < M.nrooms; j++) {
      x = labelCell(M, j); txt = (map.rooms[M.keys[j]][lang] || map.rooms[M.keys[j]].nl).toUpperCase(); tw = txt.length * 5.5 + 11;
      cx = (x % n) * U + U / 2; cy = ((x / n) | 0) * U + U - 9; cx = Math.max(tw / 2 + 3, Math.min(W - tw / 2 - 3, cx));
      s += '<g class="md-lab"><rect x="' + f(cx - tw / 2) + '" y="' + f(cy - 6) + '" width="' + f(tw) + '" height="12" rx="6" fill="#fff" fill-opacity=".92" stroke="#2b2b33" stroke-width=".9"/><text x="' + f(cx) + '" y="' + f(cy + 2.8) + '" text-anchor="middle" font-size="7.4" font-weight="800" letter-spacing=".3" fill="#23232b" font-family="system-ui,-apple-system,sans-serif">' + esc(txt) + '</text></g>';
    }
    return s + '</g>';
  }
  MAT.mdArt = { U: U, ROSTER: ROSTER, defs: defs, avatar: avatar, board: board, esc: esc, shade: shade, labelCell: labelCell, FLOORS: FLOORS };
})();
