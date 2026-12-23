// オフライン用。保存済みのものをすぐ出し、裏で新しいものを取っておく（更新は次に開いたときに反映）
const PREFIX = 'progeigo-tango-', CACHE = PREFIX + '1';
const FILES = ['./', 'style.css', 'words.js', 'app.js', 'manifest.webmanifest', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const net = fetch(url.href, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || net));
  e.waitUntil(net.catch(() => {}));
});
