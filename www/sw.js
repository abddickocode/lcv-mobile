/* Service worker LCV : notifications push (Web Push). */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { title: 'Le Coin Ventes', body: event.data ? event.data.text() : '' }; }
  // Message Firebase (FCM web) : les champs sont dans data (et notification s'il y en a une) ; le Web Push du serveur les met à la racine.
  if (d && (d.data || d.notification)) { d = Object.assign({}, d.data || {}, d.notification || {}); }
  var title = d.title || 'Le Coin Ventes';
  var opts = {
    body: d.body || '',
    icon: d.icon || 'assets/images/logo.png',
    badge: d.badge || 'assets/images/logo.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || 'notification.html', type: d.type || '' },
    requireInteraction: d.urgency === 'high',
    silent: false,
    vibrate: [200, 100, 200]
  };
  if (d.image) opts.image = d.image;
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = new URL((event.notification.data && event.notification.data.url) || 'notification.html', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.split('#')[0] === url.split('#')[0] && 'focus' in c) return c.focus();
    }
    for (var j = 0; j < list.length; j++) {
      if ('navigate' in list[j] && 'focus' in list[j]) return list[j].focus().then(function (w) { return w.navigate(url); });
    }
    return self.clients.openWindow(url);
  }));
});

/* Le navigateur a renouvelé l'abonnement : l'application le ré-enregistre à la prochaine ouverture. */
self.addEventListener('pushsubscriptionchange', function (event) {
  event.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(function (list) {
    list.forEach(function (c) { c.postMessage({ type: 'push-resubscribe' }); });
  }));
});
