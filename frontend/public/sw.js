// Service Worker untuk PWA PT. Asa Karoseri (Network-First + Auto-Bypass Localhost)
const CACHE_NAME = 'asa-karoseri-v2';
const IS_LOCALHOST =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Di localhost hapus seluruh cache agar dev server selalu live;
          // di hosting hapus cache versi lama (misal asa-karoseri-v1)
          if (IS_LOCALHOST || key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Jangan pernah cache atau intercept saat dijalankan di localhost (Vite dev / preview)
  if (IS_LOCALHOST) return;

  // Abaikan request Google Apps Script external API agar selalu live
  if (event.request.url.includes('script.google.com')) return;

  // Network-First: selalu ambil versi terbaru dari server jika online,
  // fallback ke cache hanya jika sedang offline
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
        });
      })
  );
});
