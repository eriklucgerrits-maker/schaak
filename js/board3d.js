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

  var PBASE = [[0, 0], [0.255, 0], [0.262, 0.028], [0.245, 0.056], [0.19, 0.074], [0.17, 0.095]];
  var BASE = [[0, 0], [0.34, 0], [0.35, 0.035], [0.335, 0.07], [0.29, 0.09], [0.27, 0.115], [0.29, 0.14], [0.245, 0.17]];
  function pieceGeom(type) {
    var g = G(), pr;
    if (type === 'p') {
      /* pion: duidelijk kleinere voet dan de andere stukken, korte steel, kraagje en een grote ronde kop (hoogte ca. 0,64) */
      pr = PBASE.concat([[0.115, 0.15], [0.082, 0.25], [0.074, 0.31], [0.148, 0.328], [0.148, 0.352], [0.072, 0.372]]); arc(pr, 0, 0.5, 0.14, 0.14, -55, 90, 12); lathe(g, pr, 36);
    }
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
      /* loper: hoog en slank met een spitse mijter (ogief), een schuine snede en een knopje; hoogte ca. 0,95 */
      pr = BASE.concat([[0.2, 0.2], [0.125, 0.4], [0.115, 0.46], [0.2, 0.485], [0.2, 0.51], [0.115, 0.535], [0.15, 0.58], [0.168, 0.63], [0.158, 0.69], [0.128, 0.75], [0.09, 0.8], [0.048, 0.85], [0, 0.885]]); lathe(g, pr, 36);
      ball(g, 0, 0.905, 0, 0.04);
      box(g, 0.2, 0.02, 0.05, model(0, 0.7, 0.148, 0, 0, 0.72, 1));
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

  /* zwaard: lemmet (ruitvormige doorsnede met facetten, taps naar een punt), kruisstuk met knop, en een leren greep. Hef = oorsprong, lemmet langs +Y */
  function swordGeom() {
    var blade = G(), hilt = G(), grip = G();
    var secs = [[0.04, 0.05, 0.012], [0.3, 0.05, 0.012], [0.8, 0.042, 0.01], [1.05, 0.03, 0.008], [1.16, 0.014, 0.005]], tip = [0, 1.24, 0];
    function rg(y, w, t) { return [[w, y, 0], [0, y, t], [-w, y, 0], [0, y, -t]]; }
    function ftri(g, a, b, c, mid) { var n = norm(cross(sub(b, a), sub(c, a))), cen = [(a[0] + b[0] + c[0]) / 3 - mid[0], (a[1] + b[1] + c[1]) / 3 - mid[1], (a[2] + b[2] + c[2]) / 3 - mid[2]]; if (dot(n, cen) < 0) { var tt = b; b = c; c = tt; n = [-n[0], -n[1], -n[2]]; } tri(g, a, b, c, n, n, n); }
    for (var i = 0; i < secs.length - 1; i++) {
      var A = rg(secs[i][0], secs[i][1], secs[i][2]), B = rg(secs[i + 1][0], secs[i + 1][1], secs[i + 1][2]), mid = [0, (secs[i][0] + secs[i + 1][0]) / 2, 0];
      for (var k = 0; k < 4; k++) { var k2 = (k + 1) % 4; ftri(blade, A[k], A[k2], B[k2], mid); ftri(blade, A[k], B[k2], B[k], mid); }
    }
    var L = rg(secs[secs.length - 1][0], secs[secs.length - 1][1], secs[secs.length - 1][2]);
    for (k = 0; k < 4; k++) ftri(blade, L[k], L[(k + 1) % 4], tip, [0, 1.18, 0]);
    box(hilt, 0.36, 0.045, 0.075, model(0, 0.02, 0, 0, 0, 0, 1)); box(hilt, 0.06, 0.07, 0.09, model(0.18, 0.025, 0, 0, 0, 0, 1)); box(hilt, 0.06, 0.07, 0.09, model(-0.18, 0.025, 0, 0, 0, 0, 1));
    ball(hilt, 0, -0.34, 0, 0.055);
    lathe(grip, [[0, -0.31], [0.028, -0.31], [0.028, -0.005], [0, -0.005]], 14);
    return { blade: blade, hilt: hilt, grip: grip };
  }
  var VS = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uM;varying vec3 vN;varying vec3 vW;varying float vR;varying vec3 vL;' +
    'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=mat3(uM)*aN;vR=length(aP.xz);vL=aP;gl_Position=uVP*w;}';
  /* 0.9.2: snijvlakken (uCutA/uCutB in meshruimte, uCutN = aantal), een vaste kleur voor de binnenkant van de snede (uInner)
     en een gloeiende rand langs de snede. Zonder snijvlak (uCutN = 0) is dit exact de oude shader. */
  var FS = 'precision mediump float;uniform vec3 uC;uniform float uA;uniform float uSpec;uniform float uShin;uniform float uRim;uniform float uMode;uniform float uEmis;uniform vec3 uEye;' +
    'uniform vec4 uCutA;uniform vec4 uCutB;uniform float uCutN;uniform vec3 uInner;' +
    'varying vec3 vN;varying vec3 vW;varying float vR;varying vec3 vL;' +
    'void main(){' +
    'float cA=1.0;float cB=1.0;' +
    'if(uCutN>0.5){cA=dot(vL,uCutA.xyz)-uCutA.w;if(cA<0.0)discard;}' +
    'if(uCutN>1.5){cB=dot(vL,uCutB.xyz)-uCutB.w;if(cB<0.0)discard;}' +
    'if(uMode>1.5){float e=1.0-smoothstep(0.0,1.0,abs(vR-0.82)/0.18);gl_FragColor=vec4(uC,uA*e);return;}' +
    'if(uMode>0.5){float a=uA*(1.0-smoothstep(0.25,1.0,vR));gl_FragColor=vec4(uC,a);return;}' +
    'if(uMode<-0.5){gl_FragColor=vec4(uC,uA);return;}' +
    'if(uCutN>0.5&&!gl_FrontFacing){gl_FragColor=vec4(uInner*(0.62+0.38*smoothstep(-0.1,1.0,vL.y)),uA);return;}' +
    'vec3 N=normalize(vN);vec3 V=normalize(uEye-vW);if(dot(N,V)<0.0)N=-N;' +
    'vec3 L1=normalize(vec3(-0.45,1.0,0.55));vec3 L2=normalize(vec3(0.75,0.55,-0.6));' +
    'float d1=max(dot(N,L1),0.0);float d2=max(dot(N,L2),0.0);' +
    'vec3 hemi=mix(vec3(0.07,0.065,0.06),vec3(0.34,0.33,0.36),N.y*0.5+0.5);' +
    'vec3 col=uC*(hemi+d1*vec3(1.0,0.92,0.8)*0.92+d2*vec3(0.55,0.62,0.78)*0.32);' +
    'vec3 H=normalize(L1+V);float sp=pow(max(dot(N,H),0.0),uShin)*uSpec;vec3 H2=normalize(L2+V);sp+=pow(max(dot(N,H2),0.0),uShin)*uSpec*0.45;' +
    'float rim=pow(1.0-max(dot(N,V),0.0),3.0)*uRim;' +
    'col+=sp*vec3(1.0,0.95,0.88)+rim*vec3(0.85,0.6,0.27)+uC*uEmis;' +
    'if(uCutN>0.5){float e=1.0-smoothstep(0.0,0.022,cA);if(uCutN>1.5)e=max(e,1.0-smoothstep(0.0,0.022,cB));col+=uInner*e*1.15;}' +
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
    this.view = opt.view === 'top' ? 'top' : 'tilt'; this.yawOffset = 0; this.pitch = 55 * Math.PI / 180; this.distance = 15; this.design = 'obsidian'; this.orientation = 'w'; this.state = { pieces: [], targets: [], selected: null, last: null, check: null };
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
        if (gesture && self.view !== 'top') { self.yawOffset += dx*.009; self.pitch = Math.max(.36,Math.min(1.36,self.pitch+dy*.006)); self._camera(); self._labels(); self.draw(); }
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
    var u = this.u = {}; ['uVP', 'uM', 'uC', 'uA', 'uSpec', 'uShin', 'uRim', 'uMode', 'uEmis', 'uEye', 'uCutA', 'uCutB', 'uCutN', 'uInner'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });
    this.aP = gl.getAttribLocation(pr, 'aP'); this.aN = gl.getAttribLocation(pr, 'aN');
    var meshes = this.mesh = {}, self = this;
    function up(name, g) { var b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW); var b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW); meshes[name] = { p: b1, n: b2, count: g.p.length / 3 }; }
  'pnbrqk'.split('').forEach(function (t) { up(t, pieceGeom(t)); });
  var sw = swordGeom(); up('blade', sw.blade); up('hilt', sw.hilt); up('grip', sw.grip);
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
    var asp = this.cssW / this.cssH, el = this.view === 'top' ? 1.17 : this.pitch, d = this.distance, sgn = this.orientation === 'w' ? 1 : -1;
    var angle = (this.view === 'top' ? 0 : this.yawOffset) + (sgn < 0 ? Math.PI : 0); var eye = [Math.sin(angle)*Math.cos(el)*d, Math.sin(el)*d, Math.cos(angle)*Math.cos(el)*d];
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
        if (Math.hypot(px - p.x, pz - p.z) < (k < 3 ? 0.33 : 0.24) * (this.view === 'top' ? 0.9 : 1) && tt < bestT) { bestT = tt; best = p.sq; }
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
    gl.uniform1f(u.uCutN, o.cutN || 0);
    if (o.cutN) { gl.uniform4fv(u.uCutA, o.cutA); gl.uniform4fv(u.uCutB, o.cutB || o.cutA); gl.uniform3fv(u.uInner, o.inner || [1, 0.5, 0.2]); }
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
    if (this._duel) return this._frameDuel(performance.now());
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
    if (st.hint) { [st.hint.from, st.hint.to].forEach(function (sq, hi) { var xh = sqXZ(sq); this._draw1('box', boxM(xh[0], 0.065, xh[1], 1, 0.002, 1), [0.36, 0.84, 0.58], { mode: -1, a: hi ? 0.5 : 0.3 }); }, this); var xt2 = sqXZ(st.hint.to); this._draw1('ring', flatM(xt2[0], 0.072, xt2[1], 1), [0.5, 1, 0.7], { mode: -1, a: 0.95 }); }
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
    if (this.fx.length) { busy = true; this._fxStep(dt); }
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
  Board.prototype._fxStep = function (dt) {
    this.fx = this.fx.filter(function (f) {
        f.age += dt; if (f.age >= f.life) return false;
        var q = f.age / f.life;
        if (f.kind === 'shard') {
          f.vy -= (f.g != null ? f.g : (f.spark ? 4 : 9.5)) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
          f.rx += f.sx * dt; f.ry += f.sy * dt; f.rz += f.sz * dt;
          if (f.y < 0.08) { f.y = 0.08; f.vy = -f.vy * 0.28; f.vx *= 0.6; f.vz *= 0.6; f.sx *= 0.5; f.sz *= 0.5; }
          if (q > 0.62) f.s = f.s0 * (1 - (q - 0.62) / 0.38);
        } else if (f.kind === 'flash') { f.s = f.s0 + (f.s1 - f.s0) * ease(q); f.a = f.a0 * (1 - q); }
        else if (f.kind === 'halo') { f.s = f.s0 + (f.s1 - f.s0) * ease(q); f.a = f.a0 * (1 - q) * (1 - q); }
        return true;
      });
  };
  /* =====================================================================================================
     VECHTSCÈNE (0.9.2). Bij een slag verdwijnt het bord: je ziet alleen de twee stukken in een donkere arena.
     De camera gaat in de ogen van het slaande stuk (first person), het zwaard zwaait door het midden van het
     andere stuk en dat stuk wordt écht doorgesneden (snijvlak in de shader, de binnenkant is zichtbaar).
     Elke slag is anders: dwars, van boven, schuin, opwaarts of een kruisslag (vier delen). Alleen beeld: de zet
     zelf en de server blijven ongemoeid.
     ===================================================================================================== */
  var PH = { p: 0.64, n: 0.8, b: 0.945, r: 0.84, q: 1.03, k: 1.16 };   /* hoogte van elk stuk (meshruimte) */
  var DS = 1.15, DD = 2.0, SW = 1.3;                                           /* schaal van de stukken, afstand tussen de twee */
  /* st = hoek (graden) waar het zwaard begint, gemeten vanuit het midden van het beeld: 0 = rechts, 90 = boven, 180 = links */
  var CUTS = [
      { id: 'dwars', label: 'DWARSSLAG', st: [0] },
      { id: 'kloof', label: 'KLOOF', st: [90] },
      { id: 'schuinL', label: 'SCHOUDERHOUW', st: [140] },
      { id: 'schuinR', label: 'SCHUINE HOUW', st: [40] },
      { id: 'opwaarts', label: 'OPWAARTSE HOUW', st: [-140] },
      { id: 'kruis', label: 'KRUISSLAG', st: [40, 140] },
      { id: 'kop', label: 'ONTHOOFDING', st: [0], y: 0.8, heavy: true }
    ];
    /* 0.9.4: elk stuk heeft zijn eigen houw (geen toeval meer): pion schuin, paard dwars door het middel, loper schuin van schouder naar heup,
       toren recht van boven, dame een kruisslag, koning een zware klap door de nek (onthoofding). */
    var CUT_BY = { p: 'schuinR', n: 'dwars', b: 'schuinL', r: 'kloof', q: 'kruis', k: 'kop' };
    function cutFor(vt) { var id = CUT_BY[vt] || 'dwars', k; for (k = 0; k < CUTS.length; k++) if (CUTS[k].id === id) return CUTS[k]; return CUTS[0]; }
  function vadd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vmul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function vlerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function m3ry(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function m3mul(A, B) { var o = [], r, c; for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; }
  function m3v(A, v) { return [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]]; }
  function m3t(A) { return [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]]; }
  function m3axis(w, ang) { var x = w[0], y = w[1], z = w[2], c = Math.cos(ang), s = Math.sin(ang), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; }
  /* meshruimte -> wereld voor een deel van het stuk (c = draaipunt in meshruimte) */
  function partM(p, face, c) {
    var Rt = m3mul(p.R, m3ry(face)), cc = m3v(Rt, c);
    return [Rt[0] * DS, Rt[3] * DS, Rt[6] * DS, 0, Rt[1] * DS, Rt[4] * DS, Rt[7] * DS, 0, Rt[2] * DS, Rt[5] * DS, Rt[8] * DS, 0, p.pos[0] - DS * cc[0], p.pos[1] - DS * cc[1], p.pos[2] - DS * cc[2], 1];
  }
  /* wereldvlak (normaal nw, door punt Cw) -> meshruimte van dit deel */
  function planeFor(p, face, nw, Cw, c) {
    var RtT = m3t(m3mul(p.R, m3ry(face))), nm = m3v(RtT, nw), pm = vadd(c, vmul(m3v(RtT, sub(Cw, p.pos)), 1 / DS));
    return { n: nm, d: dot(nm, pm) };
  }
  Board.prototype._mat = function (color) {
    return this.design === 'marble' ? (color === 'w' ? { c: [.96, .95, .92], spec: .55, shin: 60, rim: .1 } : { c: [.22, .26, .30], spec: .65, shin: 45, rim: .15 }) :
      this.design === 'royal' ? (color === 'w' ? { c: [.94, .77, .43], spec: .9, shin: 85, rim: .32 } : { c: [.12, .21, .32], spec: .9, shin: 80, rim: .5 }) : (color === 'w' ? MAT_IVORY : MAT_OBS);
  };
  /* camera op tijdstip ts (scènetijd in seconden) */
  function duelCam(D, ts) {
    var W0 = { E: [3.7, 0.95, 1.0], T: [0, 0.44, 1.0], fov: 52 };
    var out = { E: null, T: null, fov: 54 };
    var Ed = vadd(D.E1, vmul(D.f, 0.2 * sm((ts - 1.15) / 2.2)));
    if (ts < 0.7) { out.E = vlerp(W0.E, W0.T, 0.1 * (ts / 0.7)); out.T = W0.T; out.fov = W0.fov; }
    else if (ts < 1.15) { var k = sm((ts - 0.7) / 0.45), E0 = vlerp(W0.E, W0.T, 0.1); out.E = vlerp(E0, D.E1, k); out.T = vlerp(W0.T, D.Cw, k); out.fov = W0.fov + (54 - W0.fov) * k; }
    else if (ts < D.tOut) { out.E = Ed; out.T = D.Cw; out.fov = 54; }
    else { var k2 = sm((ts - D.tOut) / 0.75); out.E = vlerp(Ed, [3.7, 1.4, 1.0], k2); out.T = vlerp(D.Cw, [0, 0.36, 1.0], k2); out.fov = 54 + (52 - 54) * k2; }
    return out;
  }
  /* zwaard: stand op tijdstip ts. s loopt van +1 (begin van de slag) naar -1 (einde); het lemmet blijft in het snijvlak */
  function swordPose(D, ts, sOverride, idx) {
    var st = D.strikes, cur = -1, k;
    for (k = 0; k < st.length; k++) if (st[k].ts != null && ts >= st[k].ts) cur = k;
    var raise = 1 - sm((ts - 1.0) / 0.5);
    if (D.tOut < 99 && ts > D.tOut - 0.2) raise = Math.max(raise, sm((ts - (D.tOut - 0.2)) / 0.25));
    function pose(S, sv) {
      /* de hand: rechtsonder, net voor de camera; het lemmet wijst naar een punt op de slaglijn (door het midden van het stuk, langs de snederichting) */
      var Hc = vadd(vadd(vadd(D.E1, vmul(D.f, 1.05)), vmul(D.r, 0.3)), vmul(D.u, -0.3 - raise * 0.95));
      var Tg = vadd(D.Cw, vmul(S.d, sv * 0.95));
      return { H: Hc, b: norm(sub(Tg, Hc)), n: S.n };
    }
    if (sOverride != null) return pose(st[idx != null ? idx : Math.max(0, cur)], sOverride);
    if (cur < 0) return pose(st[0], 1);
    var S = st[cur], end = S.ts + S.dur;
    if (ts <= end) { var pr = (ts - S.ts) / S.dur, e = pr < 0.5 ? 4 * pr * pr * pr : 1 - Math.pow(-2 * pr + 2, 3) / 2; return pose(S, 1 - 2 * e); }
    if (cur + 1 < st.length) {
      var N = st[cur + 1], gap = N.ts != null ? Math.max(0.3, N.ts - end) : 0.45, w = sm((ts - end) / gap), A = pose(S, -1), B = pose(N, 1);
      return { H: vlerp(A.H, B.H, w), b: norm(vlerp(A.b, B.b, w)), n: norm(vlerp(A.n, B.n, w)) };
    }
    return pose(S, -1);
  }
  function swordM(po) { var b = norm(po.b), nb = norm(sub(po.n, vmul(b, dot(po.n, b)))), w = norm(cross(nb, b)), z = cross(w, b); return [w[0] * SW, w[1] * SW, w[2] * SW, 0, b[0] * SW, b[1] * SW, b[2] * SW, 0, z[0] * SW, z[1] * SW, z[2] * SW, 0, po.H[0], po.H[1], po.H[2], 1]; }

  Board.prototype._startDuel = function (mover, victim, mv, seed, speed, rnd, done) {
    var self = this, vt = victim.type, at = mover.type;
    var cut = cutFor(vt), cy = cut.y || 0.5;
    var Hv = PH[vt] * DS, Ha = PH[at] * DS, yc = Hv * cy, faceV = vt === 'n' ? Math.PI : 0, faceA = 0;
    var Ap = [0, 0, DD], cM = [0, PH[vt] * cy, 0], Cw = [0, yc, 0], E1 = [0, Math.max(0.5, Ha * 0.9), DD + 0.12];
    var f = norm(sub(Cw, E1)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    var strikes = cut.st.map(function (deg) {
      var th = deg * Math.PI / 180;
      return { d: vadd(vmul(r, Math.cos(th)), vmul(u, Math.sin(th))), n: vadd(vmul(r, -Math.sin(th)), vmul(u, Math.cos(th))), ts: null, dur: 0.36, hit: false, hitTs: null };
    });
    strikes[0].ts = 1.6;
    /* punten rond het stuk waarmee de grond wordt geraakt (meshruimte) */
    var pts = [], lv = [[0.02, 0.33], [0.2 * PH[vt], 0.22], [0.5 * PH[vt], 0.16], [0.8 * PH[vt], 0.14], [0.97 * PH[vt], 0.08]], i, j, m;
    for (i = 0; i < lv.length; i++) { pts.push([0, lv[i][0], 0]); for (m = 1; m <= 2; m++) for (j = 0; j < 16; j++) pts.push([Math.cos(j * 0.3927) * lv[i][1] * m / 2, lv[i][0], Math.sin(j * 0.3927) * lv[i][1] * m / 2]); }
    var D = this._duel = { speed: speed || 1, ts: 0, realT: 0, last: performance.now(), hitRealT: null, shake: 0, glint: 0, over: false, done: done, rnd: rnd, cut: cut, heavy: !!cut.heavy, vt: vt, at: at, color: victim.color, acolor: mover.color,
      faceV: faceV, faceA: faceA, Ap: Ap, cM: cM, Cw: Cw, E1: E1, f: f, r: r, u: u, Dh: 1.1, strikes: strikes, tOut: 1e9, attVis: 1, pts: pts, ended: false,
      parts: [{ planes: [], pos: vadd([0, 0, 0], vmul(m3v(m3ry(faceV), cM), DS)), R: [1, 0, 0, 0, 1, 0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] }] };
    this.anim = null; this.fx = []; this._victimAnim = null;
    this.labels.style.visibility = 'hidden';
    var el = this._cine; if (el) { var nm = el.querySelector('.cine2-name'); if (nm) nm.textContent = cut.label; }
    for (i = 0; i < 26; i++) this.fx.push({ kind: 'shard', spark: true, color: 'w', g: -0.05, x: (rnd() - 0.5) * 4.2, y: 0.1 + rnd() * 1.6, z: (rnd() - 0.2) * 3.2, vx: (rnd() - 0.5) * 0.12, vy: (rnd() - 0.4) * 0.1, vz: (rnd() - 0.5) * 0.12, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, s: 0.016 + rnd() * 0.016, s0: 0.03, age: 0, life: 99 });
    this.draw();
  };
  Board.prototype._duelHit = function (i) {
    var D = this._duel, S = D.strikes[i], self = this, last = i === D.strikes.length - 1, el = this._cine, rnd = D.rnd;
    S.hit = true; S.hitTs = D.ts; D.hitRealT = D.realT; D.shake = D.heavy ? 0.12 : (last ? 0.075 : 0.05); D.glint = 1;
    if (i + 1 < D.strikes.length) D.strikes[i + 1].ts = D.ts + 0.45; else D.tOut = D.ts + 0.7;
    var nw = S.n, dw = S.d, np = [], up3 = [0, 1, 0];
    D.parts.forEach(function (p) {
      var pl = planeFor(p, D.faceV, nw, D.Cw, D.cM);
      [1, -1].forEach(function (sg) {
        var vn = last ? 1.4 : 0.3, vd = last ? 1.1 : 0.2, q = { planes: p.planes.concat([{ n: vmul(pl.n, sg), d: pl.d * sg }]), pos: p.pos.slice(), R: p.R.slice(), w: p.w.slice() };
        q.v = vadd(p.v, vadd(vmul(nw, sg * vn), vmul(dw, -vd * (sg > 0 ? 1 : 0.45)))); q.v[1] += last ? 1.1 : 0.15;
        var m = Math.abs(nw[1]) > 0.85 ? (sg > 0 ? vmul(dw, -1) : [0, 0, 0]) : [nw[0] * sg, 0, nw[2] * sg], ml = Math.hypot(m[0], m[1], m[2]);
        if (ml > 1e-4) { var ax = cross(up3, vmul(m, 1 / ml)), al = Math.hypot(ax[0], ax[1], ax[2]) || 1; q.w = vadd(q.w, vmul(ax, (last ? 2.5 : 0.6) / al)); }
        np.push(q);
      });
    });
    D.parts = np;
    for (var k = 0, kn = D.heavy ? 130 : 70; k < kn; k++) {
      var a = (rnd() - 0.5) * 0.7, b = (rnd() - 0.5) * 0.4, sg2 = rnd() < 0.5 ? 1 : -1, sp = 0.8 + rnd() * 2.6, s0 = 0.02 + rnd() * 0.03;
      var pos = vadd(D.Cw, vadd(vmul(dw, a), vmul(D.f, b))), vel = vadd(vmul(nw, sg2 * sp * 0.7), vadd(vmul(dw, -sp * 0.5 * (rnd() - 0.2)), [0, 0.8 + rnd() * 1.6, 0]));
      this.fx.push({ kind: 'shard', spark: true, color: 'w', g: 3.2, x: pos[0], y: pos[1], z: pos[2], vx: vel[0], vy: vel[1], vz: vel[2], rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, sx: 9, sy: 9, sz: 9, s: s0, s0: s0, age: 0, life: 0.7 + rnd() * 0.7 });
    }
    if (el) { el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 140); }
    if (MAT.cinematic && MAT.cinematic.hit) MAT.cinematic.hit();
  };
  Board.prototype._duelStep = function (dt) {
    var D = this._duel, k, i;
    D.ts += dt;
    for (k = 0; k < D.strikes.length; k++) { var S = D.strikes[k]; if (!S.hit && S.ts != null && D.ts >= S.ts + S.dur * 0.5) this._duelHit(k); }
    /* stukken */
    D.parts.forEach(function (p) {
      if (!p.planes.length) return;   /* het nog heile stuk blijft staan; pas losse delen vallen */
      p.v[1] -= 9.2 * dt; p.pos = vadd(p.pos, vmul(p.v, dt));
      var wl = Math.hypot(p.w[0], p.w[1], p.w[2]); if (wl > 1e-4) p.R = m3mul(m3axis(vmul(p.w, 1 / wl), wl * dt), p.R);
      var Rt = m3mul(p.R, m3ry(D.faceV)), minY = 1e9, j, pm, ok, q, W;
      for (i = 0; i < D.pts.length; i++) {
        pm = D.pts[i]; ok = true; for (q = 0; q < p.planes.length; q++) if (dot(pm, p.planes[q].n) - p.planes[q].d < -0.03) { ok = false; break; }
        if (!ok) continue; W = m3v(Rt, sub(pm, D.cM)); minY = Math.min(minY, p.pos[1] + DS * W[1]);
      }
      if (minY > 1e8) minY = p.pos[1] - 0.12;   /* geen meetpunt in dit deel: het draaipunt zelf als laagste punt */
      if (minY < 0) {
        p.pos[1] -= minY;
        if (p.v[1] < 0) { p.v[1] = -p.v[1] * 0.2; p.v[0] *= 0.7; p.v[2] *= 0.7; p.w = vmul(p.w, 0.55); }
        if (Math.abs(p.v[1]) < 0.6) p.v[1] = 0;
        var damp = Math.pow(0.03, dt); p.v[0] *= damp; p.v[2] *= damp; p.w = vmul(p.w, Math.pow(0.08, dt));
      }
    });
    this._fxStep(dt);
    D.shake *= Math.pow(0.004, dt); D.glint *= Math.pow(0.02, dt);
    var ts = D.ts; D.attVis = ts < 0.8 ? 1 : ts < 1.1 ? 1 - sm((ts - 0.8) / 0.3) : (D.tOut < 99 ? sm((ts - (D.tOut + 0.3)) / 0.35) : 0);
    var el = this._cine;
    if (D.tOut < 99 && ts > D.tOut + 0.85 && el && !D.ended) { D.ended = true; el.classList.add('end'); }
    if (D.tOut < 99 && ts >= D.tOut + 1.15) { D.over = true; D.done(); }
  };
  Board.prototype._frameDuel = function (now) {
    var D = this._duel; if (!D || D.over) return;
    var gl = this.gl, u = this.u, dtReal = Math.min(0.08, Math.max(0, (now - D.last) / 1000)); D.last = now;
    if (this._fixedDt != null) dtReal = this._fixedDt;
    D.realT += dtReal;
    var slow = 1; if (D.hitRealT != null) { var rt = D.realT - D.hitRealT, hs = D.heavy ? 1.7 : 1; slow = rt < 0.1 * hs ? 0.07 : rt < 0.42 * hs ? 0.07 + 0.93 * sm((rt - 0.1 * hs) / (0.32 * hs)) : 1; }
    this._duelStep(this._duelHold ? 0 : dtReal * slow / D.speed);
    if (D.over) return;
    var asp = this.cssW / this.cssH, cam = duelCam(D, D.ts), fov = cam.fov * Math.PI / 180 * (asp < 1 ? 1 + (1 - asp) * 0.32 : 1), E = cam.E.slice();
    if (D.shake > 0.002) { E[0] += (Math.random() - 0.5) * D.shake; E[1] += (Math.random() - 0.5) * D.shake; E[2] += (Math.random() - 0.5) * D.shake; }
    var VP = mul(persp(fov, asp, 0.05, 40), lookAt(E, cam.T, [0, 1, 0]));
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(0.012, 0.011, 0.014, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, E);
    gl.disable(gl.BLEND); gl.depthMask(true);
    var i, e, mtV = this._mat(D.color), mtA = this._mat(D.acolor), inner = D.color === 'w' ? [0.98, 0.74, 0.42] : [1.0, 0.42, 0.12];
    this._draw1('box', boxM(0, -0.06, 0, 18, 0.12, 18), [0.06, 0.055, 0.06], { spec: 0.7, shin: 60, rim: 0.1 });
    if (D.attVis > 0.01) this._draw1(D.at, model(D.Ap[0], 0, D.Ap[2], 0, D.faceA, 0, DS * D.attVis), mtA.c, { spec: mtA.spec, shin: mtA.shin, rim: mtA.rim });
    for (i = 0; i < D.parts.length; i++) {
      var p = D.parts[i], o = { spec: mtV.spec, shin: mtV.shin, rim: mtV.rim, inner: inner };
      if (p.planes.length) { o.cutN = p.planes.length; o.cutA = [p.planes[0].n[0], p.planes[0].n[1], p.planes[0].n[2], p.planes[0].d]; if (p.planes[1]) o.cutB = [p.planes[1].n[0], p.planes[1].n[1], p.planes[1].n[2], p.planes[1].d]; }
      this._draw1(D.vt, partM(p, D.faceV, D.cM), mtV.c, o);
    }
    var po = swordPose(D, D.ts);
    if (D.ts > 0.9 && !(D.tOut < 99 && D.ts > D.tOut + 0.08)) {
      var SM = swordM(po), gl1 = D.glint * 0.5;
      this._draw1('blade', SM, [0.74, 0.77, 0.84], { spec: 0.95, shin: 90, rim: 0.9, emis: gl1 });
      this._draw1('hilt', SM, [0.9, 0.66, 0.26], { spec: 1.2, shin: 70, rim: 0.4 });
      this._draw1('grip', SM, [0.1, 0.08, 0.09], { spec: 0.3, shin: 20, rim: 0.2 });
    }
    for (i = 0; i < this.fx.length; i++) {
      e = this.fx[i]; if (e.kind !== 'shard') continue;
      this._draw1('shard', model(e.x, e.y, e.z, e.rx, e.ry, e.rz, e.s), AMBER, { emis: 0.9, mode: -1 });
    }
    /* doorzichtige lagen: lichtplas, schaduwen, zwaardspoor */
    gl.enable(gl.BLEND); gl.depthMask(false);
    this._draw1('disc', flatM(0, 0.004, 0, 2.1), [1, 0.78, 0.46], { mode: 1, a: 0.36 });
    this._draw1('disc', flatM(D.Ap[0], 0.004, D.Ap[2], 1.5), [1, 0.78, 0.46], { mode: 1, a: 0.2 });
    this._draw1('halo', flatM(0, 0.006, 0, 1.55 + 0.05 * Math.sin(D.ts * 3)), AMBER, { mode: 2, a: 0.3 });
    if (D.attVis > 0.01) this._draw1('disc', flatM(D.Ap[0] + 0.05, 0.007, D.Ap[2] + 0.05, 0.42 * DS * D.attVis), [0, 0, 0], { mode: 1, a: 0.55 });
    for (i = 0; i < D.parts.length; i++) { var pp = D.parts[i], h = Math.max(0, pp.pos[1]); this._draw1('disc', flatM(pp.pos[0] + 0.05, 0.007, pp.pos[2] + 0.05, 0.4 * DS), [0, 0, 0], { mode: 1, a: 0.5 * Math.max(0, 1 - h * 0.7) }); }
    var Sx = null, k; for (k = 0; k < D.strikes.length; k++) if (D.strikes[k].ts != null && D.ts >= D.strikes[k].ts && D.ts <= D.strikes[k].ts + D.strikes[k].dur + 0.1) Sx = D.strikes[k];
    if (Sx) {
      var pr = (D.ts - Sx.ts) / Sx.dur;
      for (k = 1; k <= 7; k++) { var pr2 = pr - k * 0.045; if (pr2 < 0 || pr2 > 1) continue; var e2 = pr2 < 0.5 ? 4 * pr2 * pr2 * pr2 : 1 - Math.pow(-2 * pr2 + 2, 3) / 2, pz = swordPose(D, D.ts, 1 - 2 * e2, D.strikes.indexOf(Sx)); this._draw1('blade', swordM(pz), [1, 0.92, 0.7], { mode: -1, a: 0.34 * (1 - k / 8) }); }
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    this.draw();
  };
  Board.prototype.STYLES = ['shatter', 'implode', 'sink', 'split', 'melt', 'dust', 'cubes', 'sparks'];
  /* mv: {from,to,flags,captured,color}; next: nieuwe state. Resolve na afloop (altijd, ook als tab verborgen is). */
  Board.prototype.animateMove = function (mv, next, seed, speed) {
    var self = this;
    return new Promise(function (resolve) {
      if (self.failed || self._destroyed) { if (!self._destroyed) self.set(next); return resolve(); }
      var finished = false, originalDistance = self.distance;
      if (mv.captured && !reduced && !self._cine) { self.distance=Math.max(10,self.distance*.83);self._camera();self._labels(); }
      function done() { if (finished) return; finished = true; self.skipAnimation = null; self.distance=originalDistance; if(!self._destroyed && !self.failed){self._camera();self._labels();} self.anim = null; self.fx = []; self._victimAnim = null; self._duel = null; self._cine = null; if (!self._destroyed && !self.failed) self.labels.style.visibility = ''; if (!self._destroyed) self.set(next); resolve(); }
      var mover = self.pieces.find(function (p) { return p.sq === mv.from; });
      if (!mover || reduced) return done();
      var capSq = mv.flags === 'e' ? mv.to[0] + mv.from[1] : (mv.captured ? mv.to : null);
      var victim = capSq ? self.pieces.find(function (p) { return p.sq === capSq && p !== mover; }) : null;
      if (victim && self._cine) {
        /* vechtscène: het bord verdwijnt, de camera gaat in de ogen van het slaande stuk */
        self._startDuel(mover, victim, mv, seed, speed || 1, MAT.engine.rng(seed >>> 0 || 1), done);
        var tid0 = setTimeout(done, 12000 * (speed || 1)); self._timers.push(tid0); self.skipAnimation = done; return;
      }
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
