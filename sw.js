/* Miale ya Tumaini · service worker
   Precaches the shell and serves offline.html for navigations when offline.
   Bump CACHE_NAME whenever a shell file changes. */
const CACHE_NAME = 'miale-shell-v10';
const SHELL = ['./', './index.html', './styles.css', './css/site.css', './css/admin2.css', './config.js', './supabase-client.js', './app.js', './ux.js', './admin.js', './offline.html',
  './modules/comfort.js', './modules/notice.js', './modules/story.js', './modules/give.js', './modules/faq.js', './modules/help.js', './modules/share.js', './modules/polish.js', './modules/retain.js', './modules/modern.js',
  './admin-modules/pages.js', './admin-modules/data.js', './admin-modules/records.js', './admin-modules/shell.js', './vendor/supabase.min.js', './vendor/qrcode.js',
  './fonts/fonts.css', './fonts/bricolage-grotesque-latin-wght-normal.woff2', './fonts/figtree-latin-wght-normal.woff2',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./offline.html')));
    return;
  }
  /* anything else from this site: cached copy first, refreshed in the background, kept for offline use */
  event.respondWith(caches.open(CACHE_NAME).then((c) => c.match(req).then((hit) => {
    const net = fetch(req).then((res) => { if (res && res.ok && res.type === 'basic') c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
