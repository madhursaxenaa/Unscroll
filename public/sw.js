/* Unscroll service worker: keeps the app shell on the phone so it opens fast and works offline.
   It never caches anything from other sites, and never stores personal data (that lives in localStorage). */
const VERSION = 'unscroll-v1';
// The main screens, saved at install so the app opens offline on any of them.
const PAGES = ['/', '/explore', '/pick', '/ask', '/day', '/day/plans', '/library/collections', '/profile', '/releases', '/cinema', '/journeys', '/notifications', '/settings', '/privacy'];
const SHELL = [...PAGES, '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // Pages: try the network first so updates show up; offline, use the saved copy of that page
  // (saved by address, ignoring ?query), or the home page if this one was never opened.
  if (req.mode === 'navigate') {
    const key = url.origin + url.pathname;
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(key, copy)); } return res; })
        .catch(() => caches.match(key).then((r) => r || caches.match('/')).then((r) => r || Response.error())),
    );
    return;
  }

  // Built files have a content hash in their name, so a saved copy never goes stale.
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }

  // Icons and the manifest: answer from the cache, refresh it in the background.
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; });
        return hit || net;
      }),
    );
  }
});
