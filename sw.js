/* Horus Heresy Reading Guide 4.0.0: offline copy.
   Each version keeps one complete, matching set of files, so the app opens instantly and works offline. */
const VERSION = '4.0.0';
const CACHE = 'hhrg-' + VERSION;
const v = (file) => `${file}?v=${VERSION}`;
const CODE = ['./', v('boot.js'), v('app.css'), v('books.js'), v('app.js')];
const REST = [v('manifest.webmanifest'), v('icons/icon-192.png'), v('icons/art.webp'),
  'fonts/barlow-400.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-condensed-700.woff2', 'fonts/barlow-semi-condensed-600.woff2'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all([...CODE, ...REST].map(async (url) => {
    const res = await fetch(url, { cache: url === './' ? 'no-cache' : 'default' });
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    // Just after a release the old file can still be served for a moment. Never store a mixed set: give up,
    // and the browser tries again on the next visit.
    if (CODE.includes(url) && !(await res.clone().text()).includes(VERSION)) throw new Error(`${url} is still the old version`);
    await cache.put(url, res);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('hhrg-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const home = e.request.mode === 'navigate' && url.pathname === new URL('./', self.location).pathname;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(home ? './' : e.request)) || fetch(e.request))());
});
