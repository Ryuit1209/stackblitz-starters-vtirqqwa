const CACHE_VERSION = 'tidy-drawer-pwa-v8-6';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/items-realistic/drawer/sock.png',
  '/items-realistic/drawer/key.png',
  '/items-realistic/drawer/glasses.png',
  '/items-realistic/drawer/wallet.png',
  '/items-realistic/drawer/mug.png',
  '/items-realistic/drawer/perfume.png',
  '/items-realistic/drawer/comb.png',
  '/items-realistic/drawer/book.png',
  '/items-realistic/drawer/plant.png',
  '/items-realistic/drawer/remote.png',
  '/items-realistic/drawer/lipstick.png',
  '/items-realistic/drawer/accessory.png',
  '/items-realistic/tray/sock.png',
  '/items-realistic/tray/key.png',
  '/items-realistic/tray/glasses.png',
  '/items-realistic/tray/wallet.png',
  '/items-realistic/tray/mug.png',
  '/items-realistic/tray/perfume.png',
  '/items-realistic/tray/comb.png',
  '/items-realistic/tray/book.png',
  '/items-realistic/tray/plant.png',
  '/items-realistic/tray/remote.png',
  '/items-realistic/tray/lipstick.png',
  '/items-realistic/tray/accessory.png',
  '/drawers-realistic/walnut.webp',
  '/drawers-realistic/oak.webp',
  '/drawers-realistic/cream.webp',
  '/drawers-realistic/sage.webp',
  '/drawers-realistic/rose.webp',
  '/drawers-realistic/charcoal.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match('/index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
