// Keeps the app's own files on the phone so it opens without internet. Change V with every release.
const V = 'budget-2';
const FILES = ['./', './index.html', './style.css', './app.js', './core.js', './manifest.webmanifest', './fonts/instrument-sans.woff2', './fonts/instrument-sans-ext.woff2', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('budget-') && k !== V).map((k) => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', (e) => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
