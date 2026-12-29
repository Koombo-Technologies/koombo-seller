/* Cache only the generic offline document and fingerprinted public build assets. */
const BUILD_VERSION = (new URL(self.location.href).searchParams.get('v') || 'local').replace(/[^a-zA-Z0-9._-]/g, '-');
const CACHE_NAME = `koombo-seller-shell-${BUILD_VERSION}`;
const SHELL_URLS = [
  '/offline.html',
  '/pwa-192.png',
  '/pwa-512.png',
  '/pwa-maskable-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('koombo-seller-') && key !== CACHE_NAME).map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (SHELL_URLS.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE_NAME).then((cache) => cache.match(request, { ignoreSearch: true })).then((cached) => cached || fetch(request)));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match('/offline.html')) || Response.error();
    }));
    return;
  }

  // Next.js build assets are content-hashed and contain no seller-specific data.
  // Do not cache arbitrary images, route data, documents, or authenticated requests.
  if (!url.pathname.startsWith('/_next/static/') || request.headers.has('authorization')) return;

  event.respondWith(fetch(request).then((response) => {
    const cacheControl = response.headers.get('cache-control') || '';
    if (response.ok && response.type === 'basic' && !response.headers.has('set-cookie') &&
        !/private|no-store/i.test(cacheControl)) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {}));
    }
    return response;
  }).catch(async () => (await caches.match(request)) || Response.error()));
});

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || '' }; }
  const title = String(payload.title || 'Koombo Seller').slice(0, 100);
  const body = String(payload.body || 'You have an update from Koombo.').slice(0, 180);
  const path = typeof payload.url === 'string' && payload.url.startsWith('/') && !payload.url.startsWith('//')
    ? payload.url
    : '/';
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: '/pwa-192.png',
    badge: '/pwa-192.png',
    tag: String(payload.tag || `koombo-${Date.now()}`).slice(0, 120),
    timestamp: Number(payload.timestamp) || Date.now(),
    data: { path },
    renotify: false,
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path;
  const target = new URL(typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/', self.location.origin);
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
    const sameOriginClient = clients.find((client) => new URL(client.url).origin === self.location.origin);
    if (sameOriginClient) {
      await sameOriginClient.navigate(target.href);
      return sameOriginClient.focus();
    }
    return self.clients.openWindow(target.href);
  }));
});
