// One service worker for two jobs: cache the app files (offline loading) and run MSW.
const CACHE = 'trip-planner-v1';

// On install, cache every built file, including lazy chunks that have not loaded yet.
async function precache() {
  const response = await fetch('/.vite/manifest.json');
  const manifest = await response.json();
  const files = Object.values(manifest).flatMap((chunk) => [
    chunk.file,
    ...(chunk.css ?? []),
  ]);
  const cache = await caches.open(CACHE);
  await cache.addAll(['/', ...files.map((file) => `/${file}`)]);
}

self.addEventListener('install', (event) => {
  // The dev server has no manifest; offline loading is for the production build.
  event.waitUntil(precache().catch(() => {}));
});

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
