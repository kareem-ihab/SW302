// One service worker for two jobs: cache the app files (offline loading) and run MSW.
const CACHE = 'trip-planner-v1';

// This listener is registered before MSW's, so app files never reach the mock.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api')) return;

  event.stopImmediatePropagation();
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Page loads ignore the query string, so /?tag=Food works offline too.
      const key = request.mode === 'navigate' ? '/' : request;
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(key, response.clone());
        return response;
      } catch {
        return (await cache.match(key, { ignoreVary: true })) ?? Response.error();
      }
    }),
  );
});

self.importScripts('/mockServiceWorker.js');
