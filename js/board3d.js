/* MAT.board3d – eigen WebGL-renderer voor het 3D-bord (thema Obsidiaan).
   Geen externe bibliotheek. Rendert alleen als er iets verandert (in rust: geen lus). */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var FILES = 'abcdefgh';

  /* ---------- wiskunde (kolom-geordend) ---------- */
  function persp(fovy, asp, n, f) { var t = 1 / Math.tan(fovy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function lookAt(e, c, u) {
    var z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function inv(m) {
    var a = m, o = new Array(16);
    var b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5],
      b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12],
      b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return null; det = 1 / det;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * det; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * det; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * det; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * det;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * det; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * det; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * det; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * det;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * det; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * det; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * det; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * det;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * det; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * det; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * det; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * det;
    return o;
  }
  function xf(m, p) { var x = p[0], y = p[1], z = p[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; }
  /* model: verplaatsen, draaien (x,y,z) en uniform schalen */
  function model(tx, ty, tz, rx, ry, rz, s) {
    var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    /* R = Ry * Rx * Rz */
    var m00 = cy * cz + sy * sx * sz, m01 = cx * sz, m02 = -sy * cz + cy * sx * sz;
    var m10 = -cy * sz + sy * sx * cz, m11 = cx * cz, m12 = sy * sz + cy * sx * cz;
    var m20 = sy * cx, m21 = -sx, m22 = cy * cx;
    return [m00 * s, m01 * s, m02 * s, 0, m10 * s, m11 * s, m12 * s, 0, m20 * s, m21 * s, m22 * s, 0, tx, ty, tz, 1];
  }

  /* ---------- geometrie ---------- */
  function G() { return { p: [], n: [] }; }
  function tri(g, a, b, c, na, nb, nc) { g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); g.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); }
  function lathe(g, prof, seg, oy) {
    oy = oy || 0; seg = seg || 36;
    var ns = [];
    for (var i = 0; i < prof.length - 1; i++) { var dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; ns.push([dy / l, -dr / l]); }
    function vn(i, end) {
      var a = ns[i], o = end ? ns[i + 1] : ns[i - 1];
      if (o && a[0] * o[0] + a[1] * o[1] > 0.55) { var x = a[0] + o[0], y = a[1] + o[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
      return a;
    }
    for (i = 0; i < prof.length - 1; i++) {
      var p0 = prof[i], p1 = prof[i + 1], n0 = vn(i, false), n1 = vn(i, true);
      for (var j = 0; j < seg; j++) {
        var a0 = j / seg * Math.PI * 2, a1 = (j + 1) / seg * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var A = [p0[0] * c0, p0[1] + oy, p0[0] * s0], B = [p1[0] * c0, p1[1] + oy, p1[0] * s0], C = [p1[0] * c1, p1[1] + oy, p1[0] * s1], D = [p0[0] * c1, p0[1] + oy, p0[0] * s1];
        var nA = [n0[0] * c0, n0[1], n0[0] * s0], nB = [n1[0] * c0, n1[1], n1[0] * s0], nC = [n1[0] * c1, n1[1], n1[0] * s1], nD = [n0[0] * c1, n0[1], n0[0] * s1];
        tri(g, A, B, C, nA, nB, nC); tri(g, A, C, D, nA, nC, nD);
      }
    }
    return g;
  }
  function arc(out, cx, cy, rx, ry, a0, a1, n) { for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([Math.max(0, cx + rx * Math.cos(a)), cy + ry * Math.sin(a)]); } return out; }
  function ball(g, x, y, z, r) { var pr = arc([], 0, 0, r, r, -90, 90, 8); var t = G(); lathe(t, pr, 14); merge(g, t, model(x, y, z, 0, 0, 0, 1)); }
  function box(g, w, h, d, m) {
    var x = w / 2, y = h / 2, z = d / 2, t = G();
    var F = [[[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z], [1, 0, 0]], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z], [-1, 0, 0]],
      [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z], [0, 1, 0]], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z], [0, -1, 0]],
      [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1]], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1]]];
    F.forEach(function (f) { tri(t, f[0], f[1], f[2], f[4], f[4], f[4]); tri(t, f[0], f[2], f[3], f[4], f[4], f[4]); });
    merge(g, t, m || model(0, 0, 0, 0, 0, 0, 1));
    return g;
  }
  function merge(g, t, m) {
    for (var i = 0; i < t.p.length; i += 3) {
      var p = [t.p[i], t.p[i + 1], t.p[i + 2]], n = [t.n[i], t.n[i + 1], t.n[i + 2]];
      g.p.push(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]);
      var nn = norm([m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]]);
      g.n.push(nn[0], nn[1], nn[2]);
    }
  }
  function disc(seg) { var g = G(); for (var i = 0; i < seg; i++) { var a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832; tri(g, [0, 0, 0], [Math.cos(a1), 0, Math.sin(a1)], [Math.cos(a0), 0, Math.sin(a0)], [0, 1, 0], [0, 1, 0], [0, 1, 0]); } return g; }
  function ring(r0, r1, seg) { var g = G(), up = [0, 1, 0]; for (var i = 0; i < seg; i++) { var a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832; var A = [r0 * Math.cos(a0), 0, r0 * Math.sin(a0)], B = [r1 * Math.cos(a0), 0, r1 * Math.sin(a0)], C = [r1 * Math.cos(a1), 0, r1 * Math.sin(a1)], D = [r0 * Math.cos(a1), 0, r0 * Math.sin(a1)]; tri(g, A, B, C, up, up, up); tri(g, A, C, D, up, up, up); } return g; }
  function shard() { var g = G(); var a = [0, 1, 0], b = [0.94, -0.33, 0], c = [-0.47, -0.33, 0.82], d = [-0.47, -0.33, -0.82]; [[a, b, c], [a, c, d], [a, d, b], [b, d, c]].forEach(function (f) { var n = norm(cross(sub(f[1], f[0]), sub(f[2], f[0]))); tri(g, f[0], f[1], f[2], n, n, n); }); return g; }

  var BASE = [[0, 0], [0.34, 0], [0.35, 0.035], [0.335, 0.07], [0.29, 0.09], [0.27, 0.115], [0.29, 0.14], [0.245, 0.17]];
  function pieceGeom(type) {
    var g = G(), pr;
    if (type === 'p') { pr = BASE.concat([[0.17, 0.22], [0.12, 0.33], [0.11, 0.38], [0.175, 0.40], [0.175, 0.425], [0.11, 0.44]]); arc(pr, 0, 0.545, 0.125, 0.125, -58, 90, 10); lathe(g, pr, 36); }
    else if (type === 'r') {
      pr = BASE.concat([[0.23, 0.2], [0.2, 0.52], [0.255, 0.57], [0.255, 0.6], [0.235, 0.62], [0.255, 0.64], [0.255, 0.76], [0.17, 0.76], [0.17, 0.71], [0, 0.71]]); lathe(g, pr, 36);
      for (var i = 0; i < 4; i++) { var a = Math.PI / 4 + i * Math.PI / 2; box(g, 0.14, 0.1, 0.1, model(Math.cos(a) * 0.205, 0.805, Math.sin(a) * 0.205, 0, -a, 0, 1)); }
    } else if (type === 'n') {
      pr = BASE.concat([[0.26, 0.2], [0.24, 0.245], [0, 0.245]]); lathe(g, pr, 36);
      box(g, 0.25, 0.44, 0.22, model(0, 0.43, 0.05, -0.32, 0, 0, 1));
      box(g, 0.21, 0.19, 0.4, model(0, 0.63, -0.1, 0.42, 0, 0, 1));
      box(g, 0.17, 0.13, 0.14, model(0, 0.53, -0.27, 0.42, 0, 0, 1));
      box(g, 0.08, 0.42, 0.12, model(0, 0.49, 0.17, -0.3, 0, 0, 1));
      box(g, 0.05, 0.11, 0.05, model(0.055, 0.76, 0.03, -0.2, 0, 0, 1)); box(g, 0.05, 0.11, 0.05, model(-0.055, 0.76, 0.03, -0.2, 0, 0, 1));
    } else if (type === 'b') {
      pr = BASE.concat([[0.2, 0.2], [0.12, 0.42], [0.12, 0.46], [0.2, 0.485], [0.2, 0.51], [0.12, 0.53]]); arc(pr, 0, 0.67, 0.145, 0.175, -75, 90, 12); lathe(g, pr, 36);
      ball(g, 0, 0.875, 0, 0.05);
    } else if (type === 'q') {
      pr = BASE.concat([[0.22, 0.2], [0.13, 0.5], [0.13, 0.56], [0.215, 0.59], [0.215, 0.62], [0.14, 0.64], [0.2, 0.82], [0.225, 0.86], [0.16, 0.865], [0.11, 0.9], [0, 0.925]]); lathe(g, pr, 40);
      for (i = 0; i < 9; i++) { var b2 = i / 9 * Math.PI * 2; ball(g, Math.cos(b2) * 0.205, 0.875, Math.sin(b2) * 0.205, 0.034); }
      ball(g, 0, 0.965, 0, 0.055);
    } else if (type === 'k') {
      pr = BASE.concat([[0.235, 0.2], [0.14, 0.56], [0.14, 0.6], [0.225, 0.63], [0.225, 0.66], [0.15, 0.68], [0.205, 0.88], [0.175, 0.92], [0.08, 0.95], [0, 0.96]]); lathe(g, pr, 40);
      box(g, 0.055, 0.22, 0.055, model(0, 1.06, 0, 0, 0, 0, 1)); box(g, 0.16, 0.055, 0.055, model(0, 1.09, 0, 0, 0, 0, 1));
    }
    return g;
  }

  var VS = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uM;varying vec3 vN;varying vec3 vW;varying float vR;' +
    'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=mat3(uM)*aN;vR=length(aP.xz);gl_Position=uVP*w;}';
  var FS = 'precision mediump float;uniform vec3 uC;uniform float uA;uniform float uSpec;uniform float uShin;uniform float uRim;uniform float uMode;uniform float uEmis;uniform vec3 uEye;' +
    'varying vec3 vN;varying vec3 vW;varying float vR;' +
    'void main(){' +
    'if(uMode>1.5){float e=1.0-smoothstep(0.0,1.0,abs(vR-0.82)/0.18);gl_FragColor=vec4(uC,uA*e);return;}' +
    'if(uMode>0.5){float a=uA*(1.0-smoothstep(0.25,1.0,vR));gl_FragColor=vec4(uC,a);return;}' +
    'if(uMode<-0.5){gl_FragColor=vec4(uC,uA);return;}' +
    'vec3 N=normalize(vN);vec3 V=normalize(uEye-vW);if(dot(N,V)<0.0)N=-N;' +
    'vec3 L1=normalize(vec3(-0.45,1.0,0.55));vec3 L2=normalize(vec3(0.75,0.55,-0.6));' +
    'float d1=max(dot(N,L1),0.0);float d2=max(dot(N,L2),0.0);' +
    'vec3 hemi=mix(vec3(0.07,0.065,0.06),vec3(0.34,0.33,0.36),N.y*0.5+0.5);' +
    'vec3 col=uC*(hemi+d1*vec3(1.0,0.92,0.8)*0.92+d2*vec3(0.55,0.62,0.78)*0.32);' +
    'vec3 H=normalize(L1+V);float sp=pow(max(dot(N,H),0.0),uShin)*uSpec;vec3 H2=normalize(L2+V);sp+=pow(max(dot(N,H2),0.0),uShin)*uSpec*0.45;' +
    'float rim=pow(1.0-max(dot(N,V),0.0),3.0)*uRim;' +
    'col+=sp*vec3(1.0,0.95,0.88)+rim*vec3(0.85,0.6,0.27)+uC*uEmis;' +
    'gl_FragColor=vec4(col,uA);}';

  var MAT_IVORY = { c: [0.93, 0.885, 0.80], spec: 0.32, shin: 28, rim: 0.06 };
  var MAT_OBS = { c: [0.085, 0.085, 0.095], spec: 1.0, shin: 70, rim: 0.55 };
  var AMBER = [0.83, 0.6, 0.27], RED = [0.9, 0.2, 0.18];

  function sqXZ(sq) { var f = FILES.indexOf(sq[0]), r = 8 - parseInt(sq[1], 10); return [f - 3.5, r - 3.5]; }
  function xzSq(x, z) { var f = Math.floor(x + 4), r = Math.floor(z + 4); if (f < 0 || f > 7 || r < 0 || r > 7) return null; return FILES[f] + (8 - r); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function Board(container, opt) {
    opt = opt || {};
    this.el = container; this.onTap = opt.onTap || function () {};
    this.yawOffset = 0; this.pitch = 55 * Math.PI / 180; this.distance = 15; this.design = 'obsidian'; this.orientation = 'w'; this.state = { pieces: [], targets: [], selected: null, last: null, check: null };
    this.pieces = []; this.fx = []; this.anim = null; this.raf = 0; this._victimAnim = null; this._timers = []; this._destroyed = false;
    var cv = this.cv = document.createElement('canvas'); cv.className = 'b3-canvas'; cv.setAttribute('aria-label', 'Schaakbord');
    var lab = this.labels = document.createElement('div'); lab.className = 'b3-labels'; lab.setAttribute('aria-hidden', 'true');
    container.appendChild(cv); container.appendChild(lab);
    var gl = this.gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false }) || cv.getContext('experimental-webgl');
    if (!gl) { this.failed = true; container.insertAdjacentHTML('beforeend', '<p class="b3-fail">' + MAT.t('err.webgl') + '</p>'); return; }
    this._initGL();
    var self = this;
    this._ro = new ResizeObserver(function () { self.resize(); }); this._ro.observe(container);
    var touches = new Map(), gesture = false, pinchDist = 0;
    cv.addEventListener('pointerdown', function (e) { touches.set(e.pointerId, {x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}); gesture = touches.size > 1; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', function (e) {
      var t = touches.get(e.pointerId); if (!t) return;
      var dx = e.clientX-t.x, dy = e.clientY-t.y;
      if (touches.size === 1) {
        if (Math.hypot(e.clientX-t.sx,e.clientY-t.sy)>9) gesture=true;
        if (gesture) { self.yawOffset += dx*.009; self.pitch = Math.max(.36,Math.min(1.36,self.pitch+dy*.006)); self._camera(); self._labels(); self.draw(); }
      } else if (touches.size === 2) {
        gesture=true; var other=Array.from(touches.entries()).find(function(a){return a[0]!==e.pointerId;})[1];
        var dist=Math.hypot(e.clientX-other.x,e.clientY-other.y);
        if (pinchDist) self.distance=Math.max(10,Math.min(24,self.distance*pinchDist/Math.max(1,dist)));
        pinchDist=dist; self._camera();self._labels();self.draw();
      }
      t.x=e.clientX;t.y=e.clientY;
    });
    cv.addEventListener('pointerup', function (e) {
      var t=touches.get(e.pointerId), isTap=t && !gesture && touches.size===1 && Math.hypot(e.clientX-t.sx,e.clientY-t.sy)<9;
      touches.delete(e.pointerId);if (!touches.size) {gesture=false;pinchDist=0;} else if(touches.size===1) pinchDist=0;
      if (isTap) {var sq=self.pick(e.clientX,e.clientY);if(sq)self.onTap(sq);}
    });
    cv.addEventListener('pointercancel', function(e){touches.delete(e.pointerId);gesture=false;pinchDist=0;});
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true; });
    cv.addEventListener('webglcontextrestored', function () { self.lost = false; self._initGL(); self.resize(); });
    this.resize();
  }
  Board.prototype._initGL = function () {
    var gl = this.gl;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = this.prog = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    gl.useProgram(pr);
    var u = this.u = {}; ['uVP', 'uM', 'uC', 'uA', 'uSpec', 'uShin', 'uRim', 'uMode', 'uEmis', 'uEye'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });
    this.aP = gl.getAttribLocation(pr, 'aP'); this.aN = gl.getAttribLocation(pr, 'aN');
    var meshes = this.mesh = {}, self = this;
    function up(name, g) { var b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW); var b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW); meshes[name] = { p: b1, n: b2, count: g.p.length / 3 }; }
    'pnbrqk'.split('').forEach(function (t) { up(t, pieceGeom(t)); });
    up('box', box(G(), 1, 1, 1)); up('disc', disc(40)); up('ring', ring(0.36, 0.45, 40)); up('shard', shard()); up('halo', ring(0.64, 1.0, 48));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  };
  Board.prototype.resize = function () {
    if (this.failed) return;
    var w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cssW = w; this.cssH = h;
    this._camera(); this._labels(); this.draw();
  };
  Board.prototype._camera = function () {
    var asp = this.cssW / this.cssH, el = this.pitch, d = this.distance, sgn = this.orientation === 'w' ? 1 : -1;
    var angle = this.yawOffset + (sgn < 0 ? Math.PI : 0); var eye = [Math.sin(angle)*Math.cos(el)*d, Math.sin(el)*d, Math.cos(angle)*Math.cos(el)*d];
    this.eye = eye;
    var P = persp(26 * Math.PI / 180, asp, 1, 60), V = lookAt(eye, [0, 0, 0], [0, 1, 0]);
    var PV = mul(P, V), pts = [], mx = Infinity, Mx = -Infinity, my = Infinity, My = -Infinity;
    [-4.36, 4.36].forEach(function (x) { [-4.36, 4.36].forEach(function (z) { pts.push([x, 0, z]); pts.push([x, -0.25, z]); pts.push([x * 0.9, 1.25, z * 0.9]); }); });
    pts.forEach(function (p) { var q = xf(PV, p); mx = Math.min(mx, q[0]); Mx = Math.max(Mx, q[0]); my = Math.min(my, q[1]); My = Math.max(My, q[1]); });
    var s = Math.min(1.94 / (Mx - mx), 1.94 / (My - my)), cx = (mx + Mx) / 2, cy = (my + My) / 2;
    var F = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1, 0, -s * cx, -s * cy, 0, 1];
    this.VP = mul(F, PV); this.iVP = inv(this.VP);
  };
  Board.prototype.project = function (p) { var q = xf(this.VP, p); return { x: (q[0] * 0.5 + 0.5) * this.cssW, y: (1 - (q[1] * 0.5 + 0.5)) * this.cssH }; };
  Board.prototype._labels = function () {
    var html = '', self = this, white = this.orientation === 'w';
    for (var i = 0; i < 8; i++) {
      var f = FILES[i], pf = this.project([i - 3.5, 0.0, white ? 4.2 : -4.2]);
      html += '<span style="left:' + pf.x.toFixed(1) + 'px;top:' + pf.y.toFixed(1) + 'px">' + f + '</span>';
      var r = 8 - i, pr = this.project([white ? -4.2 : 4.2, 0.0, i - 3.5]);
      html += '<span style="left:' + pr.x.toFixed(1) + 'px;top:' + pr.y.toFixed(1) + 'px">' + r + '</span>';
    }
    this.labels.innerHTML = html;
  };
  Board.prototype.setDesign = function (d) { this.design = ['obsidian','marble','royal'].indexOf(d)>=0?d:'obsidian'; this.draw(); };
  Board.prototype.resetCamera = function () { this.yawOffset=0;this.pitch=55*Math.PI/180;this.distance=15;this._camera();this._labels();this.draw(); };
  Board.prototype.setOrientation = function (o) { if (o !== this.orientation) { this.orientation = o; this._camera(); this._labels(); this.draw(); } };

  /* state: {pieces:[{sq,type,color}], targets:[{sq,capture}], selected, last:{from,to}, check} */
  Board.prototype.set = function (state) {
    this.state = state;
    this.pieces = state.pieces.map(function (p) { var xz = sqXZ(p.sq); return { sq: p.sq, type: p.type, color: p.color, x: xz[0], y: 0, z: xz[1], s: 1, ry: 0, a: 1, hidden: false }; });
    this.draw();
  };
  Board.prototype.squareToClient = function (sq) { var xz = sqXZ(sq), p = this.project([xz[0], 0.06, xz[1]]), r = this.cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; };
  Board.prototype.pick = function (cx, cy) {
    if (this.failed) return null;
    var r = this.cv.getBoundingClientRect(), nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - ((cy - r.top) / r.height) * 2;
    var a = xf(this.iVP, [nx, ny, -1]), b = xf(this.iVP, [nx, ny, 1]);
    var dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    var t = (0.06 - a[1]) / dir[1], hx = a[0] + dir[0] * t, hz = a[2] + dir[2] * t, plane = xzSq(hx, hz);
    var st = this.state;
    if (plane && st.targets && st.targets.some(function (x) { return x.sq === plane; })) return plane;
    if (plane && this.pieces.some(function (p) { return p.sq === plane; })) return plane;
    /* straal door een stuk (kop steekt over het veld erachter) */
    var best = null, bestT = Infinity;
    for (var i = 0; i < this.pieces.length; i++) {
      var p = this.pieces[i], h = (p.type === 'p' ? 0.66 : p.type === 'k' ? 1.12 : 0.92) * 1.12;
      for (var k = 0; k <= 12; k++) {
        var y = h * k / 12, tt = (y - a[1]) / dir[1], px = a[0] + dir[0] * tt, pz = a[2] + dir[2] * tt;
        if (Math.hypot(px - p.x, pz - p.z) < (k < 3 ? 0.33 : 0.24) && tt < bestT) { bestT = tt; best = p.sq; }
      }
    }
    return best || plane;
  };

  Board.prototype._draw1 = function (mesh, M, c, o) {
    var gl = this.gl, u = this.u, m = this.mesh[mesh]; o = o || {};
    gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.enableVertexAttribArray(this.aP); gl.vertexAttribPointer(this.aP, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.enableVertexAttribArray(this.aN); gl.vertexAttribPointer(this.aN, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(u.uM, false, M);
    gl.uniform3fv(u.uC, c); gl.uniform1f(u.uA, o.a == null ? 1 : o.a); gl.uniform1f(u.uSpec, o.spec || 0); gl.uniform1f(u.uShin, o.shin || 16);
    gl.uniform1f(u.uRim, o.rim || 0); gl.uniform1f(u.uMode, o.mode || 0); gl.uniform1f(u.uEmis, o.emis || 0);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  function boxM(x, y, z, sx, sy, sz) { return [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]; }
  function flatM(x, y, z, s) { return [s, 0, 0, 0, 0, 1, 0, 0, 0, 0, s, 0, x, y, z, 1]; }

  Board.prototype.draw = function () {
    if (this.failed || this.lost || !this.VP) return;
    var self = this; if (this.raf) return;
    this.raf = requestAnimationFrame(function () { self.raf = 0; self._frame(); });
  };
  Board.prototype._frame = function () {
    var gl = this.gl, u = this.u, now = performance.now();
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniform3fv(u.uEye, this.eye);
    gl.disable(gl.BLEND); gl.depthMask(true);
    /* bord */
    this._draw1('box', boxM(0, -0.13, 0, 8.7, 0.26, 8.7), [0.075, 0.072, 0.07], { spec: 0.5, shin: 40, rim: 0.1 });
    this._draw1('box', boxM(0, -0.05, 0, 8.16, 0.2, 8.16), [0.55, 0.39, 0.17], { spec: 0.6, shin: 30 });
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
      var light = (r + f) % 2 === 0;
      this._draw1('box', boxM(f - 3.5, 0.03, r - 3.5, 1, 0.06, 1), light ? [0.5, 0.475, 0.44] : [0.16, 0.152, 0.145], { spec: light ? 0.18 : 0.35, shin: 30 });
    }
    /* animatie bijwerken */
    var animating = this._tick(now);
    /* stukken */
    var st = this.state;
    for (var i = 0; i < this.pieces.length; i++) {
      var p = this.pieces[i]; if (p.hidden || p.s <= 0.001) continue;
      var mt = this.design === 'marble' ? (p.color === 'w' ? {c:[.96,.95,.92],spec:.55,shin:60,rim:.1} : {c:[.22,.26,.30],spec:.65,shin:45,rim:.15}) : this.design === 'royal' ? (p.color === 'w' ? {c:[.94,.77,.43],spec:.9,shin:85,rim:.32} : {c:[.12,.21,.32],spec:.9,shin:80,rim:.5}) : (p.color === 'w' ? MAT_IVORY : MAT_OBS), lift = (st.selected === p.sq && !this.anim) ? 0.14 : 0;
      var face = (p.color === 'w' ? 0 : Math.PI) + (p.type === 'n' ? (p.color === 'w' ? Math.PI / 2 : -Math.PI / 2) : 0) + p.ry;
      this._draw1(p.type, model(p.x, p.y + lift, p.z, 0, face, 0, 1.12 * p.s), mt.c, { spec: mt.spec, shin: mt.shin, rim: mt.rim });
    }
    /* scherven en vonken (ondoorzichtig) */
    for (i = 0; i < this.fx.length; i++) {
      var e = this.fx[i]; if (e.kind !== 'shard') continue;
      var em = e.color === 'w' ? MAT_IVORY : MAT_OBS;
      this._draw1('shard', model(e.x, e.y, e.z, e.rx, e.ry, e.rz, e.s), e.spark ? AMBER : em.c, { spec: em.spec, shin: em.shin, rim: em.rim, emis: e.spark ? 0.9 : 0, mode: e.spark ? -1 : 0 });
    }
    /* doorzichtige lagen */
    gl.enable(gl.BLEND); gl.depthMask(false);
    for (i = 0; i < this.pieces.length; i++) { p = this.pieces[i]; if (p.hidden || p.y < -0.05) continue; this._draw1('disc', flatM(p.x + 0.06, 0.063, p.z + 0.05, 0.46 * p.s), [0, 0, 0], { mode: 1, a: 0.55 }); }
    if (st.last) [st.last.from, st.last.to].forEach(function (sq) { var xz = sqXZ(sq); this._draw1('box', boxM(xz[0], 0.062, xz[1], 1, 0.002, 1), AMBER, { mode: -1, a: 0.2 }); }, this);
    if (st.selected) { var xs = sqXZ(st.selected); this._draw1('box', boxM(xs[0], 0.064, xs[1], 1, 0.002, 1), AMBER, { mode: -1, a: 0.38 }); }
    if (st.check) { var xc = sqXZ(st.check); this._draw1('disc', flatM(xc[0], 0.066, xc[1], 0.62), RED, { mode: 1, a: 0.85 }); }
    (st.targets || []).forEach(function (tg) {
      var xt = sqXZ(tg.sq);
      if (tg.capture) this._draw1('ring', flatM(xt[0], 0.07, xt[1], 1), AMBER, { mode: -1, a: 0.85 });
      else this._draw1('disc', flatM(xt[0], 0.07, xt[1], 0.13), AMBER, { mode: -1, a: 0.85 });
    }, this);
    for (i = 0; i < this.fx.length; i++) {
      e = this.fx[i];
      if (e.kind === 'flash') this._draw1('disc', flatM(e.x, 0.08, e.z, e.s), AMBER, { mode: 1, a: e.a });
      if (e.kind === 'halo') this._draw1('halo', flatM(e.x, 0.08, e.z, e.s), AMBER, { mode: 2, a: e.a });
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (animating) this.draw();
  };

  /* ---------- animatie en slag-effecten ---------- */
  Board.prototype._tick = function (now) {
    var busy = false, dt = Math.min(0.05, (now - (this._last || now)) / 1000); this._last = now;
    var A = this.anim;
    if (A) {
      busy = true;
      var k = Math.min(1, (now - A.t0) / A.dur), e = ease(k);
      A.items.forEach(function (it) {
        it.p.x = it.x0 + (it.x1 - it.x0) * e; it.p.z = it.z0 + (it.z1 - it.z0) * e;
        it.p.y = Math.sin(Math.PI * k) * it.hop;
      });
      if (A.victim && !A.hit && k >= A.hitAt) { A.hit = true; this._effect(A.victim, A.style, A.rnd); }
      if (k >= 1 && !this.fx.length && !this._victimAnim) { this.anim = null; var done = A.done; setTimeout(done, 0); }
    }
    var V = this._victimAnim;
    if (V) {
      busy = true; var vk = Math.min(1, (now - V.t0) / V.dur);
      if (V.style === 'split' || V.style === 'melt' || V.style === 'dust' || V.style === 'cubes') { V.p.s = Math.max(0, 1 - ease(vk)); V.p.ry = vk * (V.style === 'split' ? 3 : 0.6); }
      if (V.style === 'implode') { V.p.s = 1 - ease(vk); V.p.ry = vk * 6; }
      if (V.style === 'sink' || V.style === 'melt') { V.p.y = -1.1 * ease(vk); }
      if (vk >= 1) { V.p.hidden = true; if (V.after) V.after(); this._victimAnim = null; }
    }
    if (this.fx.length) {
      busy = true;
      this.fx = this.fx.filter(function (f) {
        f.age += dt; if (f.age >= f.life) return false;
        var q = f.age / f.life;
        if (f.kind === 'shard') {
          f.vy -= (f.spark ? 4 : 9.5) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
          f.rx += f.sx * dt; f.ry += f.sy * dt; f.rz += f.sz * dt;
          if (f.y < 0.08) { f.y = 0.08; f.vy = -f.vy * 0.28; f.vx *= 0.6; f.vz *= 0.6; f.sx *= 0.5; f.sz *= 0.5; }
          if (q > 0.62) f.s = f.s0 * (1 - (q - 0.62) / 0.38);
        } else if (f.kind === 'flash') { f.s = f.s0 + (f.s1 - f.s0) * ease(q); f.a = f.a0 * (1 - q); }
        else if (f.kind === 'halo') { f.s = f.s0 + (f.s1 - f.s0) * ease(q); f.a = f.a0 * (1 - q) * (1 - q); }
        return true;
      });
    }
    return busy || !!this.anim;
  };
  Board.prototype._effect = function (victim, style, rnd) {
    var self = this, x = victim.x, z = victim.z, col = victim.color;
    self.fx.push({ kind: 'flash', x: x, z: z, s0: 0.3, s1: 1.5, s: 0.3, a0: 0.9, a: 0.9, age: 0, life: 0.45 });
    function burst(n, spark, speed) {
      for (var i = 0; i < n; i++) {
        var a = rnd() * Math.PI * 2, sp = speed[0] + rnd() * (speed[1] - speed[0]), s0 = spark ? 0.025 + rnd() * 0.025 : 0.045 + rnd() * 0.07;
        self.fx.push({ kind: 'shard', spark: spark, color: col, x: x + Math.cos(a) * 0.1, y: 0.15 + rnd() * 0.6, z: z + Math.sin(a) * 0.1,
          vx: Math.cos(a) * sp, vy: 1.4 + rnd() * 2.6, vz: Math.sin(a) * sp, rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6,
          sx: (rnd() - 0.5) * 18, sy: (rnd() - 0.5) * 18, sz: (rnd() - 0.5) * 18, s: s0, s0: s0, age: 0, life: 0.9 + rnd() * 0.5 });
      }
    }
    if (style === 'shatter' || style === 'split' || style === 'cubes' || style === 'dust' || style === 'sparks') {
      victim.hidden = true;
      var counts = {shatter:46, split:12, cubes:36, dust:70, sparks:8};
      burst(counts[style], style === 'sparks', style === 'dust' ? [0.2,1] : [0.8,2.6]);
      if (style !== 'dust') burst(style === 'sparks' ? 42 : 14, true, [1.2,3]);
    }
    else if (style === 'implode') { this._victimAnim = { p: victim, style: 'implode', t0: performance.now(), dur: 380, after: function () { burst(34, true, [1.5, 3.4]); self.fx.push({ kind: 'halo', x: x, z: z, s0: 0.2, s1: 1.2, s: 0.2, a0: 1, a: 1, age: 0, life: 0.6 }); } }; }
    else if (style === 'melt') { this._victimAnim = { p: victim, style: 'melt', t0: performance.now(), dur: 780 }; burst(22, true, [0.2,0.9]); }
    else { this._victimAnim = { p: victim, style: 'sink', t0: performance.now(), dur: 720 }; self.fx.push({ kind: 'halo', x: x, z: z, s0: 0.3, s1: 1.25, s: 0.3, a0: 1, a: 1, age: 0, life: 0.9 }); burst(18, false, [0.3, 0.9]); }
  };
  Board.prototype.STYLES = ['shatter', 'implode', 'sink', 'split', 'melt', 'dust', 'cubes', 'sparks'];
  /* mv: {from,to,flags,captured,color}; next: nieuwe state. Resolve na afloop (altijd, ook als tab verborgen is). */
  Board.prototype.animateMove = function (mv, next, seed, speed) {
    var self = this;
    return new Promise(function (resolve) {
      if (self.failed || self._destroyed) { if (!self._destroyed) self.set(next); return resolve(); }
      var finished = false, originalDistance = self.distance;
      if (mv.captured && !reduced) { self.distance=Math.max(10,self.distance*.83);self._camera();self._labels(); }
      function done() { if (finished) return; finished = true; self.skipAnimation = null; self.distance=originalDistance; if(!self._destroyed && !self.failed){self._camera();self._labels();} self.anim = null; self.fx = []; self._victimAnim = null; if (!self._destroyed) self.set(next); resolve(); }
      var mover = self.pieces.find(function (p) { return p.sq === mv.from; });
      if (!mover || reduced) return done();
      var capSq = mv.flags === 'e' ? mv.to[0] + mv.from[1] : (mv.captured ? mv.to : null);
      var victim = capSq ? self.pieces.find(function (p) { return p.sq === capSq && p !== mover; }) : null;
      var a = sqXZ(mv.from), b = sqXZ(mv.to), items = [{ p: mover, x0: a[0], z0: a[1], x1: b[0], z1: b[1], hop: mover.type === 'n' ? 0.7 : (victim ? 0.28 : 0.08) }];
      if (mv.flags === 'k' || mv.flags === 'q') {
        var rank = mv.from[1], rf = (mv.flags === 'k' ? 'h' : 'a') + rank, rt = (mv.flags === 'k' ? 'f' : 'd') + rank;
        var rook = self.pieces.find(function (p) { return p.sq === rf; });
        if (rook) { var c = sqXZ(rf), d = sqXZ(rt); items.push({ p: rook, x0: c[0], z0: c[1], x1: d[0], z1: d[1], hop: 0.25 }); }
      }
      var rnd = MAT.engine.rng(seed >>> 0 || 1);
      var style = self.STYLES[(seed >>> 0) % self.STYLES.length];
      if (mv.flags === 'e') style = 'implode';
      if (mv.promotion) style = 'sparks';
      self.anim = { t0: performance.now(), dur: (victim ? 520 : 340)*(speed||1), items: items, victim: victim, hitAt: 0.78, hit: false, style: style, rnd: rnd, done: done };
      self.lastStyle = victim ? style : null;
      self._last = performance.now();
      self.draw();
      var tid = setTimeout(done, (victim ? 2600 : 900)*(speed||1)); self._timers.push(tid); /* vangnet */
      self.skipAnimation = done;
    });
  };
  Board.prototype.destroy = function () { this._destroyed = true; this._timers.forEach(clearTimeout); this._timers = []; if (this.skipAnimation) this.skipAnimation(); if (this._ro) this._ro.disconnect(); if (this.raf) cancelAnimationFrame(this.raf); var ext = this.gl && this.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); this.el.innerHTML = ''; };

  MAT.board3d = { create: function (el, opt) { return new Board(el, opt); }, _math: { mul: mul, inv: inv, xf: xf } };
})();
