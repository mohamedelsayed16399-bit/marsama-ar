const CACHE = 'marsama-v163';
const PREFIX = 'marsama-';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/panels.js',
  './js/dialogs.js',
  './js/boot.js',
  './js/gif.js',
  './js/gif.worker.js',
  './js/lz-string.min.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/cover.png',
  './fonts/cairo-arabic.woff2',
  './fonts/cairo-latin.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // جولة 135: نمسح كاشات مرسمة بس — كل تطبيقات نفس أصل GitHub Pages بتتشارك Cache Storage
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  // جولة 138: stale-while-revalidate — الكاش بيرجّع فورًا (يفتح أوفلاين وفي نفس اللحظة)
  // والنسخة الجديدة بتتجاب في الخلفية وتتكتب، فمفيش نسخة قديمة مقفولة ومفيش انتظار للشبكة
  if (e.request.method !== 'GET') return;
  const req = e.request;
  const sameOrigin = new URL(req.url).origin === location.origin;
  const net = fetch(req).then(res => {
    if (sameOrigin && res && res.ok) {
      const copy = res.clone();
      return caches.open(CACHE).then(c => c.put(req, copy)).then(() => res);
    }
    return res;
  });
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => req.mode === 'navigate' ? caches.match('./index.html') : new Response('offline', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    })
  );
});
