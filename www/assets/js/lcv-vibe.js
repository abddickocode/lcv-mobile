/*
 * lcv-vibe.js - degrade bleu/rouge applique aux icones iconsax sombres.
 * Les icones claires (blanches sur fond colore, en-tete) restent inchangees.
 * Autonome : aucune dependance, ne modifie pas iconsax-icon.js. Sans ce script la page reste utilisable (icones unies).
 */
(function () {
  'use strict';
  if (window.__lcvVibe) { return; }
  window.__lcvVibe = true;

  function addDefs() {
    if (document.getElementById('lcvGradHost')) { return; }
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('id', 'lcvGradHost');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    svg.innerHTML = '<defs><linearGradient id="lcvGrad" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">' +
      '<stop offset="0" stop-color="#003153"/><stop offset=".55" stop-color="#1e6bff"/><stop offset="1" stop-color="#ff3939"/></linearGradient></defs>';
    (document.body || document.documentElement).appendChild(svg);
  }

  function brightness(css) {
    var m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/.exec(css || '');
    if (!m) { return null; }
    if (m[4] !== undefined && parseFloat(m[4]) < 0.2) { return null; }
    return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) / 255;
  }

  function mark(el) {
    var p = el.querySelector('svg [stroke], svg [fill]');
    if (!p) { return; }
    var cs = getComputedStyle(p);
    var col = cs.stroke && cs.stroke !== 'none' && cs.stroke.indexOf('url') !== 0 ? cs.stroke : cs.fill;
    if (!col || col === 'none' || col.indexOf('url') === 0) { return; }
    var b = brightness(col);
    if (b === null) { return; }
    if (b < 0.30) { el.setAttribute('data-lcvg', '1'); } else { el.removeAttribute('data-lcvg'); }
  }

  var queue = new Set(), scheduled = false;
  function flush() {
    scheduled = false;
    queue.forEach(function (el) { try { mark(el); } catch (e) { /* ignore */ } });
    queue.clear();
  }
  function schedule(el) {
    queue.add(el);
    if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush); }
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) { return; }
    if (root.classList && root.classList.contains('iconsax')) { schedule(root); }
    var list = root.querySelectorAll ? root.querySelectorAll('.iconsax') : [];
    for (var i = 0; i < list.length; i++) { schedule(list[i]); }
  }

  function start() {
    addDefs();
    scan(document.body);
    var mo = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'childList') {
          for (var j = 0; j < r.addedNodes.length; j++) {
            var n = r.addedNodes[j];
            if (n.nodeType !== 1) { continue; }
            if (n.tagName && n.tagName.toLowerCase() === 'svg' && n.parentNode) { scan(n.parentNode); } else { scan(n); }
          }
        } else if (r.type === 'attributes' && r.target.classList && r.target.classList.contains('iconsax')) { schedule(r.target); }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();


/*
 * Garde boutique : dans les applications Android et iOS, les achats numeriques (abonnements, mises en avant,
 * recharges) sont masques, conformement aux regles de Google Play et de l'App Store. Sur le site web, rien ne change.
 * Pour garder ces achats sur Android, retirer 'android' de la liste ci-dessous.
 */
