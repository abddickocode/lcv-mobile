/* geo.js - position de l'utilisateur pour le tri par distance (DEME) et les alertes de proximité.
 * - La position est gardée 30 minutes dans le navigateur.
 * - Si l'utilisateur est connecté, elle est transmise à l'API (précision ~100 m) au plus une fois toutes les 6 heures.
 * - Aucune demande d'autorisation n'est faite sans action de l'utilisateur ; si l'autorisation a déjà été accordée, la position est lue sans bruit. */
(function () {
  var KEY = 'lcv_geo', SYNC = 'lcv_geo_sync', API = 'https://api.lecoinventes.com/services.php', AUTH = 'lecoinventes_auth_v2';
  function token() { try { var a = JSON.parse(localStorage.getItem(AUTH) || '{}'); return (a.auth && a.auth.token) || ''; } catch (e) { return ''; } }
  function cached(maxAgeMs) {
    try { var g = JSON.parse(localStorage.getItem(KEY) || 'null'); if (g && Date.now() - g.t < (maxAgeMs || 1800000)) return g; } catch (e) {}
    return null;
  }
  function store(pos) {
    var g = { lat: pos.coords.latitude, lng: pos.coords.longitude, t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {}
    sync(g); return g;
  }
  function sync(g) {
    var tk = token(); if (!tk) return;
    try { var last = +localStorage.getItem(SYNC) || 0; if (Date.now() - last < 21600000) return; localStorage.setItem(SYNC, String(Date.now())); } catch (e) {}
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
      body: JSON.stringify({ action: 'set_position', latitude: g.lat, longitude: g.lng }) }).catch(function () {});
  }
  function read(cb, opts) {
    if (!navigator.geolocation) { cb(null, 'unsupported'); return; }
    navigator.geolocation.getCurrentPosition(function (p) { cb(store(p)); },
      function (e) { cb(null, e && e.code === 1 ? 'denied' : 'unavailable'); },
      opts || { timeout: 10000, maximumAge: 300000, enableHighAccuracy: false });
  }
  window.LcvGeo = {
    cached: cached,
    /* Lecture silencieuse : cache, sinon position si l'autorisation est déjà accordée, sinon null (pas de fenêtre système). */
    silent: function (cb) {
      var c = cached(); if (c) { cb(c); return; }
      if (!navigator.permissions || !navigator.permissions.query) { cb(null, 'prompt'); return; }
      navigator.permissions.query({ name: 'geolocation' }).then(function (r) {
        if (r.state === 'granted') read(cb); else cb(null, r.state);
      }, function () { cb(null, 'prompt'); });
    },
    /* À appeler depuis un clic : ouvre la fenêtre d'autorisation du navigateur ou de l'application. */
    request: function (cb) { read(cb); },
    km: function (v) { return v == null ? '' : (v < 1 ? 'moins de 1 km' : String(v).replace('.', ',') + ' km'); }
  };
})();
