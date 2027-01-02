/* DompetKu Service Worker — Full Offline Support (Local + CDN Cache + Seasonal Theme) */
const CACHE_NAME = 'dompetku-offline-v3.3.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './theme-config.json',
  './icon-192.png',
  './icon-512.png'
];

const CDN_ASSETS = [
  'https://cdn.tailwindcss.com/3.4.17',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js',
  'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
];

const CACHEABLE_HOSTS = [
  'cdn.tailwindcss.com',
  'cdn.jsdelivr.net',
  'cdn.sheetjs.com',
  'unpkg.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

const BYPASS_HOSTS = [
  'accounts.google.com',
  'www.googleapis.com',
  'oauth2.googleapis.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(
      CORE_ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {}))
    );
    await Promise.allSettled(
      CDN_ASSETS.map(async (url) => {
        try {
          const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
          if (res && (res.ok || res.type === 'opaque')) {
            await cache.put(url, res);
          }
        } catch (_) {
          try {
            const opaque = await fetch(url, { mode: 'no-cors', credentials: 'omit' });
            if (opaque) await cache.put(url, opaque);
          } catch (__) {}
        }
      })
    );
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (BYPASS_HOSTS.includes(url.hostname) || url.pathname.startsWith('/api/')) {
    return;
  }

  // theme-config.json: network-first so GitHub theme changes apply promptly while still working offline
  if (url.pathname.endsWith('/theme-config.json')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_) {
        const cached = await caches.match(req);
        if (cached) return cached;
        return new Response(JSON.stringify({ activeTheme: 'default' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    })());
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('./index.html', fresh.clone());
        }
        return fresh;
      } catch (_) {
        const cached = (await caches.match(req)) || (await caches.match('./index.html')) || (await caches.match('./'));
        if (cached) return cached;
        return new Response('Offline — buka aplikasi sekali saat online agar tersimpan di perangkat.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  const isSameOrigin = url.origin === self.location.origin;
  const isKnownCdn = CACHEABLE_HOSTS.includes(url.hostname);
  if (isSameOrigin || isKnownCdn) {
    event.respondWith((async () => {
      const cached = await caches.match(req, { ignoreSearch: false });
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && (fresh.ok || fresh.type === 'opaque')) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
  }
});
