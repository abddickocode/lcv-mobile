/* push.js - notifications push (navigateur, PWA et application Capacitor).
 * - Chargé automatiquement par notification.js pour les utilisateurs connectés.
 * - Aucune fenêtre d'autorisation sans clic : un bandeau discret propose l'activation.
 * - Application native : plugin @capacitor/push-notifications (jeton FCM envoyé à l'API).
 * - Navigateur : service worker sw.js + abonnement Web Push (clés VAPID fournies par l'API). */
(function () {
  if (window.LcvPush) return;
  var API = 'https://api.lecoinventes.com/push_register.php', AUTH = 'lecoinventes_auth_v2';
  var K_DISMISS = 'lcv_push_dismiss', K_SYNC = 'lcv_push_sync', K_FCM = 'lcv_push_fcm';

  function token() { try { var a = JSON.parse(localStorage.getItem(AUTH) || '{}'); return (a.auth && a.auth.token) || a.token || ''; } catch (e) { return ''; } }
  function native() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  function plugin() { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications; }
  function platform() { try { return String(window.Capacitor.getPlatform()).toUpperCase() === 'IOS' ? 'IOS' : 'ANDROID'; } catch (e) { return 'ANDROID'; } }
  function pos() { var g = window.LcvGeo && window.LcvGeo.cached(86400000); return g ? { latitude: g.lat, longitude: g.lng } : {}; }
  function post(body) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token() }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).catch(function () { return { success: false }; });
  }
  function b64uToBytes(s) {
    var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o;
  }
  function bytesToB64u(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function config() { return fetch(API + '?action=config').then(function (r) { return r.json(); }).catch(function () { return {}; }); }

  /* ---------------- Navigateur ---------------- */
  function webSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function webSubscribe() {
    return loadFb().then(function (F) {
      if (F && F.vapidKey && F.config) return fcmWebSubscribe(F).then(function (ok) { return ok || webSubscribePush(); });
      return webSubscribePush();
    });
  }
  function webSubscribePush() {
    return config().then(function (c) {
      if (!c.web || !c.vapid_public) return false;
      return navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(c.vapid_public) });
        });
      }).then(function (sub) {
        return post(Object.assign({ action: 'subscribe', kind: 'WEBPUSH', subscription: {
          endpoint: sub.endpoint, keys: { p256dh: bytesToB64u(sub.getKey('p256dh')), auth: bytesToB64u(sub.getKey('auth')) } } }, pos()));
      }).then(function (r) { try { localStorage.setItem(K_SYNC, String(Date.now())); } catch (e) {} return !!(r && r.success); });
    }).catch(function () { return false; });
  }

  /* ---------------- Navigateur via Firebase (FCM web) ----------------
   * Actif seulement si assets/js/lcv-firebase-web.js contient une vapidKey. Sinon : Web Push du serveur (ci-dessus). */
  function loadFb() {
    if (window.LCV_FIREBASE) return Promise.resolve(window.LCV_FIREBASE);
    return new Promise(function (res) {
      var s = document.createElement('script'); s.src = 'assets/js/lcv-firebase-web.js';
      s.onload = function () { res(window.LCV_FIREBASE || null); }; s.onerror = function () { res(null); };
      document.head.appendChild(s);
    });
  }
  function fcmWebSubscribe(F) {
    var load = F.load || function (u) { return import(u); };
    return Promise.all([load(F.sdk + 'firebase-app.js'), load(F.sdk + 'firebase-messaging.js')]).then(function (m) {
      var A = m[0], M = m[1];
      return M.isSupported().then(function (ok) {
        if (!ok) return false;
        var app = (A.getApps && A.getApps().length) ? A.getApp() : A.initializeApp(F.config);
        return navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
          return M.getToken(M.getMessaging(app), { vapidKey: F.vapidKey, serviceWorkerRegistration: reg });
        }).then(function (tok) {
          if (!tok) return false;
          try { localStorage.setItem(K_FCM, tok); } catch (e) {}
          return post(Object.assign({ action: 'subscribe', kind: 'FCM', token: tok, platform: 'WEB' }, pos())).then(function (r) {
            try { localStorage.setItem(K_SYNC, String(Date.now())); } catch (e) {}
            return !!(r && r.success);
          });
        });
      });
    }).catch(function () { return false; });
  }

  /* ---------------- Application native ---------------- */
  var nativeBound = false;
  function nativeBind(P) {
    if (nativeBound) return; nativeBound = true;
    P.addListener('registration', function (t) {
      try { localStorage.setItem(K_FCM, t.value); } catch (e) {}
      post(Object.assign({ action: 'subscribe', kind: 'FCM', token: t.value, platform: platform() }, pos()));
    });
    P.addListener('pushNotificationActionPerformed', function (a) {
      var d = (a.notification && a.notification.data) || {}; if (d.url) location.href = d.url; else location.href = 'notification.html';
    });
  }
  function nativeRegister() {
    var P = plugin(); if (!P) return Promise.resolve(false);
    return P.requestPermissions().then(function (p) {
      if (p.receive !== 'granted') return false;
      nativeBind(P);
      return P.register().then(function () { return true; });
    }).catch(function () { return false; });
  }

  /* ---------------- Interface ---------------- */
  function status() {
    if (native()) return plugin() ? 'native' : 'unsupported';
    if (!webSupported()) return 'unsupported';
    return Notification.permission; // default | granted | denied
  }
  function enable() { return native() ? nativeRegister() : Notification.requestPermission().then(function (p) { return p === 'granted' ? webSubscribe() : false; }); }

  function banner() {
    if (document.getElementById('lcv-push-bar')) return;
    var css = document.createElement('style');
    css.textContent = '#lcv-push-bar{position:fixed;left:12px;right:12px;bottom:84px;z-index:9998;max-width:460px;margin:0 auto;background:#fff;color:#003153;border:1px solid rgba(0,49,83,.25);border-radius:10px;padding:12px 14px;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;display:flex;gap:12px;align-items:center;box-shadow:none}'
      + '#lcv-push-bar p{margin:0;flex:1}#lcv-push-bar button{border:1px solid #003153;border-radius:6px;padding:8px 12px;font:600 13px inherit;cursor:pointer;background:#003153;color:#fff}'
      + '#lcv-push-bar button.x{background:#fff;color:#003153;border-color:rgba(0,49,83,.3)}@media(min-width:992px){#lcv-push-bar{bottom:20px;left:auto;right:20px;margin:0}}';
    document.head.appendChild(css);
    var d = document.createElement('div'); d.id = 'lcv-push-bar'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Notifications');
    d.innerHTML = '<p>Recevez les messages, paiements et demandes de service près de vous, même lorsque l’application est fermée.</p><button type="button" class="ok">Activer</button><button type="button" class="x">Plus tard</button>';
    document.body.appendChild(d);
    d.querySelector('.ok').onclick = function () { d.remove(); enable(); };
    d.querySelector('.x').onclick = function () { d.remove(); try { localStorage.setItem(K_DISMISS, String(Date.now())); } catch (e) {} };
  }

  function showBannerIfAllowed() {
    var dis = 0; try { dis = +localStorage.getItem(K_DISMISS) || 0; } catch (e) {}
    if (Date.now() - dis < 14 * 86400000) return;
    setTimeout(banner, 2500);
  }

  function init() {
    if (!token()) return;
    if (native()) {
      var P = plugin(); if (!P) return;
      P.checkPermissions().then(function (p) {
        if (p.receive === 'granted') { nativeBind(P); P.register(); }
        else if (p.receive !== 'denied') showBannerIfAllowed();
      }).catch(function () {});
      return;
    }
    var s = status(); if (s === 'unsupported' || s === 'denied') return;
    if (s === 'granted') {
      var last = 0; try { last = +localStorage.getItem(K_SYNC) || 0; } catch (e) {}
      if (Date.now() - last > 86400000) webSubscribe();
      return;
    }
    showBannerIfAllowed();
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'push-resubscribe' && token()) webSubscribe(); });
  window.LcvPush = { status: status, enable: enable };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
