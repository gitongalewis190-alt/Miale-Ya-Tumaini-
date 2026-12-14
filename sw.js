/* Miale ya Tumaini · service worker
   Precaches the shell and serves offline.html for navigations when offline.
   Bump CACHE_NAME whenever a shell file changes. */
const CACHE_NAME = 'miale-shell-v30';
const SHELL = ['./', './index.html', './styles.css', './css/site.css', './css/admin2.css', './config.js', './supabase-client.js', './app.js', './ux.js', './admin.js', './offline.html',
  './modules/comfort.js', './modules/notice.js', './modules/story.js', './modules/give.js', './modules/faq.js', './modules/help.js', './modules/share.js', './modules/polish.js', './modules/retain.js', './modules/modern.js',
  './admin-modules/pages.js', './admin-modules/design.js', './admin-modules/layout.js', './admin-modules/data.js', './admin-modules/records.js', './admin-modules/shell.js', './vendor/supabase.min.js', './vendor/qrcode.js',
  './fonts/fonts.css', './fonts/bricolage-grotesque-latin-wght-normal.woff2', './fonts/figtree-latin-wght-normal.woff2',
  './css/admin3.css', './css/redesign.css', './css/arten-host.css', './assets/arten/arten-shell.css', './assets/arten/arten-shell.js', './assets/arten/flower.jpg', './knowledge.md',
  './modules/features.js', './modules/media2.js', './modules/arten-public.js', './modules/landing.js', './modules/arten-host.js',
  './admin-modules/protect.js', './admin-modules/library.js', './admin-modules/hero.js', './admin-modules/media2.js', './admin-modules/control.js', './admin-modules/weekly.js', './admin-modules/review.js', './admin-modules/arten.js', './admin-modules/home.js', './css/v14.css', './modules/v14.js', './modules/exitfx.js', './admin-modules/places.js', './modules/arten-aware.js', './admin-modules/arten-feed.js', './admin-modules/guide2.js', './modules/blog.js', './admin-modules/aihand.js', './admin-modules/blog.js', './admin-modules/people.js',
  './css/sig-base.css', './css/sig-nav.css', './css/sig-hero.css', './css/sig-work.css', './css/sig-media.css', './css/sig-act.css', './css/sig-foot.css', './css/sig-motion.css', './css/sig-depth.css', './modules/sig/depth.js', './modules/sig/core.js', './modules/sig/nav.js', './modules/sig/hero.js', './modules/sig/work.js', './modules/sig/media.js', './modules/sig/act.js', './modules/sig/foot.js',
  './icons/svg/give.svg', './icons/svg/help.svg', './icons/svg/hands.svg', './icons/svg/learn.svg', './icons/svg/phone.svg',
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
