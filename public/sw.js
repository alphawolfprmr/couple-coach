// Keeps the app opening without signal. Personal data never goes in this cache.
const C = 'coach-v5';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(['/', '/boot.webp']))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || e.request.cache === 'no-store') return; // no-store is the app asking whether there is a newer version
  const save = (r) => { if (r.ok) { const copy = r.clone(); caches.open(C).then((c) => c.put(e.request.mode === 'navigate' ? '/' : e.request, copy)); } return r; };
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(save).catch(() => caches.match('/')));
  else e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)));
});
// The coach saying hello.
self.addEventListener('push', (e) => { let m = {}; try { m = e.data.json(); } catch { /* show something anyway, phones require it */ } e.waitUntil(self.registration.showNotification(m.title || 'Your coach', { body: m.body || 'I’m here when you’re ready.', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'coach', data: { go: m.go || 'today' } })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); const go = e.notification.data?.go || 'today'; e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { if (l[0]) { l[0].postMessage({ go }); return l[0].focus(); } return clients.openWindow('/#' + go); })); });
