self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/downloads/') ||
    url.pathname.startsWith('/images/')
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => new Response('Offline', { status: 503 })),
  );
});
