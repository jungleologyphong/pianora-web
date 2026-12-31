'use strict';
const CACHE = 'pianora-web-194207b1a6';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./Pianora.css?v=194207b1a6",
  "./Pianora-bia.css?v=194207b1a6",
  "./Pianora-bia2.css?v=194207b1a6",
  "./Pianora-nhac.js?v=194207b1a6",
  "./Pianora-luyen-ngon.js?v=194207b1a6",
  "./Pianora-dan.js?v=194207b1a6",
  "./Pianora-hand.js?v=194207b1a6",
  "./Pianora-hand3d.js?v=194207b1a6",
  "./Pianora-ngon.js?v=194207b1a6",
  "./Pianora-xml.js?v=194207b1a6",
  "./Pianora-midi.js?v=194207b1a6",
  "./Pianora-piano.js?v=194207b1a6",
  "./Pianora-am-thanh.js?v=194207b1a6",
  "./Pianora-app.js?v=194207b1a6"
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
