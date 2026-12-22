/* Keeps the app shell for offline use and shows notifications. No personal records are cached here. */
const V = 'hisab-__VERSION__', FILES = ['./', 'react.js', 'icons.js', 'i18n.js', 'bn.js', 'core.js', 'html.js', 'store.js', 'ui.js', 'forms.js', 'nudge.js', 'people.js', 'klass.js', 'proof.js', 'pages.js', 'giving.js', 'tuition.js', 'reports.js', 'sample.js', 'help.js', 'config.js', 'auth.js', 'app.js', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hisab-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.host)) return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => { const c = x.clone(); caches.open(V).then(k => k.put(e.request, c)); return x; })));
  if (u.origin === location.origin && !e.request.headers.has('authorization') && (e.request.mode === 'navigate' || FILES.includes(u.pathname.split('/').pop()))) e.respondWith(fetch(e.request).then(x => { if (x.ok) { const c = x.clone(); caches.open(V).then(k => k.put(e.request, c)); } return x; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { } e.waitUntil(self.registration.showNotification(d.title || 'HISAB', { body: d.body || '', icon: 'icon-192.png', badge: 'badge.png', tag: d.tag || 'hisab', data: d.go || '' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./#alerts'))); });