(function () {
  'use strict';
  var HIDE_ON = ['ios', 'android'];
  var platform = 'web';
  try { if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') { platform = window.Capacitor.getPlatform(); } } catch (e) {}
  if (HIDE_ON.indexOf(platform) === -1) { return; }

  var st = document.createElement('style');
  st.textContent = 'a[href^="boosts.html"],a[href^="subscription.html"],a[href^="topup.html"],' +
    '[onclick*="boosts.html"],[onclick*="subscription.html"],[onclick*="topup.html"]{display:none!important}';
  (document.head || document.documentElement).appendChild(st);

  if (/(^|\/)(boosts|subscription|topup)\.html$/i.test(window.location.pathname)) {
    var render = function () {
      document.body.innerHTML = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:\'BR Hendrix\',-apple-system,Roboto,Arial,sans-serif;background:#f5f7f9;color:#1c2630">' +
        '<div style="max-width:420px"><h1 style="font-size:22px;margin:0 0 10px;color:#003153">Non disponible</h1>' +
        '<p style="margin:0 0 20px;line-height:1.6">Cette fonctionnalité n\'est pas disponible dans l\'application mobile.</p>' +
        '<button type="button" id="lcvGuardBack" style="min-height:48px;padding:0 24px;border:0;border-radius:12px;background:#003153;color:#fff;font-size:16px;font-weight:700">Retour</button></div></div>';
      document.getElementById('lcvGuardBack').addEventListener('click', function () {
        if (window.history.length > 1) { window.history.back(); } else { window.location.href = 'home.html'; }
      });
    };
    if (document.body) { render(); } else { document.addEventListener('DOMContentLoaded', render); }
  }
})();


/*
 * Aplatissement des degrades : aucun degrade n'est affiche, ni en mode jour ni en mode nuit.
 * Tout element dont le fond calcule est un degrade (sans image) recoit la premiere couleur franche du degrade.
 * Les fonds avec une photo (url(...)) sont laisses intacts. Pour revenir aux degrades d'origine, retirer ce bloc.
 */
(function () {
  'use strict';
  if (window.__lcvFlat) { return; }
  window.__lcvFlat = true;
  var RGB = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?\s*\)/g;

  function firstColor(bg) {
    var m, best = null;
    RGB.lastIndex = 0;
    while ((m = RGB.exec(bg)) !== null) {
      var a = m[4] === undefined ? 1 : parseFloat(m[4]);
      if (a >= 0.5) { return 'rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')'; }
      if (a > 0.05 && !best) { best = 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',' + a + ')'; }
    }
    return best;
  }

  function flat(el) {
    if (el.nodeType !== 1 || el.hasAttribute('data-lcvflat')) { return; }
    var cs = getComputedStyle(el);
    var bg = cs.backgroundImage;
    if (!bg || bg.indexOf('gradient') === -1 || bg.indexOf('url(') !== -1) { return; }
    var col = firstColor(bg);
    if (col) { var mm = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(col); if (mm && (0.299 * mm[1] + 0.587 * mm[2] + 0.114 * mm[3]) / 255 > 0.93 && !(document.body && document.body.classList.contains('dark'))) { col = 'rgb(255,255,255)'; } }
    /* Mode sombre : un bouton dont le degrade partait du bleu marine reste lisible sur fond sombre en bleu d'accent */
    if (col && document.body && document.body.classList.contains('dark') && /^(A|BUTTON)$/.test(el.tagName)) {
      var dm = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(col);
      if (dm && (0.299 * dm[1] + 0.587 * dm[2] + 0.114 * dm[3]) / 255 < 0.25) { col = 'rgb(47,111,228)'; }
    }
    var clipText = (cs.webkitBackgroundClip || cs.backgroundClip) === 'text';
    el.setAttribute('data-lcvflat', '1');
    el.style.setProperty('background-image', 'none', 'important');
    /* Chargements : plus de balayage lumineux, un simple bloc doux qui respire (voir .lcv-sk dans lcv-vibe.css) */
    var cls = typeof el.className === 'string' ? el.className : '';
    if (((cs.webkitBackgroundClip || cs.backgroundClip) !== 'text') && (/skeleton|shimmer|placeholder/i.test(cls) || /loading|shimmer|skeleton/i.test(cs.animationName || ''))) {
      el.classList.add('lcv-sk');
      return;
    }
    if (clipText) {
      el.style.setProperty('background-clip', 'border-box', 'important');
      el.style.setProperty('-webkit-background-clip', 'border-box', 'important');
      if (col) { el.style.setProperty('color', col, 'important'); el.style.setProperty('-webkit-text-fill-color', col, 'important'); }
      return;
    }
    var cur = cs.backgroundColor;
    var transparent = !cur || cur === 'transparent' || /rgba\(.*,\s*0\)$/.test(cur);
    if (col && transparent) { el.style.setProperty('background-color', col, 'important'); }
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) { return; }
    flat(root);
    var list = root.querySelectorAll('*');
    for (var i = 0; i < list.length; i++) { flat(list[i]); }
  }

  var pending = [], scheduled = false;
  function run() {
    scheduled = false;
    var items = pending; pending = [];
    for (var i = 0; i < items.length; i++) { try { scan(items[i]); } catch (e) { /* ignore */ } }
  }
  function queue(n) { pending.push(n); if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(run); } }

  function start() {
    scan(document.body);
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'childList') { for (var j = 0; j < r.addedNodes.length; j++) { if (r.addedNodes[j].nodeType === 1) { queue(r.addedNodes[j]); } } }
        else if (r.type === 'attributes' && r.target.nodeType === 1 && r.attributeName === 'class') { r.target.removeAttribute('data-lcvflat'); queue(r.target); }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();


/*
 * Apparence (toutes les pages) : Clair / Sombre / Automatique, style Standard ou Liquid Glass.
 * Reglages stockes dans localStorage :
 *   lcv_theme : 'auto' (defaut, suit le telephone) | 'light' | 'dark' | 'schedule' (sombre de 18h30 a 6h, heure locale de l'appareil)
 *   lcv_style : 'standard' (defaut) | 'glass'
 *   lcv_glass : 'clear' (defaut, transparent) | 'tinted' (teinte, plus opaque)
 * Le panneau "Apparence" s'ouvre depuis le bouton de l'en-tete de l'accueil et depuis le menu lateral.
 * Les logos sont des PNG transparents ; une variante claire est utilisée automatiquement sur fond sombre.
 */
