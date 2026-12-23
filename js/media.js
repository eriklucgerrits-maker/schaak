/* MAT media.js – foto's slim verkleinen en comprimeren voor de chat.
   Doel: maximaal ~190 KB per foto (server accepteert tot 400.000 tekens), langste zijde maximaal 1280 px, JPEG, met een piepkleine miniatuur
   (voor het wazige voorbeeld terwijl de foto laadt). Draait volledig op het toestel: de originele foto verlaat je toestel nooit. */
(function () {
  'use strict';
  var MAT = window.MAT = window.MAT || {};
  var TARGET = 260000;            /* tekens in de data-URL (ongeveer 190 KB aan bytes) */
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); res(im); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('unreadable')); };
      im.src = u;
    });
  }
  function toBitmap(file) {
    if (window.createImageBitmap) { return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImg(file); }); }
    return viaImg(file);
  }
  function dims(src) { return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; }
  function render(src, w, h, q) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    return c.toDataURL('image/jpeg', q);
  }
  function fit(w, h, max) { var s = Math.min(1, max / Math.max(w, h)); return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) }; }
  /* compress(file, {max: 1280, target: 260000}) -> {data, thumb, w, h, bytes, before, after, steps} */
  function compress(file, opt) {
    opt = opt || {}; var max = opt.max || 1280, target = opt.target || TARGET;
    if (!file || (file.type && file.type.indexOf('image/') !== 0)) return Promise.reject(Object.assign(new Error('not_image'), { code: 'not_image' }));
    return toBitmap(file).then(function (src) {
      var d = dims(src), side = max, out = null, steps = 0;
      if (!d.w || !d.h) throw Object.assign(new Error('empty'), { code: 'format' });
      while (side >= 480) {
        var f = fit(d.w, d.h, side);
        for (var q = 0.8; q >= 0.44; q -= 0.07) { steps++; var data = render(src, f.w, f.h, q); out = { data: data, w: f.w, h: f.h }; if (data.length <= target) break; }
        if (out.data.length <= target) break; side = Math.round(side * 0.8);
      }
      var tf = fit(d.w, d.h, 32), thumb = render(src, tf.w, tf.h, 0.5);
      if (src.close) { try { src.close(); } catch (e) {} }
      if (out.data.indexOf('data:image/jpeg;base64,/9j/') !== 0) throw Object.assign(new Error('format'), { code: 'format' });
      return { data: out.data, thumb: thumb, w: out.w, h: out.h, bytes: Math.round(out.data.length * 0.75), before: file.size || 0, after: Math.round(out.data.length * 0.75), steps: steps };
    });
  }
  function human(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  MAT.media = { compress: compress, human: human, TARGET: TARGET };
})();
