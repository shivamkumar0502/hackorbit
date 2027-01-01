// Shows reminders and a friendly page when offline. It does not cache the app, so updates appear at once.
const offline = '/offline.html';
self.addEventListener('install', event => event.waitUntil(caches.open('hackorbit-v1').then(cache => cache.add(offline)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => { if (event.request.mode === 'navigate') event.respondWith(fetch(event.request).catch(() => caches.match(offline))); });
self.addEventListener('push', event => {
  let data = {}; try { data = event.data.json(); } catch { /* Use the default text. */ }
  event.waitUntil(self.registration.showNotification(data.title || 'HackOrbit', { body: data.body || 'Time for one problem.', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'daily-reminder', data: { url: data.url || '/practice' } }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/practice', self.location.origin);
  event.waitUntil(self.clients.openWindow(url.origin === self.location.origin ? url.href : '/practice'));
});
