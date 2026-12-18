/* lcv-ui.js - Fenetres de confirmation et d'information propres a l'application (remplace confirm() et alert() du navigateur).
 *   lcvConfirm(message, { title, confirmLabel, cancelLabel, danger }) -> Promise<boolean>
 *   lcvAlert(message, { title, okLabel })                            -> Promise<void>
 * Accessible : role="dialog", focus pris par la fenetre, Echap = annuler, Entree = valider, retour du focus a la fermeture.
 * Suit les modes jour / nuit / verre liquide (classes body.dark et body.glass posees par lcv-vibe.js). Aucune dependance, aucune icone externe. */
(function () {
  'use strict';
  if (window.lcvConfirm) { return; }

  var css = '' +
    '.lcvui-ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:16px;background:rgba(0,12,28,.45);' +
    '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);opacity:0;transition:opacity .18s ease}' +
    '.lcvui-ov.in{opacity:1}' +
    '@media(min-width:560px){.lcvui-ov{align-items:center}}' +
    '.lcvui-box{width:100%;max-width:400px;background:#fff;color:#14202b;border-radius:18px;padding:22px 20px 16px;box-shadow:0 18px 50px rgba(0,0,0,.28);' +
    'transform:translateY(14px) scale(.98);transition:transform .2s cubic-bezier(.2,.8,.2,1);font-family:inherit;outline:none}' +
    '.lcvui-ov.in .lcvui-box{transform:none}' +
    '.lcvui-t{margin:0 0 6px;font-size:17px;font-weight:700;line-height:1.3;color:inherit}' +
    '.lcvui-m{margin:0;font-size:14.5px;line-height:1.5;color:rgba(20,32,43,.78);word-break:break-word}' +
    '.lcvui-a{display:flex;gap:10px;margin-top:18px}' +
    '.lcvui-b{flex:1;min-height:46px;border:0;border-radius:12px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;' +
    'background:rgba(0,49,83,.08);color:#003153}' +
    '.lcvui-b.ok{background:#003153;color:#fff}' +
    '.lcvui-b.danger{background:#d6334a;color:#fff}' +
    '.lcvui-b:focus-visible{outline:3px solid rgba(30,123,255,.55);outline-offset:2px}' +
    '.lcvui-b:active{transform:scale(.98)}' +
    'body.dark .lcvui-box{background:#16212b;color:#eef3f8}' +
    'body.dark .lcvui-m{color:rgba(238,243,248,.74)}' +
    'body.dark .lcvui-b{background:rgba(255,255,255,.1);color:#eef3f8}' +
    'body.dark .lcvui-b.ok{background:#2d7bff;color:#fff}' +
    'body.glass .lcvui-box{background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(26px) saturate(1.6);backdrop-filter:blur(26px) saturate(1.6);border:1px solid rgba(255,255,255,.55)}' +
    'body.glass.dark .lcvui-box{background:rgba(22,33,43,.7);border-color:rgba(255,255,255,.14)}' +
    '@media(prefers-reduced-motion:reduce){.lcvui-ov,.lcvui-box{transition:none}}';

  function ensureStyle() {
    if (document.getElementById('lcvui-style')) { return; }
    var s = document.createElement('style'); s.id = 'lcvui-style'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  function open(message, opts, withCancel) {
    opts = opts || {};
    return new Promise(function (resolve) {
      ensureStyle();
      var prev = document.activeElement;
      var ov = document.createElement('div'); ov.className = 'lcvui-ov';
      var box = document.createElement('div'); box.className = 'lcvui-box';
      box.setAttribute('role', withCancel ? 'alertdialog' : 'dialog'); box.setAttribute('aria-modal', 'true'); box.tabIndex = -1;
      var id = 'lcvui' + Date.now();
      var title = document.createElement('h2'); title.className = 'lcvui-t'; title.id = id + 't';
      title.textContent = opts.title || (withCancel ? 'Confirmation' : 'Information');
      var msg = document.createElement('p'); msg.className = 'lcvui-m'; msg.id = id + 'm'; msg.textContent = String(message == null ? '' : message);
      box.setAttribute('aria-labelledby', id + 't'); box.setAttribute('aria-describedby', id + 'm');
      var act = document.createElement('div'); act.className = 'lcvui-a';
      var cancel = null;
      if (withCancel) {
        cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'lcvui-b'; cancel.textContent = opts.cancelLabel || 'Annuler';
        act.appendChild(cancel);
      }
      var okb = document.createElement('button'); okb.type = 'button';
      okb.className = 'lcvui-b ' + (opts.danger ? 'danger' : 'ok');
      okb.textContent = opts.confirmLabel || opts.okLabel || (withCancel ? 'Confirmer' : 'Compris');
      act.appendChild(okb);
      box.appendChild(title); box.appendChild(msg); box.appendChild(act); ov.appendChild(box); document.body.appendChild(ov);

      var done = false;
      function close(v) {
        if (done) { return; } done = true;
        document.removeEventListener('keydown', onKey, true);
        ov.classList.remove('in');
        setTimeout(function () { if (ov.parentNode) { ov.parentNode.removeChild(ov); } }, 180);
        try { if (prev && prev.focus) { prev.focus(); } } catch (e) { /* ignore */ }
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(false); }
        else if (e.key === 'Tab') {
          var f = box.querySelectorAll('button'); if (!f.length) { return; }
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
      okb.addEventListener('click', function () { close(true); });
      if (cancel) { cancel.addEventListener('click', function () { close(false); }); }
      ov.addEventListener('click', function (e) { if (e.target === ov) { close(false); } });
      document.addEventListener('keydown', onKey, true);
      requestAnimationFrame(function () { ov.classList.add('in'); (opts.danger && cancel ? cancel : okb).focus(); });
    });
  }

  window.lcvConfirm = function (message, opts) { return open(message, opts, true); };
  window.lcvAlert = function (message, opts) { return open(message, opts, false).then(function () { return undefined; }); };
})();