(function () {
  'use strict';
  if (window.lcvTheme) { return; }
  var KT = 'lcv_theme', KS = 'lcv_style', KG = 'lcv_glass';

  function rd(k, def, allowed) { try { var v = localStorage.getItem(k); if (v && allowed.indexOf(v) !== -1) { return v; } } catch (e) { /* ignore */ } return def; }
  function wr(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function theme() {
    var v = rd(KT, null, ['auto', 'light', 'dark', 'schedule']);
    if (v) { return v; }
    try { if (localStorage.getItem('layout_version') === 'dark') { return 'dark'; } } catch (e) { /* ignore */ }
    return 'auto';
  }
  function systemDark() { try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  /* Selon l'heure : sombre entre 18h30 et 6h00 (le soleil se couche vers 18h15-18h30 toute l'annee en Afrique centrale et de l'Ouest) */
  var NIGHT_FROM = 18 * 60 + 30, NIGHT_TO = 6 * 60;
  function nightNow() { var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= NIGHT_FROM || m < NIGHT_TO; }
  function msToSwitch() {
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 + d.getMilliseconds() / 60000;
    var target = nightNow() ? (m >= NIGHT_FROM ? 24 * 60 + NIGHT_TO : NIGHT_TO) : NIGHT_FROM;
    return Math.max(1000, Math.round((target - m) * 60000) + 1500);
  }
  function isDark() { var t = theme(); return t === 'dark' || (t === 'auto' && systemDark()) || (t === 'schedule' && nightNow()); }
  function isGlass() { return rd(KS, 'standard', ['standard', 'glass']) === 'glass'; }
  function tint() { return rd(KG, 'clear', ['clear', 'tinted']); }

  var DARK = isDark(), GLASS = isGlass();

  function apply() {
    var b = document.body;
    if (b) {
      b.classList.toggle('dark', DARK);
      b.classList.toggle('glass', GLASS);
      b.classList.toggle('glass-tinted', GLASS && tint() === 'tinted');
    }
    document.documentElement.style.colorScheme = DARK ? 'dark' : 'light';
    try { if (DARK) { localStorage.setItem('layout_version', 'dark'); } else { localStorage.removeItem('layout_version'); } } catch (e) { /* ignore */ }
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) { m.setAttribute('content', DARK ? '#0f1620' : '#003153'); }
  }
  apply();
  if (!document.body) { document.addEventListener('DOMContentLoaded', apply); }

  /* Suit le telephone en temps reel en mode Automatique */
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function () { if (theme() === 'auto' && isDark() !== DARK) { window.location.reload(); } };
    if (mq.addEventListener) { mq.addEventListener('change', onSys); } else if (mq.addListener) { mq.addListener(onSys); }
  } catch (e) { /* ignore */ }

  /* Mode "selon l'heure" : rechargement a l'heure du changement, et au retour sur l'application */
  if (theme() === 'schedule') {
    var scheduleTimer = setTimeout(function () { window.location.reload(); }, Math.min(msToSwitch(), 2147000000));
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && theme() === 'schedule' && nightNow() !== DARK) { clearTimeout(scheduleTimer); window.location.reload(); }
    });
  }

  function label() {
    var t = theme();
    var s = t === 'dark' ? 'Sombre' : (t === 'light' ? 'Clair' : (t === 'schedule' ? 'Selon l\'heure' : 'Automatique'));
    return GLASS ? s + ' - Liquid Glass' : s;
  }

  /* ------------------------------------------------------------------ Panneau Apparence */
  var CSS =
    '.lcv-ap{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;visibility:hidden;pointer-events:none}' +
    '.lcv-ap.on{visibility:visible;pointer-events:auto}' +
    '.lcv-ap-bd{position:absolute;inset:0;background:rgba(6,12,22,.45);opacity:0;transition:opacity .25s ease}' +
    '.lcv-ap.on .lcv-ap-bd{opacity:1}' +
    '.lcv-ap-sheet{position:relative;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:28px 28px 0 0;padding:10px 20px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box;' +
    'background:#fff;color:#0b2540;box-shadow:0 -12px 40px rgba(0,18,46,.25);transform:translateY(105%);transition:transform .32s cubic-bezier(.2,.8,.2,1);font-family:"BR Hendrix",-apple-system,"SF Pro Text",Roboto,Arial,sans-serif}' +
    '.lcv-ap.on .lcv-ap-sheet{transform:none}' +
    '@media(min-width:700px){.lcv-ap{align-items:center}.lcv-ap-sheet{border-radius:28px;max-height:86vh}}' +
    'body.dark .lcv-ap-sheet{background:#161e2a;color:#e8eef7;box-shadow:0 -12px 40px rgba(0,0,0,.6)}' +
    'body.glass .lcv-ap-sheet{background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(34px) saturate(190%);backdrop-filter:blur(34px) saturate(190%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 -14px 44px rgba(20,50,110,.22)}' +
    'body.glass.dark .lcv-ap-sheet{background:rgba(22,30,44,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 -14px 44px rgba(0,0,0,.55)}' +
    '.lcv-ap-grab{width:40px;height:5px;border-radius:5px;background:currentColor;opacity:.2;margin:2px auto 12px}' +
    '.lcv-ap-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}' +
    '.lcv-ap-head h2{margin:0;font-size:22px;font-weight:800;letter-spacing:-.01em;color:inherit}' +
    '.lcv-ap-x{width:34px;height:34px;border-radius:50%;border:0;background:rgba(120,130,150,.18);color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.lcv-ap h3{margin:18px 0 10px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.6;color:inherit}' +
    '.lcv-ap-grid{display:grid;gap:10px}.lcv-ap-grid.c3{grid-template-columns:repeat(3,1fr)}.lcv-ap-grid.c2{grid-template-columns:repeat(2,1fr)}' +
    '.lcv-ap-opt{appearance:none;-webkit-appearance:none;border:0;background:none;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;-webkit-tap-highlight-color:transparent}' +
    '.lcv-ap-pv{position:relative;display:block;width:100%;aspect-ratio:3/4;border-radius:16px;overflow:hidden;box-sizing:border-box;border:2px solid rgba(120,130,150,.28);transition:border-color .2s,transform .2s}' +
    '.lcv-ap-opt:active .lcv-ap-pv{transform:scale(.97)}.lcv-ap-opt:focus,.lcv-ap-sheet:focus{outline:none}.lcv-ap-opt:focus-visible{outline:2px solid #1e7bff;outline-offset:4px;border-radius:18px}.lcv-ap-grid.c2 .lcv-ap-pv{aspect-ratio:5/4}' +
    '.lcv-ap-opt[aria-checked="true"] .lcv-ap-pv{border-color:#1e7bff;box-shadow:0 0 0 3px rgba(30,123,255,.25)}' +
    '.lcv-ap-opt b{font-size:14px;font-weight:700}' +
    '.lcv-ap-dot{width:22px;height:22px;border-radius:50%;border:2px solid rgba(120,130,150,.5);box-sizing:border-box;display:flex;align-items:center;justify-content:center;transition:all .2s}' +
    '.lcv-ap-opt[aria-checked="true"] .lcv-ap-dot{background:#1e7bff;border-color:#1e7bff}' +
    '.lcv-ap-opt[aria-checked="true"] .lcv-ap-dot::after{content:"";width:9px;height:5px;border-left:2.5px solid #fff;border-bottom:2.5px solid #fff;transform:rotate(-45deg) translate(1px,-1px)}' +
    /* maquettes */
    '.pv{position:absolute;inset:0}.pv i{position:absolute;display:block;border-radius:6px}' +
    '.pv-l{background:#fff}.pv-l .h{left:0;right:0;top:0;height:22%;background:#003153;border-radius:0 0 12px 12px}.pv-l .a{left:10%;right:10%;top:30%;height:20%;background:#eef2f7}.pv-l .b{left:10%;width:38%;top:56%;height:24%;background:#eef2f7}.pv-l .c{right:10%;width:38%;top:56%;height:24%;background:#eef2f7}' +
    '.pv-d{background:#0f1620}.pv-d .h{left:0;right:0;top:0;height:22%;background:#131b26;border-radius:0 0 12px 12px}.pv-d .a{left:10%;right:10%;top:30%;height:20%;background:#1c2431}.pv-d .b{left:10%;width:38%;top:56%;height:24%;background:#1c2431}.pv-d .c{right:10%;width:38%;top:56%;height:24%;background:#1c2431}' +
    '.pv-half{clip-path:polygon(100% 0,100% 100%,0 100%)}.pv-half2{clip-path:polygon(0 0,100% 0,100% 45%,0 55%)}' +
    '.pv-s{background:#e9f0fb}.pv-s .h{left:0;right:0;top:0;height:22%;background:#003153;border-radius:0 0 12px 12px}.pv-s .a{left:10%;right:10%;top:30%;height:20%;background:#fff;border:1px solid #e4e9ef}.pv-s .b{left:10%;width:38%;top:56%;height:24%;background:#fff;border:1px solid #e4e9ef}.pv-s .c{right:10%;width:38%;top:56%;height:24%;background:#fff;border:1px solid #e4e9ef}' +
    '.pv-g{background:radial-gradient(70% 45% at 15% 10%,rgba(0,122,255,.55),transparent),radial-gradient(60% 45% at 90% 30%,rgba(255,80,110,.45),transparent),radial-gradient(70% 50% at 30% 100%,rgba(52,199,189,.5),transparent),#dfe9f8}' +
    '.pv-g i{background:rgba(255,255,255,.42);border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.9);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
    '.pv-g .h{left:0;right:0;top:0;height:22%;border-radius:0 0 12px 12px}.pv-g .a{left:10%;right:10%;top:30%;height:20%}.pv-g .b{left:10%;width:38%;top:56%;height:24%}.pv-g .c{right:10%;width:38%;top:56%;height:24%}' +
    '.lcv-ap-note{margin:16px 2px 0;font-size:13px;line-height:1.5;opacity:.65}' +
    '.lcv-ap-seg{display:flex;padding:3px;border-radius:12px;background:rgba(120,130,150,.18)}' +
    '.lcv-ap-seg button{flex:1;border:0;background:none;color:inherit;font:inherit;font-weight:700;font-size:14px;padding:9px 6px;border-radius:10px;cursor:pointer}' +
    '.lcv-ap-seg button[aria-checked="true"]{background:#fff;color:#0b2540;box-shadow:0 2px 8px rgba(0,18,46,.18)}' +
    'body.dark .lcv-ap-seg button[aria-checked="true"]{background:#2a3547;color:#fff}' +
    '#lcvThemeBtn svg{width:22px;height:22px;display:block}' +
    '#lcvThemeBtn{display:inline-flex;align-items:center;justify-content:center;color:#003153}' +
    'body.dark #lcvThemeBtn{color:#e6ebf2}' +
    '.lcv-ap-fab{position:fixed;right:14px;bottom:96px;z-index:1200;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;color:#003153;box-shadow:0 6px 18px rgba(0,18,46,.25)}' +
    'body.dark .lcv-ap-fab{background:#1c2431;color:#e6ebf2}';

  var ICON_HALF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/></svg>';
  var ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var EXCLUDE_FAB = /(^|\/)(login|register|otp|recovery|logout|no-connection|chat)\.html$/i;
  var root = null, lastFocus = null;
  function mini(cls) { return '<span class="pv ' + cls + '"><i class="h"></i><i class="a"></i><i class="b"></i><i class="c"></i></span>'; }
  function opt(group, val, name, pv, checked) {
    return '<button type="button" class="lcv-ap-opt" role="radio" data-g="' + group + '" data-v="' + val + '" aria-checked="' + (checked ? 'true' : 'false') + '">' +
      '<span class="lcv-ap-pv">' + pv + '</span><b>' + name + '</b><span class="lcv-ap-dot"></span></button>';
  }
  function build() {
    if (root) { return root; }
    var st = document.createElement('style'); st.id = 'lcvApStyle'; st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div');
    root.className = 'lcv-ap'; root.id = 'lcvAp';
    var t = theme();
    root.innerHTML = '<div class="lcv-ap-bd"></div><section class="lcv-ap-sheet" role="dialog" aria-modal="true" aria-labelledby="lcvApTitle">' +
      '<div class="lcv-ap-grab"></div>' +
      '<div class="lcv-ap-head"><h2 id="lcvApTitle">Apparence</h2><button type="button" class="lcv-ap-x" aria-label="Fermer">' + ICON_X + '</button></div>' +
      '<div class="lcv-ap-grid c2" role="radiogroup" aria-label="Mode">' +
        opt('theme', 'light', 'Clair', mini('pv-l'), t === 'light') +
        opt('theme', 'dark', 'Sombre', mini('pv-d'), t === 'dark') +
        opt('theme', 'auto', 'Automatique', mini('pv-l') + mini('pv-d pv-half'), t === 'auto') +
        opt('theme', 'schedule', 'Selon l\'heure', mini('pv-l') + mini('pv-d pv-half2'), t === 'schedule') +
      '</div>' +
      '<h3>Style</h3>' +
      '<div class="lcv-ap-grid c2" role="radiogroup" aria-label="Style">' +
        opt('style', 'standard', 'Standard', mini('pv-s'), !GLASS) +
        opt('style', 'glass', 'Liquid Glass', mini('pv-g'), GLASS) +
      '</div>' +
      (GLASS ? '<h3>Intensité</h3><div class="lcv-ap-seg" role="radiogroup" aria-label="Intensité">' +
        '<button type="button" role="radio" data-g="glass" data-v="clear" aria-checked="' + (tint() === 'clear') + '">Transparent</button>' +
        '<button type="button" role="radio" data-g="glass" data-v="tinted" aria-checked="' + (tint() === 'tinted') + '">Teinté</button></div>' : '') +
      '<p class="lcv-ap-note">Automatique suit les réglages de votre téléphone ; Selon l\'heure passe en sombre de 18h30 à 6h00. Liquid Glass ajoute des surfaces translucides et floues ; le style Standard reste blanc uni.</p>' +
      '</section>';
    document.body.appendChild(root);
    root.querySelector('.lcv-ap-bd').addEventListener('click', close);
    root.querySelector('.lcv-ap-x').addEventListener('click', close);
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-g]') : null;
      if (!b) { return; }
      var g = b.getAttribute('data-g'), v = b.getAttribute('data-v');
      if (g === 'theme') { wr(KT, v); } else if (g === 'style') { wr(KS, v); } else if (g === 'glass') { wr(KG, v); }
      commit();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('on')) { close(); } });
    return root;
  }
  function commit() {
    var shield = document.createElement('div');
    shield.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:' + '#000' + ';opacity:0;transition:opacity .18s ease';
    document.body.appendChild(shield);
    requestAnimationFrame(function () { shield.style.opacity = '.55'; });
    setTimeout(function () { window.location.reload(); }, 190);
  }
  function open() {
    build();
    lastFocus = document.activeElement;
    root.classList.add('on');
    var sh = root.querySelector('.lcv-ap-sheet'); sh.setAttribute('tabindex', '-1');
    setTimeout(function () { try { sh.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);
  }
  function close() {
    if (!root) { return; }
    root.classList.remove('on');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  window.lcvTheme = {
    isDark: function () { return DARK; }, isGlass: function () { return GLASS; },
    open: open, close: close,
    set: function (o) { if (o.theme) { wr(KT, o.theme); } if (o.style) { wr(KS, o.style); } if (o.glass) { wr(KG, o.glass); } commit(); },
    toggle: function () { wr(KT, DARK ? 'light' : 'dark'); commit(); }
  };

  /* ------------------------------------------------------------------ Boutons d'acces */
  function isHome() { return /(^|\/)(home|index)\.html$/i.test(location.pathname) || /\/$/.test(location.pathname); }
  function addHeaderButton() {
    if (document.getElementById('lcvThemeBtn')) { return true; }
    var qa = document.querySelector('.web-header .quick-actions');
    if (qa) {
      var wb = document.createElement('a');
      wb.href = '#'; wb.id = 'lcvThemeBtn'; wb.className = 'action-btn';
      wb.setAttribute('aria-label', 'Apparence'); wb.setAttribute('title', 'Apparence');
      wb.innerHTML = ICON_HALF;
      wb.addEventListener('click', function (e) { e.preventDefault(); open(); });
      qa.insertBefore(wb, qa.firstChild);
      return true;
    }
    var head = document.querySelector('header.header .head-content');
    var side = head && head.querySelector('a.sidebar-btn');
    var btn = document.createElement('a');
    btn.href = '#'; btn.id = 'lcvThemeBtn'; btn.className = 'header-icon-wrapper';
    btn.setAttribute('aria-label', 'Apparence'); btn.setAttribute('title', 'Apparence');
    btn.innerHTML = ICON_HALF;
    btn.addEventListener('click', function (e) { e.preventDefault(); open(); });
    if (side && side.parentNode === head) {
      var wrap = document.createElement('div');
      wrap.className = 'd-flex align-items-center'; wrap.style.gap = '8px';
      head.insertBefore(wrap, side); wrap.appendChild(side); wrap.appendChild(btn);
      return true;
    }
    var host = document.querySelector('.main-header .header-panel');
    if (!host) { return false; }
    host.insertBefore(btn, host.firstChild);
    return true;
  }
  function addFab() {
    if (document.getElementById('lcvThemeFab')) { return; }
    var a = document.createElement('a');
    a.href = '#'; a.id = 'lcvThemeFab'; a.className = 'lcv-ap-fab';
    a.setAttribute('aria-label', 'Apparence'); a.innerHTML = ICON_HALF;
    a.firstChild.style.cssText = 'width:22px;height:22px';
    a.addEventListener('click', function (e) { e.preventDefault(); open(); });
    document.body.appendChild(a);
    if (!document.getElementById('lcvApStyle')) { var st = document.createElement('style'); st.id = 'lcvApStyle'; st.textContent = CSS; document.head.appendChild(st); }
  }
  function addSidebarItem() {
    if (document.getElementById('lcvThemeItem')) { return true; }
    var links = document.querySelectorAll('a.pages');
    if (!links.length) { return false; }
    var out = document.querySelector('a.pages[href^="logout"]');
    var before = !!out;
    var li = (out || links[links.length - 1]).closest('li');
    if (!li || !li.parentNode) { return false; }
    var item = document.createElement('li'); item.id = 'lcvThemeItem';
    var a = document.createElement('a'); a.href = '#'; a.className = 'pages';
    a.innerHTML = '<span class="sidebar-icon icon lcv-sbi">' + ICON_HALF + '</span><h3>Apparence</h3>' +
      '<span style="margin-left:auto;font-size:12px;font-weight:700;opacity:.7">' + label() + '</span>';
    a.addEventListener('click', function (e) { e.preventDefault(); open(); });
    item.appendChild(a); li.parentNode.insertBefore(item, before ? li : li.nextSibling);
    return true;
  }
  /* Menu mobile du front web (#mobilePanel) : sur telephone il remplace le menu lateral, l'entree y est donc ajoutee aussi */
  function lcvPanelAnchor(nav) { var it = nav.querySelectorAll('.mobile-nav-item'); for (var k = 0; k < it.length; k++) { var h = it[k].getAttribute('href') || '', t = it[k].textContent || ''; if (/^logout/i.test(h) || /d[ée]connexion|se d[ée]connecter/i.test(t)) { return it[k]; } } return null; }
  function addPanelItem() {
    if (document.getElementById('lcvThemePanelItem')) { return true; }
    var panel = document.getElementById('mobilePanel');
    if (!panel) { return true; }
    var nav = panel.querySelector('.mobile-nav');
    if (!nav) { return false; }
    /* le menu peut deja contenir une copie de l'entree du menu lateral (sans icone) : on la remplace au lieu d'ajouter un doublon */
    var a = null, items = nav.querySelectorAll('.mobile-nav-item');
    for (var i = 0; i < items.length; i++) { var sp = items[i].querySelector('span'); if (sp && sp.textContent.trim() === 'Apparence') { a = items[i]; break; } }
    if (!a) { a = document.createElement('a'); var anc = lcvPanelAnchor(nav); if (anc) { nav.insertBefore(a, anc); } else { nav.appendChild(a); } }
    a.href = '#'; a.id = 'lcvThemePanelItem'; a.className = 'mobile-nav-item';
    a.innerHTML = '<i class="lcv-mn-ico">' + ICON_HALF + '</i><span>Apparence</span><small class="lcv-mn-state">' + label() + '</small>';
    a.onclick = function (e) {
      e.preventDefault();
      panel.classList.remove('active');
      var ov = document.getElementById('mobileOverlay'); if (ov) { ov.classList.remove('active'); }
      document.body.style.overflow = '';
      open();
    };
    return true;
  }
  function tryButtons(n) {
    var okH = true, okS = addSidebarItem(), okP = addPanelItem();
    if (isHome()) { okH = addHeaderButton(); }
    if ((!okH || !okS || !okP) && n < 30) { setTimeout(function () { tryButtons(n + 1); }, 250); return; }
    if (isHome() && !okH) { addFab(); }
  }
  function themeAccessVisible() {
    var ids = ['lcvThemeBtn', 'lcvThemeItem', 'lcvThemePanelItem'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.getClientRects().length) { return true; }
    }
    return false;
  }
  function initButtons() { if (!document.getElementById('lcvApStyle')) { var st = document.createElement('style'); st.id = 'lcvApStyle'; st.textContent = CSS; document.head.appendChild(st); } tryButtons(0); }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initButtons); } else { initButtons(); }
  /* Filet de securite : si aucun acces a Apparence n'est visible (menu replie, en-tete masque), un bouton flottant est ajoute sur toutes les pages */
  window.addEventListener('load', function () { setTimeout(function () { if (!themeAccessVisible() && !EXCLUDE_FAB.test(location.pathname)) { addFab(); } }, 1800); });

  /* ------------------------------------------------------------------ Logos : PNG transparents, variante claire sur fond sombre */
  var LOGO = /(assets\/images\/)(logo|sira|jago|deme)(?:-t|-light)?\.png/;
  var C = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?\s*\)/;
  function parse(s) { var m = C.exec(s || ''); if (!m) { return null; } return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }; }
  function lum(c) { return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255; }

  function backdropLum(el) {
    if (GLASS) { return DARK ? 0.08 : 0.9; }
    var n = el.parentElement;
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n);
      var c = parse(cs.backgroundColor);
      if (c && c.a >= 0.6) { return lum(c); }
      if (cs.backgroundImage.indexOf('url(') !== -1) { return 0.9; }
      n = n.parentElement;
    }
    return DARK ? 0.08 : 0.95;
  }
  function swapLogos(root) {
    var imgs = root.nodeName === 'IMG' ? [root] : (root.querySelectorAll ? root.querySelectorAll('img') : []);
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i], src = img.getAttribute('src') || '';
      var m = LOGO.exec(src);
      if (!m) { continue; }
      var base = m[2];
      var dark = backdropLum(img) < 0.45;
      var name = (base === 'logo' || base === 'sira') ? base + (dark ? '-light' : '-t') : base + (dark ? '-light' : '');
      var next = src.replace(LOGO, m[1] + name + '.png');
      if (next !== src) { img.setAttribute('src', next); }
    }
  }
  function startLogos() {
    swapLogos(document.body);
    setTimeout(function () { swapLogos(document.body); }, 700);
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        for (var j = 0; j < r.addedNodes.length; j++) { if (r.addedNodes[j].nodeType === 1) { swapLogos(r.addedNodes[j]); } }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', startLogos); } else { startLogos(); }

  /* ------------------------------------------------------------------ Nuit / Glass : surfaces restees claires ou foncees en dur */
  if (!DARK && !GLASS) { return; }
  var CARD = '#1c2431', PAGE = '#0f1620', LINE = '#323944', TEXT = '#e6ebf2';
  var SKIP = /^(html|body|img|svg|path|canvas|video|picture|source|script|style|link|meta|input|select|textarea|option|button|use|g|circle|rect|line|polyline|polygon|ellipse|iframe|br|hr)$/i;

  function textBackdropDark(el) {
    var n = el;
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n);
      var c = parse(cs.backgroundColor);
      if (c && c.a >= 0.6) { return lum(c) < 0.4; }
      if (cs.backgroundImage.indexOf('url(') !== -1) { return false; }
      n = n.parentElement;
    }
    return DARK;
  }

  function proc(el) {
    if (SKIP.test(el.tagName) || el.hasAttribute('data-lcvs')) { return; }
    if (el.closest && el.closest('#lcvAp')) { return; }
    var cs = getComputedStyle(el);
    if (cs.display === 'none') { return; }
    var changed = false;
    var bg = parse(cs.backgroundColor);
    if (bg && bg.a >= 0.6 && cs.backgroundImage.indexOf('url(') === -1) {
      var L = lum(bg), sat = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
      var light = L > 0.88, neutralDark = DARK && L < 0.26 && sat < 46;
      if (light || (GLASS && neutralDark)) {
        var r = el.getBoundingClientRect();
        var full = r.width >= window.innerWidth * 0.98;
        if (GLASS) {
          if (full || r.height < 6) { el.style.setProperty('background-color', 'transparent', 'important'); }
          else if (r.width >= 24 && r.height >= 18) { el.style.removeProperty('background-color'); el.classList.add('lcv-gl'); }
          changed = true;
        } else if (light) {
          el.style.setProperty('background-color', full ? PAGE : CARD, 'important');
          changed = true;
        }
      }
    }
    if (DARK && !GLASS) {
      var sides = ['Top', 'Right', 'Bottom', 'Left'];
      for (var i = 0; i < 4; i++) {
        if (parseFloat(cs['border' + sides[i] + 'Width']) > 0) {
          var bc = parse(cs['border' + sides[i] + 'Color']);
          if (bc && bc.a > 0.2 && lum(bc) > 0.8) { el.style.setProperty('border-' + sides[i].toLowerCase() + '-color', LINE, 'important'); changed = true; }
        }
      }
    }
    if (DARK) {
      var col = parse(cs.color);
      if (col && col.a > 0.5 && lum(col) < 0.42 && el.childNodes.length) {
        var hasText = false;
        for (var k = 0; k < el.childNodes.length; k++) { if (el.childNodes[k].nodeType === 3 && el.childNodes[k].nodeValue.trim()) { hasText = true; break; } }
        if (hasText && textBackdropDark(el)) { el.style.setProperty('color', TEXT, 'important'); changed = true; }
      }
    }
    if (changed) { el.setAttribute('data-lcvs', '1'); }
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) { return; }
    proc(root);
    var list = root.querySelectorAll('*');
    for (var i = 0; i < list.length; i++) { proc(list[i]); }
  }
  var pend = [], sched = false;
  function run() { sched = false; var items = pend; pend = []; for (var i = 0; i < items.length; i++) { try { scan(items[i]); } catch (e) { /* ignore */ } } }
  function queue(n) { pend.push(n); if (!sched) { sched = true; (window.requestAnimationFrame || setTimeout)(run); } }
  function startSurfaces() {
    scan(document.body);
    setTimeout(function () { scan(document.body); }, 900);
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'childList') { for (var j = 0; j < r.addedNodes.length; j++) { if (r.addedNodes[j].nodeType === 1) { queue(r.addedNodes[j]); } } }
        else if (r.target.nodeType === 1 && r.attributeName === 'class' && !(r.target.classList.contains('lcv-gl'))) { r.target.removeAttribute('data-lcvs'); queue(r.target); }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', startSurfaces); } else { startSurfaces(); }
})();


