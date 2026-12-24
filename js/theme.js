/* HEEO thema: Dag/Nacht/Automatisch + accentkleur (vaste kleuren en een eigen kleur). Staat in <head> zodat er geen flits is.
   De eerste vijf accenten (amber, cyan, violet, emerald, rose) staan in neo.css. De nieuwe en de eigen kleur worden hier uitgerekend en als variabelen op <html> gezet.
   Elke kleur wordt zo bijgesteld dat tekst in de accentkleur en tekst op een accentknop goed leesbaar blijft, in Dag en in Nacht. */
(function () {
  'use strict';
  var KEY = 'mat.theme', AK = 'mat.accent', CK = 'mat.accent.hex';
  var OLD = ['amber', 'cyan', 'violet', 'emerald', 'rose'];
  /* nieuwe accenten: [id, kleur] */
  var NEW = [['blue', '#4f8dff'], ['indigo', '#7b83ff'], ['teal', '#22c1b0'], ['mint', '#6ee7b7'], ['lime', '#a3e635'], ['orange', '#ff8a3d'], ['coral', '#ff6f61'], ['magenta', '#e255c9']];
  var ACC = OLD.concat(NEW.map(function (n) { return n[0]; }), ['custom']);
  var HEX = {}; NEW.forEach(function (n) { HEX[n[0]] = n[1]; });
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var BG = { dark: '#09090b', light: '#f3f1ec' };

  /* ---------- kleurrekenen ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function parse(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); if (!/^[0-9a-fA-F]{6}$/.test(h)) return null; return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function hex(c) { return '#' + c.map(function (v) { v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function contrast(a, b) { var x = lum(a), y = lum(b), hi = Math.max(x, y), lo = Math.min(x, y); return (hi + 0.05) / (lo + 0.05); }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
  /* trek de kleur naar wit (lichter) of zwart (donkerder) tot het contrast met de achtergrond groot genoeg is */
  function ensure(c, bg, min, toward) { var k = 0, x = c; while (contrast(x, bg) < min && k < 40) { k++; x = mix(c, toward, k / 40); } return x; }

  /* geeft de variabelen voor een basiskleur, voor een thema ("dark" of "light") */
  function vars(base, theme) {
    var b = parse(base) || parse('#e0a14c'), W = [255, 255, 255], K = [0, 0, 0], bgc = parse(BG[theme]), amber, amber2, ink, v = {};
    if (theme === 'dark') {
      amber = ensure(b, bgc, 3, W);                                       /* de knopkleur moet tegen de donkere achtergrond opvallen */
      amber2 = ensure(mix(amber, W, 0.42), bgc, 7, W);                    /* tekst in de accentkleur: duidelijk lichter */
    } else {
      amber = lum(b) > 0.62 ? mix(b, K, 0.12) : b;
      amber2 = ensure(mix(amber, K, 0.42), bgc, 5.5, K);                  /* tekst op licht: donkerder */
    }
    ink = contrast(amber, [18, 14, 8]) >= contrast(amber, W) ? [18, 14, 8] : W;        /* tekst op een accentknop: donker of wit, wat het best leest */
    v['--amber'] = hex(amber); v['--amber2'] = hex(amber2); v['--amber-ink'] = hex(ink);
    v['--amber-soft'] = rgba(amber, theme === 'dark' ? 0.17 : 0.16); v['--glow1'] = rgba(amber, theme === 'dark' ? 0.27 : 0.3);
    v['--read-on-accent'] = lum(amber) > 0.34 ? '#0b4fb5' : '#ffffff';
    return v;
  }
  var NAMES = ['--amber', '--amber2', '--amber-ink', '--amber-soft', '--glow1', '--read-on-accent'];

  function pref() { try { var v = localStorage.getItem(KEY); return v === 'day' || v === 'night' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function resolved(p) { return p === 'day' ? 'light' : p === 'night' ? 'dark' : (mq && mq.matches ? 'light' : 'dark'); }
  function accent() { try { var a = localStorage.getItem(AK); return ACC.indexOf(a) >= 0 ? a : 'amber'; } catch (e) { return 'amber'; } }
  function customHex() { try { var h = localStorage.getItem(CK); return parse(h) ? '#' + String(h).replace('#', '').toLowerCase() : '#e0a14c'; } catch (e) { return '#e0a14c'; } }
  function baseOf(a) { return a === 'custom' ? customHex() : HEX[a] || null; }
  function apply() {
    var r = resolved(pref()), a = accent(), el = document.documentElement, base = baseOf(a), i, v;
    el.setAttribute('data-theme', r);
    if (a === 'amber') el.removeAttribute('data-accent'); else el.setAttribute('data-accent', a);
    for (i = 0; i < NAMES.length; i++) el.style.removeProperty(NAMES[i]);
    if (base) { v = vars(base, r); for (i = 0; i < NAMES.length; i++) el.style.setProperty(NAMES[i], v[NAMES[i]]); }
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', r === 'light' ? '#f3f1ec' : '#09090b');
    document.dispatchEvent(new CustomEvent('heeo-look'));
  }
  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', apply); else if (mq && mq.addListener) mq.addListener(apply);
  window.MAT = window.MAT || {};
  window.MAT.theme = { get: pref, resolved: function () { return resolved(pref()); }, set: function (v) { try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v === 'day' ? 'day' : 'night'); } catch (e) {} apply(); } };
  window.MAT.accent = {
    get: accent, list: ACC, hex: function (a) { return baseOf(a || accent()); }, custom: customHex,
    set: function (v) { try { if (v === 'amber' || ACC.indexOf(v) < 0) localStorage.removeItem(AK); else localStorage.setItem(AK, v); } catch (e) {} apply(); },
    /* een eigen kleur kiezen (#rrggbb); ongeldige invoer wordt genegeerd */
    setCustom: function (h) { var c = parse(h); if (!c) return false; try { localStorage.setItem(CK, hex(c)); localStorage.setItem(AK, 'custom'); } catch (e) {} apply(); return true; },
    _vars: vars, _contrast: contrast, _parse: parse, _lum: lum
  };
})();
