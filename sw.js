const CACHE_NAME = 'dompetku-shell-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './js/pwa.js',
  './js/storage-idb.js',
  './js/auth.js',
  './js/drive-storage.js',
  './js/sync-manager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Jangan cache API Google Drive / OAuth
  if (request.url.includes('googleapis.com') || request.url.includes('accounts.google.com')) {
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((res) => {
          if (request.method === 'GET' && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