/*
 * Liquid Glass : controle automatique du contraste. Une surface en verre (carte, barre) qui passe devant une photo
 * recoit data-lcvph : le fond devient plus dense (voir lcv-vibe.css) pour que le texte reste lisible quel que soit le cliche.
 * Recalcule au defilement et au redimensionnement, uniquement pour les surfaces visibles.
 */
(function () {
  'use strict';
  if (!window.lcvTheme || !window.lcvTheme.isGlass()) { return; }
  var LOGO = /assets\/images\/(logo|sira|jago|deme)/;
  var busy = false;

  function photos() {
    var out = [], vh = window.innerHeight, vw = window.innerWidth, i, r;
    var imgs = document.images;
    for (i = 0; i < imgs.length && out.length < 60; i++) {
      var im = imgs[i];
      if (LOGO.test(im.getAttribute('src') || '')) { continue; }
      r = im.getBoundingClientRect();
      if (r.width >= 140 && r.height >= 100 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) { out.push({ el: im, r: r }); }
    }
    var bgs = document.querySelectorAll('[style*="url("]');
    for (i = 0; i < bgs.length && out.length < 80; i++) {
      r = bgs[i].getBoundingClientRect();
      if (r.width >= 140 && r.height >= 100 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) { out.push({ el: bgs[i], r: r }); }
    }
    return out;
  }
  function overlaps(a, b) {
    var w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w <= 0 || h <= 0) { return false; }
    return (w * h) / Math.max(1, a.width * a.height) > 0.12;
  }
  function check() {
    busy = false;
    var ph = photos(), vh = window.innerHeight;
    var surf = document.querySelectorAll('.lcv-gl, .product-box, .product-card, .helper-card, .request-card, .deme-card, [class*="listing-card"], .modal-content, .dropdown-menu, .vc-modal, .header, .main-header, .bottom-menu');
    for (var i = 0; i < surf.length; i++) {
      var s = surf[i], r = s.getBoundingClientRect(), hit = false;
      if (r.bottom < 0 || r.top > vh || r.width < 24 || r.height < 18) { if (s.hasAttribute('data-lcvph')) { s.removeAttribute('data-lcvph'); } continue; }
      for (var j = 0; j < ph.length && !hit; j++) {
        if (s.contains(ph[j].el)) { continue; }
        if (overlaps(r, ph[j].r)) { hit = true; }
      }
      if (hit) { if (!s.hasAttribute('data-lcvph')) { s.setAttribute('data-lcvph', '1'); } }
      else if (s.hasAttribute('data-lcvph')) { s.removeAttribute('data-lcvph'); }
    }
  }
  function sched() { if (!busy) { busy = true; (window.requestAnimationFrame || setTimeout)(check); } }
  function start() {
    sched(); setTimeout(sched, 800); setTimeout(sched, 2500);
    window.addEventListener('scroll', sched, { passive: true, capture: true });
    window.addEventListener('resize', sched, { passive: true });
    window.addEventListener('load', sched);
    try { new MutationObserver(function () { sched(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* ignore */ }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();

/*
 * Filet de securite de lisibilite (jour et nuit) : sur les contenus charges apres coup ou les couleurs ecrites en dur dans une page,
 *  - en mode sombre, un fond clair opaque derriere du texte est remplace par la surface sombre de l'application ;
 *  - un texte dont le contraste avec son fond est insuffisant (< 3,2:1) est assombri ou eclairci jusqu'a 4,5:1, sans changer sa teinte.
 * Aucun effet sur les images, les icones et les elements masques.
 */
(function () {
  'use strict';
  if (window.__lcvGuard) { return; }
  window.__lcvGuard = true;
  var DARK = !!(document.body && document.body.classList.contains('dark'));
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|G|CIRCLE|RECT|IMG|VIDEO|CANVAS|IFRAME|OPTION|OPTGROUP|BR|HR|META|LINK|HEAD|HTML|BODY)$/;
  var NOFILL = /^(checkbox|radio|range|color|file|hidden|submit|button|reset|image)$/;
  var SURFACE = '#1c2431';

  function parse(s) {
    var m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?\s*\)/.exec(s || '');
    return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
  }
  function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function over(f, b) { var a = f.a; return { r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a), a: 1 }; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(a, b, t) { return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 }; }

  /* fond effectif : empile les fonds semi-transparents jusqu'a un fond opaque ; null si une image ou un degrade est derriere */
  function backdrop(el) {
    var stack = [], n = el, page = DARK ? { r: 15, g: 22, b: 32, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n), bi = cs.backgroundImage;
      if (bi && bi !== 'none') { return null; }
      var c = parse(cs.backgroundColor);
      if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) { break; } }
      n = n.parentElement;
    }
    var cur = page;
    for (var i = stack.length - 1; i >= 0; i--) { cur = over(stack[i], cur); }
    return cur;
  }
  function shown(el) {
    if (!el.getClientRects().length) { return false; }
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
  }
  function hasText(el) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { return !NOFILL.test(el.type || ''); }
    for (var i = 0; i < el.childNodes.length; i++) { var n = el.childNodes[i]; if (n.nodeType === 3 && n.nodeValue.trim()) { return true; } }
    return false;
  }
  function readable(fg, bg, target) {
    var white = { r: 255, g: 255, b: 255, a: 1 }, black = { r: 0, g: 0, b: 0, a: 1 };
    var to = ratio(white, bg) >= ratio(black, bg) ? white : black;
    for (var t = 0.1; t <= 1.0001; t += 0.1) { var c = mix(fg, to, t); if (ratio(c, bg) >= target) { return c; } }
    return to;
  }
  function css(c) { return 'rgb(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ')'; }

  function isIcon(el) { return el.classList && el.classList.contains('iconsax'); }
  function fixElement(el) {
    var icon = isIcon(el);
    if (SKIP.test(el.tagName) || el.hasAttribute('data-lcv-keep') || (!icon && !hasText(el)) || !shown(el)) { return; }
    var cs = getComputedStyle(el), fg = parse(cs.color);
    if (icon) { var iv = (cs.getPropertyValue('--iconsax-Color') || '').trim(); if (/^rgb/i.test(iv)) { fg = parse(iv) || fg; } }
    if (!fg) { return; }
    var bg = backdrop(el); if (!bg) { return; }
    if (DARK) {
      /* fond clair ecrit en dur : on remonte jusqu'au plus grand ancetre clair opaque (carte, bloc) pour ne pas laisser de blocs blancs */
      var host = el, climb = el, guard = 0;
      while (climb && climb.nodeType === 1 && guard++ < 6) {
        var ccs = getComputedStyle(climb), bc = parse(ccs.backgroundColor);
        if (ccs.backgroundImage !== 'none') { break; }
        if (bc && bc.a >= 0.99) { if (lum(bc) > 0.55) { host = climb; } else { break; } }
        climb = climb.parentElement;
      }
      var hcs = getComputedStyle(host), hb = parse(hcs.backgroundColor);
      if (hb && hb.a >= 0.99 && lum(hb) > 0.55 && hcs.backgroundImage === 'none' && !host.hasAttribute('data-lcv-keep') && !/^(BODY|HTML)$/.test(host.tagName)) {
        host.style.setProperty('background-color', SURFACE, 'important');
        host.setAttribute('data-lcv-dk', '1');
        bg = backdrop(el); if (!bg) { return; }
      }
    }
    var f = fg.a < 1 ? over(fg, bg) : fg;
    if (ratio(f, bg) >= (icon ? 2.6 : 3.2)) { return; }
    var nc = readable(f, bg, icon ? 3.5 : 4.5);
    el.style.setProperty('color', css(nc), 'important');
    if (icon) { el.style.setProperty('--iconsax-Color', css(nc), 'important'); el.setAttribute('data-lcv-fx', '1'); return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { el.style.setProperty('-webkit-text-fill-color', css(nc), 'important'); }
    el.setAttribute('data-lcv-fx', '1');
  }

  var queue = [], timer = 0;
  function flush() {
    timer = 0;
    var t0 = Date.now();
    while (queue.length && Date.now() - t0 < 20) { var el = queue.shift(); try { if (el.isConnected) { fixElement(el); } } catch (e) { /* ignore */ } }
    if (queue.length) { timer = setTimeout(flush, 16); }
  }
  function enqueue(root) {
    if (!root || root.nodeType !== 1) { return; }
    queue.push(root);
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) { queue.push(all[i]); }
    if (!timer) { timer = setTimeout(flush, 16); }
  }
  function scan() { if (document.body) { enqueue(document.body); } }
  function start() {
    DARK = document.body.classList.contains('dark');
    scan(); setTimeout(scan, 900); setTimeout(scan, 2600);
    try {
      var pending = null;
      new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          var a = list[i].addedNodes;
          for (var j = 0; j < a.length; j++) { if (a[j].nodeType === 1 && !(a[j].id && /^lcvAp/.test(a[j].id))) { (pending = pending || []).push(a[j]); } }
        }
        if (pending && pending.length) { var batch = pending; pending = null; setTimeout(function () { for (var k = 0; k < batch.length; k++) { enqueue(batch[k]); } }, 120); }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* ignore */ }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
