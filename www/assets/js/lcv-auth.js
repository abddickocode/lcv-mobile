/* lcv-auth.js - Ajoute le jeton de connexion (Authorization: Bearer) aux appels vers les API de messagerie,
 * transactions, paiements, litiges, favoris, annonces, abonnements, notifications et support. Le serveur ne fait plus confiance au seul user_uuid.
 * A charger dans <head>, SANS defer, avant les autres scripts de la page.
 * Sur une reponse 401 (session expiree), redirige une fois vers la page de connexion. */
(function () {
  'use strict';
  if (window.__lcvAuthPatched || !window.fetch) { return; }
  window.__lcvAuthPatched = true;

  var AUTH_KEY = 'lecoinventes_auth_v2';
  var SECURED = /\/(chat_api|my_transactions|transaction_details|dispute_api|conversations|favorites|payment|chat_upload|catalog|topup|om|subscriptions|voucher|my_listings|edit_listing|create_listing|history|invoice|support|support_api|jago|product_api|notification|get_notification|get_subscription|toggle_favorite|get_listings|business_api)\.php(\?|$)/;

  function token() {
    try {
      var a = JSON.parse(localStorage.getItem(AUTH_KEY) || '{}');
      return (a.auth && a.auth.token) || a.token || '';
    } catch (e) { return ''; }
  }
  function urlOf(input) {
    try { return typeof input === 'string' ? input : (input && input.url) || ''; } catch (e) { return ''; }
  }
  function hasAuthHeader(h) {
    if (!h) { return false; }
    if (typeof Headers !== 'undefined' && h instanceof Headers) { return h.has('Authorization'); }
    if (Array.isArray(h)) { return h.some(function (p) { return String(p[0]).toLowerCase() === 'authorization'; }); }
    return Object.keys(h).some(function (k) { return k.toLowerCase() === 'authorization'; });
  }

  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = urlOf(input);
    if (!SECURED.test(url) || url.indexOf('api.lecoinventes.com') === -1 && /^https?:/i.test(url)) {
      return nativeFetch(input, init);
    }
    var tk = token();
    if (tk) {
      init = init || {};
      var existing = init.headers || (typeof Request !== 'undefined' && input instanceof Request ? input.headers : null);
      if (!hasAuthHeader(existing)) {
        var h = {};
        if (existing) {
          if (typeof Headers !== 'undefined' && existing instanceof Headers) { existing.forEach(function (v, k) { h[k] = v; }); }
          else if (Array.isArray(existing)) { existing.forEach(function (p) { h[p[0]] = p[1]; }); }
          else { for (var k in existing) { if (Object.prototype.hasOwnProperty.call(existing, k)) { h[k] = existing[k]; } } }
        }
        h['Authorization'] = 'Bearer ' + tk;
        init = Object.assign({}, init, { headers: h });
      }
    }
    return nativeFetch(input, init).then(function (resp) {
      // Session expiree : on ne redirige que si un jeton etait bien envoye (un visiteur anonyme reste sur sa page publique)
      if (resp && resp.status === 401 && tk) {
        try {
          if (!sessionStorage.getItem('lcv_401_redirect')) {
            sessionStorage.setItem('lcv_401_redirect', '1');
            setTimeout(function () { location.href = 'login.html?redirect=' + encodeURIComponent(location.href); }, 300);
          }
        } catch (e) { /* ignore */ }
      }
      if (resp && resp.ok) { try { sessionStorage.removeItem('lcv_401_redirect'); } catch (e) { /* ignore */ } }
      return resp;
    });
  };
})();

// Notifications : charge le centre de notifications (fenêtres d'alerte et notifications push) sur toutes les pages pour un utilisateur connecté.
(function () {
  'use strict';
  var SKIP = /\/(login|register|otp|logout|recovery|index|onboarding|no-connection|notification|chat|game|chess|tuto)(\.html)?$/i;
  function hasToken() {
    try { var a = JSON.parse(localStorage.getItem('lecoinventes_auth_v2') || '{}'); return !!((a.auth && a.auth.token) || a.token); } catch (e) { return false; }
  }
  function load() {
    if (SKIP.test(location.pathname) || !hasToken()) return;
    if (window.notificationCenter || document.querySelector('script[src*="notification.js"]')) return;
    var s = document.createElement('script'); s.src = 'assets/js/notification.js?v=2'; s.async = true; document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
