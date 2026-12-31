'use strict';
const CACHE = 'pianora-web-2b48e20d9c';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./Pianora.css?v=2b48e20d9c",
  "./Pianora-bia.css?v=2b48e20d9c",
  "./Pianora-bia2.css?v=2b48e20d9c",
  "./Pianora-nhac.js?v=2b48e20d9c",
  "./Pianora-luyen-ngon.js?v=2b48e20d9c",
  "./Pianora-dan.js?v=2b48e20d9c",
  "./Pianora-hand.js?v=2b48e20d9c",
  "./Pianora-hand3d.js?v=2b48e20d9c",
  "./Pianora-ngon.js?v=2b48e20d9c",
  "./Pianora-xml.js?v=2b48e20d9c",
  "./Pianora-midi.js?v=2b48e20d9c",
  "./Pianora-tools.js?v=2b48e20d9c",
  "./Pianora-lab.js?v=2b48e20d9c",
  "./Pianora-am-thanh.js?v=2b48e20d9c",
  "./Pianora-app.js?v=2b48e20d9c"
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
