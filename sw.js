const CACHE = 'marsama-v136';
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
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit =>
      hit || fetch(e.request).then(res => {
        if (e.request.method === 'GET' && res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    )
  );
});
