'use strict';
const CACHE = 'pianora-web-dba8a8dabb';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./Pianora.css?v=dba8a8dabb",
  "./Pianora-bia.css?v=dba8a8dabb",
  "./Pianora-bia2.css?v=dba8a8dabb",
  "./Pianora-nhac.js?v=dba8a8dabb",
  "./Pianora-luyen-ngon.js?v=dba8a8dabb",
  "./Pianora-dan.js?v=dba8a8dabb",
  "./Pianora-hand.js?v=dba8a8dabb",
  "./Pianora-hand3d.js?v=dba8a8dabb",
  "./Pianora-ngon.js?v=dba8a8dabb",
  "./Pianora-xml.js?v=dba8a8dabb",
  "./Pianora-midi.js?v=dba8a8dabb",
  "./Pianora-piano.js?v=dba8a8dabb",
  "./Pianora-am-thanh.js?v=dba8a8dabb",
  "./Pianora-app.js?v=dba8a8dabb"
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('pianora-web-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, clone));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
