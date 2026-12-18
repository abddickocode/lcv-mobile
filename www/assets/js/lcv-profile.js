/*
 * LCV - page Profil : enrichissements (completion du profil, raccourcis, membres bloques, export des donnees, verification d'identite).
 * Charge en fin de account.html. Ne modifie aucune API existante ; la liste des membres bloques utilise chat_api.php (action get_blocked_users).
 */
(function () {
  'use strict';
  var AUTH_KEY = 'lecoinventes_auth_v2';
  var API_IDENTITY = 'https://api.lecoinventes.com/identity_verification.php';
  var API_CHAT = 'https://api.lecoinventes.com/chat_api.php';
  var identity = { loaded: false, verified: false, pending: false };
  var blockedLoaded = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { var a = JSON.parse(localStorage.getItem(AUTH_KEY)); return (a && a.auth && a.auth.token) || ''; } catch (e) { return ''; } }
  function user() { try { return (typeof AppState !== 'undefined' && AppState.currentUser) || null; } catch (e) { return null; } }
  function toast(type, title, msg) { try { if (typeof showNotification === 'function') { showNotification(type, title, msg); } } catch (e) {} }
  function call(name) { try { if (typeof window[name] === 'function') { window[name](); return true; } } catch (e) {} return false; }

  /* ---------- completion du profil ---------- */
  function steps(u) {
    return [
      { ok: !!u.profile_picture_url, label: 'Ajouter une photo de profil', act: 'photo', btn: 'Ajouter' },
      { ok: !!(u.first_name && u.last_name), label: 'Renseigner votre nom complet', act: 'edit', btn: 'Compléter' },
      { ok: !!(u.city && u.address), label: 'Indiquer votre adresse et votre ville', act: 'edit', btn: 'Compléter' },
      { ok: !!(u.neighborhood || (u.latitude != null && u.longitude != null)), label: 'Enregistrer votre localisation', act: 'location', btn: 'Ajouter' },
      { ok: !!(u.verified_email || u.email_verified), label: 'Vérifier votre adresse email', act: null, btn: '' }
    ];
  }
  function runAct(a) {
    if (a === 'photo') { var i = $('profileImageInput'); if (i) { i.click(); } }
    else if (a === 'edit') { call('showEditProfileModal'); }
    else if (a === 'location') { if (!call('showLocationModal')) { call('showEditProfileModal'); } }
      }
  function renderCompletion(u) {
    var host = document.querySelector('.profile-page .tabs-section');
    if (!host) { return; }
    var box = $('pfCompletion');
    if (!box) { box = document.createElement('section'); box.id = 'pfCompletion'; box.className = 'pf-card'; host.parentNode.insertBefore(box, host); }
    var st = steps(u), done = st.filter(function (s) { return s.ok; }).length, pct = Math.round(done / st.length * 100);
    var html = '<div class="pf-meter-row"><div><h3><i class="fas fa-circle-check"></i>Compléter mon profil</h3></div><strong>' + pct + '%</strong></div>' +
      '<div class="pf-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div>';
    if (pct < 100) {
      html += '<p class="pf-sub" style="margin-top:10px">Un profil complet inspire confiance aux acheteurs et aux vendeurs.</p><ul class="pf-steps">';
      st.forEach(function (s, i) {
        html += '<li class="' + (s.ok ? 'done' : '') + '"><span class="pf-dot">' + (s.ok ? '<i class="fas fa-check"></i>' : '') + '</span><span>' + esc(s.label) + '</span>' +
          (!s.ok && s.act ? '<button type="button" data-pf-act="' + s.act + '">' + esc(s.btn) + '</button>' : '') + '</li>';
      });
      html += '</ul>';
    } else {
      html += '<p class="pf-sub" style="margin:10px 0 0">Votre profil est complet.</p>';
    }
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('[data-pf-act]'), function (b) { b.addEventListener('click', function () { runAct(b.getAttribute('data-pf-act')); }); });
  }

  /* ---------- badge Verifie ---------- */
  function addVerifiedBadge() {
    var c = $('userBadges');
    if (!c || !identity.verified || c.querySelector('.pf-id-badge')) { return; }
    var s = document.createElement('span');
    s.className = 'badge badge-verified pf-id-badge';
    s.innerHTML = '<i class="fas fa-circle-check"></i> Identité vérifiée';
    c.insertBefore(s, c.firstChild);
  }
  function loadIdentity() {
    if (identity.loaded || !token()) { return; }
    identity.loaded = true;
    fetch(API_IDENTITY + '?action=status', { headers: { 'Authorization': 'Bearer ' + token(), 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.success) {
          identity.verified = !!d.id_verified;
          identity.pending = !!(d.request && d.request.status === 'PENDING');
          addVerifiedBadge();
        }
      }).catch(function () {});
  }

  /* ---------- raccourcis ---------- */
  function renderShortcuts() {
    var tab = $('overviewTab');
    if (!tab || $('pfShortcuts')) { return; }
    var rows = [
      { ico: 'fa-circle-half-stroke', t: 'Apparence', s: 'Mode jour, nuit ou verre liquide', fn: 'theme' },
      { ico: 'fa-volume-high', t: 'Assistant vocal', s: 'Guidage audio en français et en langues locales', fn: 'voice' },
      { ico: 'fa-bullhorn', t: 'Mes annonces', s: 'Publier, modifier, suivre', href: 'catalog.html' },
      { ico: 'fa-heart', t: 'Mes favoris', s: 'Annonces enregistrées', href: 'wishlist.html' },
      { ico: 'fa-bell', t: 'Mes alertes', s: 'Recherches suivies', href: 'alerts.html' },
      { ico: 'fa-circle-question', t: 'Aide et support', s: 'Une question, un problème', href: 'support.html' }
    ];
    var html = '<section class="pf-card" id="pfShortcuts"><h3><i class="fas fa-grip"></i>Raccourcis</h3><ul class="pf-list" style="margin-top:6px">';
    rows.forEach(function (r) {
      if (r.fn === 'voice' && !(window.lcvVoice && window.lcvVoice.open)) { return; }
      if (r.fn === 'theme' && !(window.lcvTheme && window.lcvTheme.open)) { return; }
      var inner = '<span class="pf-ico"><i class="fas ' + r.ico + '"></i></span><span class="pf-txt"><b>' + esc(r.t) + '</b><small>' + esc(r.s) + '</small></span><i class="fas fa-chevron-right pf-go"></i>';
      html += '<li>' + (r.href ? '<a class="pf-row" href="' + r.href + '">' + inner + '</a>' : '<button type="button" class="pf-row" data-pf-fn="' + r.fn + '">' + inner + '</button>') + '</li>';
    });
    html += '</ul></section>';
    tab.insertAdjacentHTML('afterbegin', html);
    Array.prototype.forEach.call(tab.querySelectorAll('[data-pf-fn]'), function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-pf-fn');
        if (f === 'theme' && window.lcvTheme) { window.lcvTheme.open(); }
        if (f === 'voice' && window.lcvVoice) { window.lcvVoice.open(); }
      });
    });
  }

  /* ---------- confidentialite : note + membres bloques ---------- */
  function tunePrivacy() {
    var sel = $('showPhoneNumber');
    if (sel && !$('pfPhoneNote')) {
      var grp = sel.closest('.form-group');
      if (grp) {
        var lab = grp.querySelector('.form-label'); if (lab) { lab.textContent = 'Numéro visible sur mes annonces'; }
        grp.insertAdjacentHTML('afterend', '<div class="pf-note" id="pfPhoneNote">Votre numéro n’est jamais transmis dans la messagerie : les échanges et négociations se font dans l’application, ce qui protège aussi vos transactions. Choisissez « Non » pour ne pas l’afficher du tout.</div>');
      }
    }
    var tab = $('privacyTab');
    if (tab && !$('pfBlocked')) {
      tab.insertAdjacentHTML('beforeend', '<section class="pf-card" id="pfBlocked" style="margin-top:14px"><h3><i class="fas fa-user-slash"></i>Membres bloqués</h3><p class="pf-sub">Un membre bloqué ne peut plus vous écrire, vous faire d’offre ni acheter vos annonces.</p><div id="pfBlockedBody"><p class="pf-sub" style="margin:0">Chargement...</p></div></section>');
    }
  }
  function renderBlocked(list) {
    var b = $('pfBlockedBody'); if (!b) { return; }
    if (!list.length) { b.innerHTML = '<p class="pf-sub" style="margin:0">Vous n’avez bloqué aucun membre.</p>'; return; }
    b.innerHTML = '<ul class="pf-list">' + list.map(function (m) {
      var ini = (m.name || 'M').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
      var d = m.blocked_at ? new Date(String(m.blocked_at).replace(' ', 'T')) : null;
      var when = d && !isNaN(d) ? 'Bloqué le ' + d.toLocaleDateString('fr-FR') : '';
      return '<li><span class="pf-ico" style="font-weight:700;font-size:13px">' + esc(ini) + '</span><span class="pf-txt"><b>' + esc(m.name) + '</b><small>' + esc(when) + '</small></span>' +
        '<button type="button" class="pf-mini" data-pf-unblock="' + esc(m.uuid) + '">Débloquer</button></li>';
    }).join('') + '</ul>';
    Array.prototype.forEach.call(b.querySelectorAll('[data-pf-unblock]'), function (btn) {
      btn.addEventListener('click', function () { unblock(btn.getAttribute('data-pf-unblock'), btn); });
    });
  }
  function chat(payload) {
    var u = user() || {};
    payload.user_uuid = u.uuid || '';
    return fetch(API_CHAT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token() }, body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
  }
  function loadBlocked() {
    var b = $('pfBlockedBody'); if (!b || !token()) { return; }
    chat({ action: 'get_blocked_users' }).then(function (d) {
      blockedLoaded = true;
      if (d && d.success) { renderBlocked((d.data && d.data.blocked) || []); }
      else { b.innerHTML = '<p class="pf-sub" style="margin:0">La liste est momentanément indisponible.</p>'; }
    }).catch(function () { b.innerHTML = '<p class="pf-sub" style="margin:0">La liste est momentanément indisponible.</p>'; });
  }
  function unblock(uuid, btn) {
    if (!uuid) { return; }
    btn.disabled = true; btn.textContent = '...';
    chat({ action: 'unblock_user', block_user_uuid: uuid }).then(function (d) {
      if (d && d.success) { toast('success', 'Membre débloqué', 'Ce membre peut de nouveau vous contacter.'); loadBlocked(); }
      else { btn.disabled = false; btn.textContent = 'Débloquer'; toast('error', 'Erreur', (d && d.message) || 'Action impossible.'); }
    }).catch(function () { btn.disabled = false; btn.textContent = 'Débloquer'; toast('error', 'Erreur', 'Connexion impossible.'); });
  }

  /* ---------- securite : export des donnees ---------- */
  function renderExport() {
    var tab = $('securityTab');
    if (!tab || $('pfExport')) { return; }
    tab.insertAdjacentHTML('afterbegin', '<section class="pf-card" id="pfExport"><h3><i class="fas fa-file-arrow-down"></i>Mes données</h3><p class="pf-sub">Téléchargez une copie des informations de votre compte (profil, statistiques, solde) au format JSON.</p><button type="button" class="btn-action btn-primary" id="pfExportBtn"><i class="fas fa-download"></i> Exporter mes données</button></section>');
    $('pfExportBtn').addEventListener('click', function () {
      var s = (typeof AppState !== 'undefined') ? AppState : {};
      var clean = function (o) {
        var out = {}; Object.keys(o || {}).forEach(function (k) { if (!/pass|token|secret|hash|otp/i.test(k)) { out[k] = o[k]; } }); return out;
      };
      var data = { exporte_le: new Date().toISOString(), profil: clean(s.currentUser), statistiques: s.statistics || null, solde: s.balance || null };
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lecoinvente-mes-donnees.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
  }

  /* ---------- orchestration ---------- */
  function enhance() {
    var u = user(); if (!u) { return; }
    renderShortcuts(); tunePrivacy(); renderExport(); renderCompletion(u); loadIdentity(); addVerifiedBadge();
    if (!blockedLoaded) { loadBlocked(); }
    var rl = $('userRole'); if (rl && identity.verified && !rl.getAttribute('data-pf')) { rl.setAttribute('data-pf', '1'); }
  }
  function wrap(name, after) {
    var orig = window[name]; if (typeof orig !== 'function') { return; }
    window[name] = function () { var r = orig.apply(this, arguments); try { after(); } catch (e) {} return r; };
  }
  function boot() {
    wrap('displayPrivacySettings', enhance);
    wrap('displayBadges', addVerifiedBadge);
    wrap('displayUserInfo', function () { var u = user(); if (u && $('pfCompletion')) { renderCompletion(u); } });
    if (user()) { enhance(); }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
