const CACHE_NAME = 'fisica1-duelo-v8';
const PRECACHE_URLS = [
  './',
  './index.html',
  './bank.json',
  './study_guide.json',
  './common_exercises.json',
  './manifest.webmanifest',
  './icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (response.ok) {
            await cache.put(url, response);
          }
        })
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isDynamicJson =
    url.pathname.endsWith('/bank.json') ||
    url.pathname.endsWith('/study_guide.json') ||
    url.pathname.endsWith('/common_exercises.json');
  const networkRequest =
    request.mode === 'navigate' || isDynamicJson
      ? new Request(request.url, { cache: 'no-cache' })
      : request;

  event.respondWith(
    fetch(networkRequest)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request.url, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request.url);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        throw new Error('Offline sin recurso en caché');
      })
  );
});
