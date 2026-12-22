// Network first, so updates show up; the cache only serves when offline. Map tiles are not stored.
const CACHE = 'places-to-go-6';
const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'style.css', 'app.js', 'data/places.app.json', 'manifest.webmanifest', 'icon.svg', LEAFLET + '.css', LEAFLET + '.js']))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !u.href.startsWith(LEAFLET))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
