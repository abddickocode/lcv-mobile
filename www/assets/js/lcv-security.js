/*!
 * lcv-security.js - Confiance et sécurité (Le Coin Ventes)
 *
 *  - vérification du numéro de téléphone par WhatsApp ou SMS (fenêtre ouverte automatiquement quand l'API répond PHONE_NOT_VERIFIED)
 *  - bouton « Signaler une arnaque » en 1 clic (pages annonce, conversation, transaction, prestataire)
 *  - boost payant des annonces DEME (formules, paiement Orange Money, suivi)
 *  - notes de 1 à 5 étoiles après une prestation DEME terminée
 *  - messages d'erreur de l'API nettoyés (préfixes techniques retirés)
 *
 * Aucune dépendance. Le style est injecté par ce fichier (préfixe lcvs-) et reprend les variables de couleur du thème.
 */
(function () {
  'use strict';
  if (window.LCVSecurity) { return; }

  var AUTH_KEY = 'lecoinventes_auth_v2';
  var API = window.LCV_API_BASE || 'https://api.lecoinventes.com/';

  /* ---------- Outils ---------- */
  function auth() {
    try {
      var a = JSON.parse(localStorage.getItem(AUTH_KEY) || '{}');
      return {
        token: (a.auth && a.auth.token) || a.token || '',
        uuid: (a.user && a.user.uuid) || (a.auth && a.auth.user && a.auth.user.uuid) || ''
      };
    } catch (e) { return { token: '', uuid: '' }; }
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function fmtMoney(n) { return Number(n || 0).toLocaleString('fr-FR') + ' FCFA'; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function param(names) {
    var p = new URLSearchParams(location.search);
    for (var i = 0; i < names.length; i++) { var v = p.get(names[i]); if (v) { return v; } }
    return '';
  }
  function api(path, opts) {
    opts = opts || {};
    var a = auth();
    var headers = { 'Accept': 'application/json' };
    if (a.token) { headers['Authorization'] = 'Bearer ' + a.token; }
    var init = { method: opts.body ? 'POST' : 'GET', headers: headers };
    if (opts.body) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    return fetch(API + path, init).then(function (r) { return r.json(); });
  }
  function needLogin() {
    if (auth().token) { return false; }
    location.href = 'login.html?redirect=' + encodeURIComponent(location.href);
    return true;
  }

  /* ---------- Style ---------- */
  var CSS = [
    '.lcvs-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:100000;display:flex;align-items:flex-end;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent}',
    '@media(min-width:640px){.lcvs-ov{align-items:center;padding:20px}}',
    '.lcvs-box{background:#fff;color:rgb(var(--title-color,32,35,38));width:100%;max-width:440px;max-height:92vh;overflow-y:auto;border-radius:18px 18px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 20px 50px rgba(0,0,0,.25);font-family:inherit;box-sizing:border-box}',
    '@media(min-width:640px){.lcvs-box{border-radius:16px}}',
    '.lcvs-box *{box-sizing:border-box}',
    '.lcvs-box h3{font-size:18px;font-weight:700;margin:0 0 6px;color:rgb(var(--title-color,32,35,38))}',
    '.lcvs-box p{font-size:13.5px;line-height:1.5;margin:0 0 14px;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-input{width:100%;border:1px solid rgba(var(--border-color,220,223,226),1);border-radius:10px;padding:12px 14px;font-size:15px;background:#fff;color:rgb(var(--title-color,32,35,38));outline:none;font-family:inherit}',
    '.lcvs-input:focus{border-color:rgb(var(--theme-color,47,111,237))}',
    '.lcvs-code{text-align:center;letter-spacing:10px;font-size:24px;font-weight:700}',
    '.lcvs-btn{display:block;width:100%;border:0;border-radius:10px;padding:13px 16px;font-size:14.5px;font-weight:600;cursor:pointer;background:rgb(var(--theme-color,47,111,237));color:#fff;font-family:inherit;text-align:center;text-decoration:none}',
    '.lcvs-btn[disabled]{opacity:.55;cursor:not-allowed}',
    '.lcvs-btn.sec{background:transparent;color:rgb(var(--content-color,100,108,120));border:1px solid rgba(var(--border-color,220,223,226),1)}',
    '.lcvs-btn.link{background:none;color:rgb(var(--theme-color,47,111,237));padding:8px;font-weight:600}',
    '.lcvs-row{display:flex;gap:10px;margin-top:10px}',
    '.lcvs-row .lcvs-btn{flex:1}',
    '.lcvs-err{display:none;margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#fdeaea;color:#a12b2b;font-size:13px;line-height:1.4}',
    '.lcvs-ok{display:none;margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#e3f6ee;color:#0d6b47;font-size:13px;line-height:1.4}',
    '.lcvs-plan{display:flex;align-items:center;justify-content:space-between;gap:12px;border:2px solid rgba(var(--border-color,220,223,226),1);border-radius:12px;padding:13px 14px;margin-bottom:10px;cursor:pointer;background:#fff}',
    '.lcvs-plan.on{border-color:rgb(var(--theme-color,47,111,237));background:rgba(var(--theme-color,47,111,237),.06)}',
    '.lcvs-plan b{font-size:15px}.lcvs-plan span{font-size:12.5px;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-plan .p{font-weight:700;font-size:15px;white-space:nowrap;color:rgb(var(--theme-color,47,111,237))}',
    '.lcvs-stars{display:flex;justify-content:center;gap:8px;margin:6px 0 14px}',
    '.lcvs-star{background:none;border:0;padding:4px;cursor:pointer;line-height:0}',
    '.lcvs-star svg{width:38px;height:38px;fill:#e1e5ec;transition:fill .12s}',
    '.lcvs-star.on svg{fill:#f2a60d}',
    '.lcvs-spin{width:34px;height:34px;border:3px solid rgba(var(--border-color,220,223,226),1);border-top-color:rgb(var(--theme-color,47,111,237));border-radius:50%;margin:8px auto 14px;animation:lcvsr 0.9s linear infinite}',
    '@keyframes lcvsr{to{transform:rotate(360deg)}}',
    '.lcvs-center{text-align:center}',
    '.lcvs-fab{position:fixed;left:12px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:9990;display:flex;align-items:center;gap:7px;background:#fff;color:#b42318;border:1px solid #f1c5c0;border-radius:999px;padding:9px 13px 9px 11px;font-size:12.5px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.14);cursor:pointer;font-family:inherit}',
    '.lcvs-fab svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2}',
    '.lcvs-fab.chat{bottom:calc(150px + env(safe-area-inset-bottom))}',
    '.lcvs-toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100001;background:#1f2a44;color:#fff;border-radius:12px;padding:12px 16px;font-size:13.5px;max-width:calc(100vw - 32px);box-shadow:0 8px 24px rgba(0,0,0,.3);display:flex;gap:14px;align-items:center}',
    '.lcvs-toast button{background:none;border:0;color:#9ec1ff;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;padding:0}',
    '.lcvs-lab{display:block;font-size:12.5px;font-weight:600;margin:12px 0 6px}',
    '.lcvs-score{display:flex;align-items:center;gap:14px;margin:0 0 12px}',
    '.lcvs-score>div:last-child{flex:1;min-width:0;font-size:13px}',
    '.lcvs-ring{--v:0;flex:none;width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:conic-gradient(rgb(var(--theme-color,47,111,237)) calc(var(--v)*1%),rgba(var(--border-color,220,223,226),1) 0)}',
    '.lcvs-ring b{width:48px;height:48px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:17px}',
    '.lcvs-sb{margin-top:6px}.lcvs-sb>div{display:grid;grid-template-columns:78px minmax(0,1fr) 26px;gap:8px;align-items:center;font-size:11.5px;margin-top:3px;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-sb i{display:block;height:6px;border-radius:99px;background:rgba(var(--border-color,220,223,226),1);overflow:hidden}.lcvs-sb u{display:block;height:100%;border-radius:99px;background:rgb(var(--theme-color,47,111,237))}',
    '.lcvs-sb b{text-align:right;font-size:11.5px}',
    '.lcvs-tips{background:rgba(var(--theme-color,47,111,237),.06);border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:12.5px;line-height:1.45;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-tips b{display:block;margin-bottom:4px;color:rgb(var(--title-color,32,35,38))}',
    '.lcvs-tips div{display:flex;gap:8px;margin-top:4px}.lcvs-tips span{flex:none;font-weight:700;color:#0d6b47;min-width:30px}',
    '.lcvs-warn{background:#fff3df;color:#7a4a00;border-radius:10px;padding:11px 13px;font-size:13px;line-height:1.45;margin:0 0 12px}.lcvs-warn b{display:block;margin-bottom:2px}',
    '.lcvs-lv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 10px}',
    '.lcvs-lvb{border:2px solid rgba(var(--border-color,220,223,226),1);border-radius:12px;padding:10px 8px;background:#fff;cursor:pointer;text-align:left;font-family:inherit;color:rgb(var(--title-color,32,35,38))}',
    '.lcvs-lvb b{display:block;font-size:13.5px}.lcvs-lvb span{display:block;font-size:11px;line-height:1.35;margin-top:3px;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-lvb.on{border-color:rgb(var(--theme-color,47,111,237));background:rgba(var(--theme-color,47,111,237),.06)}',
    '.lcvs-est{font-size:12.5px;margin:0 0 10px;padding:8px 11px;border-radius:10px;background:#e3f6ee;color:#0d6b47}',
    '.lcvs-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lcvs-tiles>div{border:1px solid rgba(var(--border-color,220,223,226),1);border-radius:12px;padding:10px 12px}',
    '.lcvs-tiles b{display:block;font-size:20px}.lcvs-tiles span{font-size:12px;color:rgb(var(--content-color,100,108,120))}',
    '.lcvs-chart{width:100%;height:auto;margin-top:12px;display:block}.lcvs-leg{display:flex;gap:14px;font-size:12px;margin:4px 0 12px;color:rgb(var(--content-color,100,108,120))}.lcvs-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px}',
    '.lcv-spons{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#fff3df;color:#a86400;font-size:10.5px;font-weight:700;vertical-align:middle;white-space:nowrap}',
    '.lcv-verified{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#e3f0ff;color:#1a56c4;font-size:10.5px;font-weight:700;letter-spacing:.02em;vertical-align:middle;white-space:nowrap}',
    '.lcv-boosted{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#fff3df;color:#a86400;font-size:10.5px;font-weight:700;letter-spacing:.02em;vertical-align:middle;white-space:nowrap}',
    '.lcvs-note{border:1px solid rgba(var(--border-color,220,223,226),1);border-left:4px solid rgb(var(--theme-color,47,111,237));border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.5;color:rgb(var(--content-color,100,108,120));background:#fff}',
    '.lcvs-note b{color:rgb(var(--title-color,32,35,38))}',
    '.lcvs-inline-btn{display:inline-block;border:1px solid rgb(var(--theme-color,47,111,237));color:rgb(var(--theme-color,47,111,237));background:#fff;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}'
  ].join('\n');
  function injectStyle() {
    if ($('#lcvs-style')) { return; }
    var s = document.createElement('style'); s.id = 'lcvs-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------- Fenêtres et messages ---------- */
  function openModal(html) {
    injectStyle();
    var ov = document.createElement('div'); ov.className = 'lcvs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var box = document.createElement('div'); box.className = 'lcvs-box'; box.innerHTML = html; ov.appendChild(box);
    document.body.appendChild(ov);
    var api2 = { box: box, close: function () { if (ov.parentNode) { ov.parentNode.removeChild(ov); } }, set: function (h) { box.innerHTML = h; } };
    ov.addEventListener('click', function (e) { if (e.target === ov && ov.getAttribute('data-lock') !== '1') { api2.close(); } });
    api2.lock = function (v) { ov.setAttribute('data-lock', v ? '1' : '0'); };
    return api2;
  }
  function toast(msg, actionLabel, action) {
    injectStyle();
    var t = document.createElement('div'); t.className = 'lcvs-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button">' + esc(actionLabel) + '</button>' : '');
    document.body.appendChild(t);
    var kill = function () { if (t.parentNode) { t.parentNode.removeChild(t); } };
    if (actionLabel) { t.querySelector('button').onclick = function () { kill(); action && action(); }; }
    setTimeout(kill, actionLabel ? 9000 : 4500);
  }
  function showErr(box, msg) { var e = $('.lcvs-err', box); if (e) { e.textContent = msg; e.style.display = 'block'; } }
  function hideErr(box) { var e = $('.lcvs-err', box); if (e) { e.style.display = 'none'; } }

  /* ---------- 1. Vérification du téléphone ---------- */
  var phoneOpen = false;
  function openPhoneVerify() {
    if (phoneOpen) { return; }
    if (needLogin()) { return; }
    phoneOpen = true;
    var m = openModal('<div class="lcvs-center"><div class="lcvs-spin"></div></div>');
    var origClose = m.close; m.close = function () { phoneOpen = false; origClose(); };

    function stepIntro(masked) {
      m.set('<h3>Vérifiez votre numéro</h3><p>Pour publier, nous devons vérifier votre numéro de téléphone' + (masked ? ' (' + esc(masked) + ')' : '') + '. Un code à 6 chiffres vous est envoyé par WhatsApp (par SMS si WhatsApp n\'est pas disponible sur ce numéro).</p>' +
        '<button class="lcvs-btn" id="lcvs-send" type="button">Recevoir le code</button><div class="lcvs-err"></div>' +
        '<div class="lcvs-row"><button class="lcvs-btn sec" id="lcvs-cancel" type="button">Plus tard</button></div>');
      $('#lcvs-cancel', m.box).onclick = m.close;
      $('#lcvs-send', m.box).onclick = function () { send(this); };
    }
    function send(btn) {
      hideErr(m.box); if (btn) { btn.disabled = true; btn.textContent = 'Envoi en cours...'; }
      api('phone_verify.php', { body: { action: 'send' } }).then(function (d) {
        if (d && d.success) { stepCode(d.phone_masked, d.channel); }
        else { if (btn) { btn.disabled = false; btn.textContent = 'Recevoir le code'; } showErr(m.box, (d && d.message) || 'Envoi impossible.'); }
      }).catch(function () { if (btn) { btn.disabled = false; btn.textContent = 'Recevoir le code'; } showErr(m.box, 'Connexion impossible. Réessayez.'); });
    }
    function stepCode(masked, channel) {
      m.set('<h3>Saisissez le code</h3><p>Code envoyé ' + (channel === 'whatsapp' ? 'par WhatsApp' : 'par SMS') + ' au ' + esc(masked || 'votre numéro') + '. Il est valable 10 minutes.</p>' +
        '<input class="lcvs-input lcvs-code" id="lcvs-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="------" aria-label="Code à 6 chiffres">' +
        '<div class="lcvs-err"></div><div class="lcvs-row"><button class="lcvs-btn" id="lcvs-verify" type="button">Valider</button></div>' +
        '<div class="lcvs-row"><button class="lcvs-btn link" id="lcvs-resend" type="button" disabled>Renvoyer le code</button></div>');
      var code = $('#lcvs-code', m.box); code.focus();
      var vb = $('#lcvs-verify', m.box), rb = $('#lcvs-resend', m.box), left = 45;
      var timer = setInterval(function () {
        left--; if (!document.body.contains(m.box)) { clearInterval(timer); return; }
        if (left <= 0) { clearInterval(timer); rb.disabled = false; rb.textContent = 'Renvoyer le code'; } else { rb.textContent = 'Renvoyer le code (' + left + ' s)'; }
      }, 1000);
      rb.textContent = 'Renvoyer le code (45 s)';
      rb.onclick = function () { clearInterval(timer); send(null); };
      function verify() {
        var v = code.value.replace(/\D/g, ''); if (v.length !== 6) { showErr(m.box, 'Saisissez les 6 chiffres du code.'); return; }
        hideErr(m.box); vb.disabled = true; vb.textContent = 'Vérification...';
        api('phone_verify.php', { body: { action: 'verify', code: v } }).then(function (d) {
          if (d && d.success) { clearInterval(timer); stepDone(); }
          else { vb.disabled = false; vb.textContent = 'Valider'; showErr(m.box, (d && d.message) || 'Code incorrect.'); code.select(); }
        }).catch(function () { vb.disabled = false; vb.textContent = 'Valider'; showErr(m.box, 'Connexion impossible. Réessayez.'); });
      }
      vb.onclick = verify;
      code.oninput = function () { code.value = code.value.replace(/\D/g, '').slice(0, 6); if (code.value.length === 6) { verify(); } };
    }
    function stepDone() {
      m.set('<div class="lcvs-center"><h3>Numéro vérifié</h3><p>Vous pouvez maintenant publier. Relancez votre publication.</p><button class="lcvs-btn" id="lcvs-ok" type="button">Continuer</button></div>');
      $('#lcvs-ok', m.box).onclick = m.close;
    }
    api('phone_verify.php', { body: { action: 'status' } }).then(function (d) {
      if (d && d.success && d.verified) { m.close(); toast('Votre numéro est déjà vérifié.'); return; }
      stepIntro(d && d.phone_masked);
    }).catch(function () { stepIntro(''); });
  }

  /* ---------- 2. Signaler une arnaque (1 clic) ---------- */
  var reporting = false;
  function reportScam(ctx) {
    if (reporting || needLogin()) { return; }
    reporting = true;
    api('scam_report.php', { body: { entity_type: ctx.type, entity_uuid: ctx.uuid, category: 'SCAM' } }).then(function (d) {
      reporting = false;
      if (d && d.success) {
        toast(d.message || 'Signalement envoyé.', d.duplicate ? null : 'Ajouter des précisions', function () { reportDetails(d.report_uuid); });
      } else { toast((d && d.message) || 'Signalement impossible.'); }
    }).catch(function () { reporting = false; toast('Connexion impossible. Réessayez.'); });
  }
  function reportDetails(reportUuid) {
    var m = openModal('<h3>Précisions</h3><p>Décrivez ce qui vous semble suspect (facultatif). Ne communiquez jamais de code ni de mot de passe.</p>' +
      '<textarea class="lcvs-input" id="lcvs-why" rows="4" maxlength="1500" placeholder="Ex. demande de paiement en dehors de l\'application"></textarea><div class="lcvs-err"></div>' +
      '<div class="lcvs-row"><button class="lcvs-btn sec" id="lcvs-no" type="button">Fermer</button><button class="lcvs-btn" id="lcvs-go" type="button">Envoyer</button></div>');
    $('#lcvs-no', m.box).onclick = m.close;
    $('#lcvs-go', m.box).onclick = function () {
      var t = $('#lcvs-why', m.box).value.trim(); if (!t) { m.close(); return; }
      this.disabled = true;
      api('scam_report.php', { body: { action: 'details', report_uuid: reportUuid, reason: t } }).then(function () { m.close(); toast('Merci, précisions ajoutées.'); })
        .catch(function () { showErr(m.box, 'Connexion impossible.'); });
    };
  }
  function mountReport(ctx) {
    if (!ctx || !ctx.uuid || $('#lcvs-fab')) { return; }
    injectStyle();
    var b = document.createElement('button'); b.type = 'button'; b.id = 'lcvs-fab'; b.className = 'lcvs-fab' + (ctx.type === 'CONVERSATION' ? ' chat' : '');
    b.setAttribute('aria-label', 'Signaler une arnaque');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z"/><path d="M12 8v5M12 16.5v.5"/></svg><span>Signaler une arnaque</span>';
    b.onclick = function () { reportScam(ctx); };
    document.body.appendChild(b);
  }
  function autoMountReport() {
    var p = location.pathname.split('/').pop() || '';
    var hashConv = (location.hash.match(/conversation=([^&]+)/) || [])[1] || '';
    if (p === 'view.html') { mountReport({ type: 'LISTING', uuid: param(['uuid', 'id']) }); }
    else if (p === 'chat.html') { mountReport({ type: 'CONVERSATION', uuid: param(['conversation']) || hashConv }); }
    else if (p === 'deal.html') { mountReport({ type: 'TRANSACTION', uuid: param(['id']) }); }
    else if (p === 'helper.html') { mountReport({ type: 'USER', uuid: param(['id']) }); }
    else if (p === 'shop.html') { mountReport({ type: 'USER', uuid: param(['uuid']) }); }
  }

  /* ---------- 3. Référencement et boost payant (annonces, JAGO, demandes et profils DEME) ---------- */
  var LV = { STANDARD: 'Visibilité', PREMIUM: 'Vedette', MAX: 'Sommet' };
  var LV_TEXT = {
    STANDARD: 'Classement renforcé dans les résultats et dans la catégorie.',
    PREMIUM: 'Classement fort, badge Vedette et présence dans les annonces similaires.',
    MAX: 'Classement maximal, badge Sommet et alerte aux acheteurs dont la recherche correspond.'
  };
  function ordinal(n) { return n === 1 ? '1re' : n + 'e'; }
  function scoreBars(sc) {
    var rows = [['Qualité', sc.quality], ['Confiance', sc.trust], ['Engagement', sc.engagement], ['Réputation', sc.reputation]], h = '<div class="lcvs-sb">';
    rows.forEach(function (r) { h += '<div><span>' + r[0] + '</span><i><u style="width:' + Math.max(3, Math.min(100, r[1])) + '%"></u></i><b>' + r[1] + '</b></div>'; });
    return h + '</div>';
  }
  function openBoost(opts) {
    if (needLogin()) { return; }
    opts = opts || {};
    var type = opts.target_type === 'HELPER' ? 'HELPER' : (opts.target_type === 'REQUEST' || (!opts.target_type && opts.request_uuid) ? 'REQUEST' : 'LISTING');
    var tuuid = opts.target_uuid || opts.listing_uuid || opts.request_uuid || '';
    var m = openModal('<div class="lcvs-center"><div class="lcvs-spin"></div></div>');
    var level = 'PREMIUM', chosen = null, scope = 'COUNTRY', polling = null, plans = [], info = null;
    var close0 = m.close; m.close = function () { if (polling) { clearTimeout(polling); } close0(); };
    function fail(t, msg) { m.set('<h3>' + esc(t) + '</h3><p>' + esc(msg) + '</p><button class="lcvs-btn" id="lcvs-ok" type="button">Fermer</button>'); $('#lcvs-ok', m.box).onclick = m.close; }
    function levelPlans() { return plans.filter(function (p) { return p.level === level; }); }

    function view() {
      var what = type === 'HELPER' ? 'votre profil DEME' : (opts.title || info.title ? '« ' + esc(opts.title || info.title) + ' »' : (type === 'REQUEST' ? 'votre demande' : 'votre annonce'));
      var h = '<h3>Référencer ' + what + '</h3><p>Publier est gratuit. Le boost ajoute des points à votre score de classement ; il rend un bon contenu plus visible mais ne remplace pas la qualité.</p>';
      h += '<div class="lcvs-score"><div class="lcvs-ring" style="--v:' + info.score.total + '"><b>' + info.score.total + '</b></div><div><b>Score actuel : ' + info.score.total + ' sur 100</b>' + scoreBars(info.score) + '</div></div>';
      if (!info.can_boost) {
        h += '<div class="lcvs-warn"><b>Améliorez d\'abord votre contenu</b>Sa qualité (' + info.score.quality + ') est inférieure au minimum de ' + info.min_quality_to_boost + ' pour que le boost soit efficace.</div>' + tipsHtml(info.tips, 3) +
          '<button class="lcvs-btn" id="lcvs-ok" type="button">J\'ai compris</button>';
        m.set(h); $('#lcvs-ok', m.box).onclick = m.close; return;
      }
      if (info.tips && info.tips.length) { h += tipsHtml(info.tips, 2); }
      h += '<div class="lcvs-lv">';
      ['STANDARD', 'PREMIUM', 'MAX'].forEach(function (lv) {
        if (!plans.some(function (p) { return p.level === lv; })) { return; }
        h += '<button type="button" class="lcvs-lvb' + (lv === level ? ' on' : '') + '" data-lv="' + lv + '"><b>' + LV[lv] + '</b><span>' + esc(LV_TEXT[lv]) + '</span></button>';
      });
      h += '</div>';
      var e = info.estimates && info.estimates[level];
      if (e) { h += '<div class="lcvs-est">Position dans la catégorie : <b>' + ordinal(e.now) + '</b> sur ' + e.total + (e.with_boost < e.now ? ', estimée <b>' + ordinal(e.with_boost) + '</b> avec ' + esc(LV[level]) : '') + '.</div>'; }
      var lp = levelPlans();
      if (!chosen || !lp.some(function (p) { return p.code === chosen; })) { chosen = lp.length ? lp[0].code : null; }
      lp.forEach(function (p) {
        h += '<div class="lcvs-plan' + (p.code === chosen ? ' on' : '') + '" data-code="' + esc(p.code) + '" role="radio" tabindex="0"><div><b>' + p.days + ' jours</b><br><span>' + (p.daily_impressions ? 'jusqu\'à ' + p.daily_impressions + ' affichages par jour' : '') + '</span></div><div class="p">' + fmtMoney(p.price) + '</div></div>';
      });
      if (type !== 'HELPER' && (info.city || info.region)) {
        h += '<label class="lcvs-lab">Zone de diffusion</label><select class="lcvs-input" id="lcvs-scope"><option value="COUNTRY">Tout le pays</option>' + (info.region ? '<option value="REGION">Région : ' + esc(info.region) + '</option>' : '') + (info.city ? '<option value="CITY">Ville : ' + esc(info.city) + '</option>' : '') + '</select>';
      }
      h += '<label class="lcvs-lab">Numéro Orange Money</label><input class="lcvs-input" id="lcvs-msisdn" inputmode="tel" placeholder="Numéro de votre compte (facultatif)">' +
        '<div class="lcvs-err"></div><div class="lcvs-row"><button class="lcvs-btn sec" id="lcvs-x" type="button">Annuler</button><button class="lcvs-btn" id="lcvs-pay" type="button">Payer</button></div>';
      m.set(h);
      var sc = $('#lcvs-scope', m.box); if (sc) { sc.value = scope; sc.onchange = function () { scope = sc.value; }; }
      Array.prototype.forEach.call(m.box.querySelectorAll('.lcvs-lvb'), function (b) { b.onclick = function () { level = b.getAttribute('data-lv'); view(); }; });
      Array.prototype.forEach.call(m.box.querySelectorAll('.lcvs-plan'), function (el) {
        var pick = function () { chosen = el.getAttribute('data-code'); Array.prototype.forEach.call(m.box.querySelectorAll('.lcvs-plan'), function (o) { o.classList.toggle('on', o === el); }); };
        el.onclick = pick; el.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } };
      });
      $('#lcvs-x', m.box).onclick = m.close;
      $('#lcvs-pay', m.box).onclick = function () { pay(this); };
    }
    function tipsHtml(tips, n) {
      if (!tips || !tips.length) { return ''; }
      var h = '<div class="lcvs-tips"><b>Pour gagner des points gratuitement</b>';
      tips.slice(0, n).forEach(function (t) { h += '<div><span>+' + String(t.gain).replace('.', ',') + '</span>' + esc(t.text) + '</div>'; });
      return h + '</div>';
    }
    function pay(btn) {
      hideErr(m.box); btn.disabled = true; btn.textContent = 'Envoi...';
      var body = { action: 'create', plan_code: chosen, target_type: type, target_uuid: tuuid, scope: scope };
      var ms = ($('#lcvs-msisdn', m.box).value || '').trim(); if (ms) { body.msisdn = ms; }
      api('boost.php', { body: body }).then(function (d) {
        if (d && d.success) { waiting(d); }
        else { btn.disabled = false; btn.textContent = 'Payer'; showErr(m.box, (d && d.message) || 'Paiement impossible.'); }
      }).catch(function () { btn.disabled = false; btn.textContent = 'Payer'; showErr(m.box, 'Connexion impossible. Réessayez.'); });
    }
    function waiting(d) {
      m.lock(true);
      m.set('<div class="lcvs-center"><div class="lcvs-spin"></div><h3>Validez sur votre téléphone</h3><p>' + esc(d.message || '') + '</p><p style="font-size:12.5px">Numéro : ' + esc(d.msisdn_masked || '') + '</p></div><div class="lcvs-err"></div>' +
        '<div class="lcvs-row"><button class="lcvs-btn sec" id="lcvs-bg" type="button">Fermer (le paiement continue)</button></div>');
      $('#lcvs-bg', m.box).onclick = m.close;
      var started = Date.now();
      (function poll() {
        polling = setTimeout(function () {
          api('boost.php', { body: { action: 'status', boost_uuid: d.boost_uuid } }).then(function (s) {
            if (!document.body.contains(m.box)) { return; }
            if (s && s.state === 'ACTIVE') { done(); }
            else if (s && s.state === 'FAILED') { failed(s.message); }
            else if (Date.now() - started > 180000) { failed('Le paiement n\'a pas été confirmé. Si vous avez été débité, il sera pris en compte automatiquement.'); }
            else { poll(); }
          }).catch(function () { poll(); });
        }, 4000);
      })();
    }
    function done() {
      m.lock(false);
      m.set('<div class="lcvs-center"><h3>Boost activé</h3><p>Paiement reçu. Votre mise en avant est active ; suivez ses résultats dans Mon référencement.</p><button class="lcvs-btn" id="lcvs-ok" type="button">Terminer</button></div>');
      $('#lcvs-ok', m.box).onclick = function () { m.close(); location.reload(); };
    }
    function failed(msg) {
      m.lock(false);
      m.set('<div class="lcvs-center"><h3>Paiement non abouti</h3><p>' + esc(msg || 'Le paiement a échoué.') + '</p><button class="lcvs-btn" id="lcvs-ok" type="button">Fermer</button></div>');
      $('#lcvs-ok', m.box).onclick = m.close;
    }

    Promise.all([
      api('boost.php?action=plans'),
      api('boost.php', { body: { action: 'insight', target_type: type, target_uuid: tuuid } })
    ]).then(function (r) {
      if (!r[1] || !r[1].success) { fail('Boost indisponible', (r[1] && r[1].message) || 'Cet élément ne peut pas être boosté pour le moment.'); return; }
      if (!r[0] || !r[0].success || !r[0].plans || !r[0].plans.length) { fail('Boost indisponible', 'Aucune formule n\'est proposée pour le moment.'); return; }
      plans = r[0].plans; info = r[1];
      if (!plans.some(function (p) { return p.level === level; })) { level = plans[0].level; }
      view();
    }).catch(function () { fail('Connexion impossible', 'Réessayez dans un instant.'); });
  }

  function openBoostStats(boostUuid, title) {
    if (needLogin()) { return; }
    var m = openModal('<div class="lcvs-center"><div class="lcvs-spin"></div></div>');
    api('boost.php?action=stats&boost_uuid=' + encodeURIComponent(boostUuid)).then(function (d) {
      if (!d || !d.success) { m.set('<h3>Statistiques indisponibles</h3><p>' + esc((d && d.message) || 'Réessayez plus tard.') + '</p><button class="lcvs-btn" id="lcvs-ok" type="button">Fermer</button>'); $('#lcvs-ok', m.box).onclick = m.close; return; }
      var mt = d.metrics || {}, h = '<h3>Résultats du boost</h3><p>' + esc(title || '') + ' · ' + esc(LV[d.level] || '') + '</p><div class="lcvs-tiles">' +
        tile(mt.impressions, 'Affichages') + tile(mt.views, 'Vues') + tile(mt.contacts, 'Contacts') + tile(mt.ctr == null ? '-' : String(mt.ctr).replace('.', ',') + ' %', 'Taux de vues') + '</div>';
      if (mt.cost_per_contact) { h += '<p style="margin-top:12px">Coût par contact : <b>' + fmtMoney(mt.cost_per_contact) + '</b></p>'; }
      var days = d.daily || [];
      if (days.length) {
        var max = 1; days.forEach(function (x) { max = Math.max(max, +x.impressions || 0, +x.clicks || 0); });
        var W = 360, H = 120, bw = W / days.length, svg = '<svg class="lcvs-chart" viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="Affichages et vues par jour">';
        days.forEach(function (x, i) {
          var a = (+x.impressions || 0) / max * H, b = (+x.clicks || 0) / max * H, bx = i * bw;
          svg += '<rect x="' + (bx + bw * 0.12) + '" y="' + (H - a) + '" width="' + (bw * 0.36) + '" height="' + a + '" rx="2" fill="#9db8f5"/><rect x="' + (bx + bw * 0.5) + '" y="' + (H - b) + '" width="' + (bw * 0.36) + '" height="' + b + '" rx="2" fill="#2f6fed"/>';
          if (days.length <= 8 || i % Math.ceil(days.length / 6) === 0) { svg += '<text x="' + (bx + bw / 2) + '" y="' + (H + 13) + '" font-size="9" text-anchor="middle" fill="#6b7690">' + esc(String(x.day).slice(8, 10) + '/' + String(x.day).slice(5, 7)) + '</text>'; }
        });
        h += svg + '</svg><div class="lcvs-leg"><span><i style="background:#9db8f5"></i>Affichages</span><span><i style="background:#2f6fed"></i>Vues</span></div>';
      } else { h += '<p>Les statistiques jour par jour apparaîtront dès les premiers affichages.</p>'; }
      if (d.paused_minutes > 0) { h += '<p style="font-size:12.5px">Temps rendu : ' + Math.round(d.paused_minutes / 60 * 10) / 10 + ' h, durant lesquelles l\'élément n\'était pas affichable.</p>'; }
      h += '<button class="lcvs-btn" id="lcvs-ok" type="button">Fermer</button>';
      m.set(h); $('#lcvs-ok', m.box).onclick = m.close;
    }).catch(function () { m.set('<h3>Connexion impossible</h3><p>Réessayez dans un instant.</p><button class="lcvs-btn" id="lcvs-ok" type="button">Fermer</button>'); $('#lcvs-ok', m.box).onclick = m.close; });
    function tile(v, l) { return '<div><b>' + esc(v == null ? 0 : v) + '</b><span>' + l + '</span></div>'; }
  }

  /* ---------- 4. Notes de 1 à 5 étoiles ---------- */
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';
  var ratingOpen = false;
  function rateFlow(list) {
    if (ratingOpen || !list.length) { return; }
    ratingOpen = true;
    var i = 0;
    var m = openModal('');
    var close0 = m.close; m.close = function () { ratingOpen = false; close0(); };
    function show() {
      var p = list[i], score = 0;
      var h = '<h3>Notez votre prestataire</h3><p>' + esc(p.helper_name || 'Le prestataire') + (p.service_title ? ' - ' + esc(p.service_title) : '') + '. Votre note aide les autres membres.</p><div class="lcvs-stars" role="radiogroup" aria-label="Note de 1 à 5">';
      for (var k = 1; k <= 5; k++) { h += '<button type="button" class="lcvs-star" data-v="' + k + '" aria-label="' + k + ' sur 5">' + STAR + '</button>'; }
      h += '</div><textarea class="lcvs-input" id="lcvs-cm" rows="3" maxlength="800" placeholder="Un commentaire (facultatif)"></textarea><div class="lcvs-err"></div>' +
        '<div class="lcvs-row"><button class="lcvs-btn sec" id="lcvs-later" type="button">Plus tard</button><button class="lcvs-btn" id="lcvs-send" type="button" disabled>Envoyer</button></div>';
      m.set(h);
      var stars = m.box.querySelectorAll('.lcvs-star'), send = $('#lcvs-send', m.box);
      Array.prototype.forEach.call(stars, function (s) {
        s.onclick = function () { score = parseInt(s.getAttribute('data-v'), 10); Array.prototype.forEach.call(stars, function (o) { o.classList.toggle('on', parseInt(o.getAttribute('data-v'), 10) <= score); }); send.disabled = false; };
      });
      $('#lcvs-later', m.box).onclick = function () { try { localStorage.setItem('lcvs_rate_snooze', String(Date.now())); } catch (e) {} m.close(); };
      send.onclick = function () {
        hideErr(m.box); send.disabled = true; send.textContent = 'Envoi...';
        api('services.php', { body: { action: 'rate_helper', transaction_uuid: p.transaction_uuid, rating: score, comment: $('#lcvs-cm', m.box).value.trim() } }).then(function (d) {
          if (d && (d.success || /déjà noté|deja note/i.test(d.message || ''))) { i++; if (i < list.length) { show(); } else { m.close(); toast('Merci pour votre note.'); } }
          else { send.disabled = false; send.textContent = 'Envoyer'; showErr(m.box, (d && d.message) || 'Envoi impossible.'); }
        }).catch(function () { send.disabled = false; send.textContent = 'Envoyer'; showErr(m.box, 'Connexion impossible. Réessayez.'); });
      };
    }
    show();
  }
  function checkPendingRatings() {
    if (!auth().token) { return; }
    try { var t = parseInt(localStorage.getItem('lcvs_rate_snooze') || '0', 10); if (t && Date.now() - t < 6 * 3600 * 1000) { return; } } catch (e) {}
    api('services.php?action=pending_ratings').then(function (d) { if (d && d.success && d.pending && d.pending.length) { rateFlow(d.pending); } }).catch(function () {});
  }

  /* ---------- Interception des réponses de l'API ---------- */
  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input) {
      return origFetch.apply(this, arguments).then(function (resp) {
        try {
          var url = typeof input === 'string' ? input : (input && input.url) || '';
          if (url.indexOf('api.lecoinventes.com') < 0) { return resp; }
          var ct = resp.headers.get('content-type') || '';
          if (ct.indexOf('json') < 0) { return resp; }
          return resp.clone().json().then(function (d) {
            if (!d || d.success !== false) { return resp; }
            var code = d.code || (d.data && d.data.code);
            if (code === 'PHONE_NOT_VERIFIED') { setTimeout(openPhoneVerify, 60); }
            var msg = typeof d.message === 'string' ? d.message : '';
            var m = msg.match(/^Erreur serveur:\s*(?:Erreur [a-z_]+:\s*)?(.+)$/i);
            if (m) {
              d.message = m[1];
              return new Response(JSON.stringify(d), { status: resp.status, statusText: resp.statusText, headers: resp.headers });
            }
            return resp;
          }).catch(function () { return resp; });
        } catch (e) { return resp; }
      });
    };
  }

  /* ---------- 5. Carte « Confiance du compte » sur la page compte ---------- */
  var TCSS = [
    '.lcvt{margin:14px 0 18px;background:#fff;border:1px solid rgba(var(--border-color,220,223,226),1);border-radius:16px;padding:18px;box-sizing:border-box;font-family:inherit;color:rgb(var(--title-color,32,35,38))}',
    '.lcvt *{box-sizing:border-box}',
    '.lcvt-top{display:flex;align-items:center;gap:16px;margin-bottom:14px}',
    '.lcvt-ring{position:relative;width:76px;height:76px;flex:0 0 76px}',
    '.lcvt-ring svg{width:76px;height:76px;transform:rotate(-90deg)}',
    '.lcvt-ring circle{fill:none;stroke-width:8;stroke-linecap:round}',
    '.lcvt-ring .bg{stroke:rgba(var(--border-color,220,223,226),1)}',
    '.lcvt-ring .fg{stroke:rgb(var(--theme-color,47,111,237));transition:stroke-dashoffset .7s ease}',
    '.lcvt-ring.full .fg{stroke:#12a36b}',
    '.lcvt-ring b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700}',
    '.lcvt-head h4{margin:0 0 3px;font-size:16px;font-weight:700;color:rgb(var(--title-color,32,35,38))}',
    '.lcvt-head p{margin:0;font-size:12.5px;line-height:1.45;color:rgb(var(--content-color,100,108,120))}',
    '.lcvt-lvl{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(var(--theme-color,47,111,237),.1);color:rgb(var(--theme-color,47,111,237))}',
    '.lcvt-lvl.full{background:#e3f6ee;color:#0d6b47}',
    '.lcvt-rows{display:grid;gap:10px;grid-template-columns:1fr}',
    '@media(min-width:900px){.lcvt-rows{grid-template-columns:repeat(3,1fr)}}',
    '.lcvt-row{display:flex;align-items:center;gap:12px;border:1px solid rgba(var(--border-color,220,223,226),1);border-radius:12px;padding:12px;min-width:0}',
    '.lcvt-ico{flex:0 0 38px;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(var(--border-color,220,223,226),.5);color:rgb(var(--content-color,100,108,120))}',
    '.lcvt-ico svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.lcvt-row.ok .lcvt-ico{background:#e3f6ee;color:#0d6b47}',
    '.lcvt-row.wait .lcvt-ico{background:#fff3df;color:#a86400}',
    '.lcvt-txt{flex:1;min-width:0}',
    '.lcvt-txt b{display:block;font-size:13.5px;font-weight:700;color:rgb(var(--title-color,32,35,38))}',
    '.lcvt-txt span{display:block;font-size:12px;line-height:1.4;color:rgb(var(--content-color,100,108,120))}',
    '.lcvt-act{flex:0 0 auto;border:0;border-radius:9px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;background:rgb(var(--theme-color,47,111,237));color:#fff;text-decoration:none;font-family:inherit;white-space:nowrap}',
    '.lcvt-act.ghost{background:transparent;color:rgb(var(--theme-color,47,111,237));border:1px solid rgb(var(--theme-color,47,111,237))}',
    '.lcvt-done{flex:0 0 auto;font-size:11.5px;font-weight:700;color:#0d6b47}',
    '@media(max-width:420px){.lcvt{padding:14px}.lcvt-row{flex-wrap:wrap}.lcvt-act{width:100%;text-align:center}.lcvt-done{width:100%}}'
  ].join('\n');
  function ico(n) {
    var p = {
      phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
      id: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.6-1.4 1.6-2 2.5-2s1.9.6 2.5 2M14.5 10h3.5M14.5 13.5h3"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
    }[n];
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  }
  function mountAccountBadge() {
    var tabs = $('#profileContent .tabs') || $('.tabs');
    if (!tabs || $('#lcvs-idcard') || !auth().token) { return; }
    injectStyle();
    if (!$('#lcvt-style')) { var st = document.createElement('style'); st.id = 'lcvt-style'; st.textContent = TCSS; document.head.appendChild(st); }
    var c = document.createElement('div'); c.id = 'lcvs-idcard'; c.className = 'lcvt';
    c.innerHTML = '<div class="lcvt-top"><div class="lcvt-ring"><svg viewBox="0 0 76 76"><circle class="bg" cx="38" cy="38" r="32"/><circle class="fg" cx="38" cy="38" r="32" stroke-dasharray="201" stroke-dashoffset="201"/></svg><b>...</b></div>' +
      '<div class="lcvt-head"><h4>Confiance du compte</h4><p>Un compte vérifié reçoit plus de messages et rassure acheteurs et clients.</p><span class="lcvt-lvl">Chargement</span></div></div><div class="lcvt-rows"></div>';
    tabs.parentNode.insertBefore(c, tabs);
    api('identity_verification.php?action=status').then(function (d) {
      if (!d || !d.success) { c.parentNode.removeChild(c); return; }
      var pend = d.request && d.request.status === 'PENDING', rej = d.request && d.request.status === 'REJECTED';
      var pct = (d.phone_verified ? 50 : 0) + (d.id_verified ? 50 : 0);
      var ring = $('.lcvt-ring', c), fg = $('.fg', ring);
      fg.style.strokeDashoffset = String(201 - (201 * pct / 100));
      $('b', ring).textContent = pct + '%'; if (pct === 100) { ring.classList.add('full'); }
      var lvl = $('.lcvt-lvl', c); lvl.textContent = pct === 100 ? 'Compte vérifié' : (pct === 50 ? 'Niveau intermédiaire' : 'Niveau de base'); if (pct === 100) { lvl.classList.add('full'); }
      var rows = [];
      rows.push('<div class="lcvt-row ' + (d.phone_verified ? 'ok' : '') + '"><div class="lcvt-ico">' + ico(d.phone_verified ? 'check' : 'phone') + '</div><div class="lcvt-txt"><b>Téléphone</b><span>' +
        (d.phone_verified ? 'Numéro vérifié. Vous pouvez publier.' : 'Obligatoire pour publier une annonce.') + '</span></div>' +
        (d.phone_verified ? '<span class="lcvt-done">Fait</span>' : '<button type="button" class="lcvt-act" id="lcvt-phone">Vérifier</button>') + '</div>');
      var cls = d.id_verified ? 'ok' : (pend ? 'wait' : ''), icn = d.id_verified ? 'check' : (pend ? 'clock' : 'id');
      var txt = d.id_verified ? 'Badge Vérifié actif sur votre profil.' : (pend ? 'En cours de vérification, réponse sous 24 heures.' : (rej ? 'Demande refusée, vous pouvez en envoyer une nouvelle.' : 'Pièce d\'identité et selfie pour obtenir le badge.'));
      rows.push('<div class="lcvt-row ' + cls + '"><div class="lcvt-ico">' + ico(icn) + '</div><div class="lcvt-txt"><b>Identité</b><span>' + txt + '</span></div>' +
        (d.id_verified ? '<span class="lcvt-done">Fait</span>' : (pend ? '<span class="lcvt-done" style="color:#a86400">En attente</span>' : '<a class="lcvt-act" href="verify-identity.html">' + (rej ? 'Réessayer' : 'Obtenir le badge') + '</a>')) + '</div>');
      rows.push('<div class="lcvt-row"><div class="lcvt-ico">' + ico('chart') + '</div><div class="lcvt-txt"><b>Visibilité</b><span>Améliorez le classement de vos annonces et boostez-les.</span></div><a class="lcvt-act ghost" href="boosts.html">Voir</a></div>');
      $('.lcvt-rows', c).innerHTML = rows.join('');
      var pb = $('#lcvt-phone', c); if (pb) { pb.onclick = openPhoneVerify; }
    }).catch(function () { if (c.parentNode) { c.parentNode.removeChild(c); } });
  }

  /* ---------- Démarrage ---------- */
  function boot() {
    injectStyle();
    autoMountReport();
    if ((location.pathname.split('/').pop() || '') === 'account.html') { setTimeout(mountAccountBadge, 1200); }
    var p = location.pathname.split('/').pop() || '';
    if (['login.html', 'register.html', 'otp.html', 'recovery.html', 'index.html', 'onboarding.html'].indexOf(p) < 0) { setTimeout(checkPendingRatings, 2500); }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }

  window.LCVSecurity = {
    version: '1.0',
    openPhoneVerify: openPhoneVerify,
    reportScam: reportScam,
    mountReport: mountReport,
    openBoost: openBoost,
    openBoostStats: openBoostStats,
    checkPendingRatings: checkPendingRatings,
    esc: esc
  };
})();
