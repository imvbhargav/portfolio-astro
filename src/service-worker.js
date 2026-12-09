const CACHE_PREFIX = 'bhargav-portfolio-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const precachedPaths = new Set(PRECACHE);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE.map((path) => new Request(path, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;

  let path = url.pathname;
  if (!precachedPaths.has(path) && precachedPaths.has(path + '/')) path += '/';
  if (precachedPaths.has(path)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(path)) ?? fetch(request);
    })());
  } else if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const fallback = await cache.match('/offline.html');
        return fallback ? new Response(fallback.body, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }) : Response.error();
      }
    })());
  }
});
